import crypto from 'crypto';
import { EntityManager, SelectQueryBuilder } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { Role } from '../entities/role.entity';
import { TimeSlot } from '../entities/time-slot.entity';
import { User } from '../entities/user.entity';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { hashPassword } from '../utils/password';
import { CreateBookingDto } from '../validation/booking.validation';

const bookingRepository = AppDataSource.getRepository(Booking);

export interface Requester {
  id: number;
  role: string;
}

export interface SafeBooking {
  id: string;
  patient: { id: number; username: string; fullName: string; tel: string | null };
  slot: {
    id: number;
    doctor: { id: number; fullName: string };
    department: { id: number; name: string } | null;
    room: { id: number; roomNumber: string };
    branch: { id: number; name: string };
    appointmentDate: string;
    startTime: string;
    endTime: string;
  };
  status: BookingStatus;
  complaintNotes: string | null;
  payment: { id: number; paymentStatus: string; amount: string } | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * patient/slot/doctor/room/branch are all NOT NULL + ON DELETE RESTRICT, so
 * they should always resolve — but a booking whose slot or patient record
 * was removed by something that bypassed the FK must not 500 the whole
 * request. Inner-joining them means such a row is left out of the result
 * instead of crashing mapBookingToSafe, which reads these relations
 * unconditionally. department and payment are genuinely optional and stay
 * left joins (mapBookingToSafe already null-checks both).
 */
function selectBookingRelations(qb: SelectQueryBuilder<Booking>): SelectQueryBuilder<Booking> {
  return qb
    .innerJoinAndSelect('booking.patient', 'patient')
    .innerJoinAndSelect('booking.slot', 'slot')
    .innerJoinAndSelect('slot.doctor', 'doctor')
    .leftJoinAndSelect('doctor.department', 'department')
    .innerJoinAndSelect('slot.room', 'room')
    .innerJoinAndSelect('room.branch', 'branch')
    .leftJoinAndSelect('booking.payment', 'payment');
}

function mapBookingToSafe(booking: Booking): SafeBooking {
  return {
    id: booking.id,
    patient: { id: booking.patient.id, username: booking.patient.username, fullName: booking.patient.fullName, tel: booking.patient.tel },
    slot: {
      id: booking.slot.id,
      doctor: { id: booking.slot.doctor.id, fullName: booking.slot.doctor.fullName },
      department: booking.slot.doctor.department
        ? { id: booking.slot.doctor.department.id, name: booking.slot.doctor.department.name }
        : null,
      room: { id: booking.slot.room.id, roomNumber: booking.slot.room.roomNumber },
      branch: { id: booking.slot.room.branch.id, name: booking.slot.room.branch.name },
      appointmentDate: booking.slot.appointmentDate,
      startTime: booking.slot.startTime,
      endTime: booking.slot.endTime,
    },
    status: booking.status,
    complaintNotes: booking.complaintNotes,
    payment: booking.payment
      ? { id: booking.payment.id, paymentStatus: booking.payment.paymentStatus, amount: booking.payment.amount }
      : null,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

async function getSafeBookingById(manager: EntityManager, id: string): Promise<SafeBooking> {
  const booking = await selectBookingRelations(manager.getRepository(Booking).createQueryBuilder('booking'))
    .where('booking.id = :id', { id })
    .getOne();
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  return mapBookingToSafe(booking);
}

function assertOwnership(booking: Booking, requester: Requester): void {
  if (requester.role === 'patient' && booking.patientId !== requester.id) {
    throw new NotFoundError('Booking not found');
  }
  if (requester.role === 'doctor' && booking.slot?.doctorId !== requester.id) {
    throw new NotFoundError('Booking not found');
  }
}

async function generateBookingId(manager: EntityManager): Promise<string> {
  const rows = await manager
    .createQueryBuilder(Booking, 'b')
    .setLock('pessimistic_write')
    .orderBy('b.id', 'DESC')
    .limit(1)
    .getMany();

  const lastId = rows[0]?.id;
  const lastNumber = lastId ? parseInt(lastId.replace('BK-', ''), 10) : 0;
  const nextNumber = (Number.isNaN(lastNumber) ? 0 : lastNumber) + 1;
  return `BK-${String(nextNumber).padStart(6, '0')}`;
}

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending_payment: ['confirmed', 'cancelled'],
  confirmed: ['arrived', 'cancelled', 'no_show'],
  arrived: ['completed'],
  completed: [],
  no_show: [],
  cancelled: [],
};

function assertTransition(current: BookingStatus, target: BookingStatus): void {
  if (!ALLOWED_TRANSITIONS[current].includes(target)) {
    throw new ConflictError(`Cannot transition booking from "${current}" to "${target}"`);
  }
}

/**
 * Finds an existing guest-created patient by phone number, or creates one.
 * Lets guests book without registering: the account is a real `patient`
 * user underneath (so staff-side tooling needs no special-casing), just
 * never given credentials the guest knows — that only happens later if a
 * real registration API is added and they claim the account.
 */
async function findOrCreateGuestPatient(
  manager: EntityManager,
  guestName: string,
  guestPhone: string,
  guestEmail: string | null,
): Promise<number> {
  const userRepo = manager.getRepository(User);

  const existing = await userRepo.findOne({ where: { tel: guestPhone }, relations: { role: true } });
  if (existing) {
    if (existing.role.name !== 'patient') {
      throw new BadRequestError('This phone number is already registered to a staff account');
    }
    return existing.id;
  }

  const patientRole = await manager.getRepository(Role).findOne({ where: { name: 'patient' } });
  if (!patientRole) {
    throw new BadRequestError('Patient role is not configured');
  }

  const digits = guestPhone.replace(/\D/g, '');
  let username = `guest${digits}`;
  if (await userRepo.exists({ where: { username } })) {
    username = `guest${digits}-${crypto.randomInt(1000, 9999)}`;
  }

  const guest = userRepo.create({
    username,
    password: await hashPassword(crypto.randomBytes(24).toString('hex')),
    fullName: guestName,
    email: guestEmail,
    tel: guestPhone,
    roleId: patientRole.id,
    isActive: true,
    isGuest: true,
  });
  const saved = await userRepo.save(guest);
  return saved.id;
}

async function resolveBookingPatient(
  manager: EntityManager,
  dto: CreateBookingDto,
  requester: Requester | null,
): Promise<number> {
  if (!requester) {
    if (!dto.guestName || !dto.guestPhone) {
      throw new BadRequestError('guestName and guestPhone are required to book without an account');
    }
    return findOrCreateGuestPatient(manager, dto.guestName, dto.guestPhone, dto.guestEmail ?? null);
  }

  if (requester.role === 'patient') {
    if (dto.patientId !== undefined) {
      throw new BadRequestError('patientId cannot be specified when booking for yourself');
    }
    return requester.id;
  }

  if (dto.patientId === undefined) {
    throw new BadRequestError('patientId is required when staff create a booking on behalf of a patient');
  }

  const patient = await manager.getRepository(User).findOne({
    where: { id: dto.patientId },
    relations: { role: true },
  });

  if (!patient || patient.role.name !== 'patient') {
    throw new NotFoundError('Patient not found');
  }
  if (!patient.isActive) {
    throw new BadRequestError('Patient account is not active');
  }
  return patient.id;
}

export async function createBooking(dto: CreateBookingDto, requester: Requester | null): Promise<SafeBooking> {
  return AppDataSource.transaction(async (manager) => {
    const timeSlotRepo = manager.getRepository(TimeSlot);
    const bookingRepo = manager.getRepository(Booking);

    const patientId = await resolveBookingPatient(manager, dto, requester);

    const slot = await timeSlotRepo.findOne({
      where: { id: dto.slotId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!slot) {
      throw new NotFoundError('Time slot not found');
    }

    if (slot.status !== 'available') {
      throw new ConflictError('The selected time slot is no longer available');
    }

    const doctor = await manager.getRepository(User).findOne({ where: { id: slot.doctorId } });
    if (!doctor?.isActive) {
      throw new BadRequestError('The doctor for this time slot is not active');
    }

    const id = await generateBookingId(manager);

    const booking = bookingRepo.create({
      id,
      patientId,
      slotId: slot.id,
      status: 'confirmed',
      complaintNotes: dto.complaintNotes ?? null,
    });

    slot.status = 'booked';

    await bookingRepo.save(booking);
    await timeSlotRepo.save(slot);

    return getSafeBookingById(manager, booking.id);
  });
}

export interface ListBookingsQuery {
  status?: string;
  patientId?: number;
  doctorId?: number;
  departmentId?: number;
  appointmentDate?: string;
}

export async function listBookings(requester: Requester, query: ListBookingsQuery): Promise<SafeBooking[]> {
  const qb = selectBookingRelations(bookingRepository.createQueryBuilder('booking')).orderBy(
    'booking.createdAt',
    'DESC',
  );

  if (requester.role === 'patient') {
    qb.andWhere('booking.patientId = :patientId', { patientId: requester.id });
  } else if (query.patientId !== undefined) {
    qb.andWhere('booking.patientId = :patientId', { patientId: query.patientId });
  }

  if (requester.role === 'doctor') {
    qb.andWhere('slot.doctorId = :ownDoctorId', { ownDoctorId: requester.id });
  }

  if (query.status !== undefined) {
    qb.andWhere('booking.status = :status', { status: query.status });
  }
  if (query.doctorId !== undefined) {
    qb.andWhere('slot.doctorId = :doctorId', { doctorId: query.doctorId });
  }
  if (query.departmentId !== undefined) {
    qb.andWhere('doctor.departmentId = :departmentId', { departmentId: query.departmentId });
  }
  if (query.appointmentDate !== undefined) {
    qb.andWhere('slot.appointmentDate = :appointmentDate', { appointmentDate: query.appointmentDate });
  }

  const bookings = await qb.getMany();
  return bookings.map(mapBookingToSafe);
}

export async function getBookingById(id: string, requester: Requester): Promise<SafeBooking> {
  const booking = await selectBookingRelations(bookingRepository.createQueryBuilder('booking'))
    .where('booking.id = :id', { id })
    .getOne();
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  assertOwnership(booking, requester);
  return mapBookingToSafe(booking);
}

export async function cancelBooking(id: string, requester: Requester): Promise<SafeBooking> {
  return AppDataSource.transaction(async (manager) => {
    const bookingRepo = manager.getRepository(Booking);
    const timeSlotRepo = manager.getRepository(TimeSlot);

    const booking = await bookingRepo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }
    assertOwnership(booking, requester);
    assertTransition(booking.status, 'cancelled');

    const slot = await timeSlotRepo.findOne({
      where: { id: booking.slotId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!slot) {
      throw new Error('Associated time slot is missing');
    }

    booking.status = 'cancelled';
    slot.status = 'available';

    await bookingRepo.save(booking);
    await timeSlotRepo.save(slot);

    return getSafeBookingById(manager, booking.id);
  });
}

async function transitionBookingStatus(id: string, targetStatus: BookingStatus): Promise<SafeBooking> {
  return AppDataSource.transaction(async (manager) => {
    const bookingRepo = manager.getRepository(Booking);

    const booking = await bookingRepo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }
    assertTransition(booking.status, targetStatus);

    booking.status = targetStatus;
    await bookingRepo.save(booking);

    return getSafeBookingById(manager, booking.id);
  });
}

export function checkInBooking(id: string): Promise<SafeBooking> {
  return transitionBookingStatus(id, 'arrived');
}

export function completeBooking(id: string): Promise<SafeBooking> {
  return transitionBookingStatus(id, 'completed');
}

export function markBookingNoShow(id: string): Promise<SafeBooking> {
  return transitionBookingStatus(id, 'no_show');
}
