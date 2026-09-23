import { EntityManager } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { TimeSlot } from '../entities/time-slot.entity';
import { User } from '../entities/user.entity';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { CreateBookingDto } from '../validation/booking.validation';

const bookingRepository = AppDataSource.getRepository(Booking);

export interface Requester {
  id: number;
  role: string;
}

export interface SafeBooking {
  id: string;
  patient: { id: number; username: string; fullName: string };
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

const BOOKING_DETAIL_RELATIONS = {
  patient: true,
  slot: { doctor: { department: true }, room: { branch: true } },
  payment: true,
} as const;

function mapBookingToSafe(booking: Booking): SafeBooking {
  return {
    id: booking.id,
    patient: { id: booking.patient.id, username: booking.patient.username, fullName: booking.patient.fullName },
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
  const booking = await manager.getRepository(Booking).findOne({
    where: { id },
    relations: BOOKING_DETAIL_RELATIONS,
  });
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  return mapBookingToSafe(booking);
}

/**
 * A patient targeting another patient's booking gets the same 404 as a
 * genuinely nonexistent booking — this must never distinguish "not yours"
 * from "doesn't exist," or it leaks which booking ids are real.
 */
function assertOwnership(booking: Booking, requester: Requester): void {
  if (requester.role === 'patient' && booking.patientId !== requester.id) {
    throw new NotFoundError('Booking not found');
  }
}

/**
 * Locks the current max booking id (`SELECT ... FOR UPDATE`) to serialize id
 * generation across concurrent booking creations — the same "lock the
 * contended row so concurrent transactions queue instead of racing" pattern
 * already used for the last-active-admin check in user.service.ts.
 */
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
 * ONE TIME SLOT = ONE ACTIVE BOOKING, enforced by locking the slot row
 * (`SELECT ... FOR UPDATE`) BEFORE re-checking its status. Two concurrent
 * requests for the same slot both try to acquire this lock; only one
 * proceeds at a time, and whichever runs second sees the first request's
 * committed 'booked' status and is correctly rejected — not a race, an
 * actual serialization point. The database's UNIQUE(slotId) constraint on
 * `bookings` is a final backstop, not the primary mechanism.
 */
export async function createBooking(dto: CreateBookingDto, patientId: number): Promise<SafeBooking> {
  return AppDataSource.transaction(async (manager) => {
    const timeSlotRepo = manager.getRepository(TimeSlot);
    const bookingRepo = manager.getRepository(Booking);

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
      status: 'confirmed', // see booking.service.ts module doc: Phase 7 has no payment step
      complaintNotes: dto.complaintNotes ?? null,
    });

    // slot is loaded here purely for its own scalar `status` column — no
    // relation object is attached to it, so mutating slot.status directly
    // carries none of the FK-relation risk documented elsewhere in this file.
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
  const qb = bookingRepository
    .createQueryBuilder('booking')
    .leftJoinAndSelect('booking.patient', 'patient')
    .leftJoinAndSelect('booking.slot', 'slot')
    .leftJoinAndSelect('slot.doctor', 'doctor')
    .leftJoinAndSelect('doctor.department', 'department')
    .leftJoinAndSelect('slot.room', 'room')
    .leftJoinAndSelect('room.branch', 'branch')
    .leftJoinAndSelect('booking.payment', 'payment')
    .orderBy('booking.createdAt', 'DESC');

  if (requester.role === 'patient') {
    // A patient can only ever see their own bookings — any patientId query
    // parameter they send is ignored, not honored.
    qb.andWhere('booking.patientId = :patientId', { patientId: requester.id });
  } else if (query.patientId !== undefined) {
    qb.andWhere('booking.patientId = :patientId', { patientId: query.patientId });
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
  const booking = await bookingRepository.findOne({
    where: { id },
    relations: BOOKING_DETAIL_RELATIONS,
  });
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
      // Defensive only: the FK guarantees a booking's slot always exists.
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
