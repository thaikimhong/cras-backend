import { QueryFailedError } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { TimeSlot, TimeSlotStatus } from '../entities/time-slot.entity';
import { Booking } from '../entities/booking.entity';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import * as doctorService from './doctor.service';
import * as roomService from './room.service';
import { CreateTimeSlotDto, UpdateTimeSlotDto } from '../validation/time-slot.validation';

const timeSlotRepository = AppDataSource.getRepository(TimeSlot);
const bookingRepository = AppDataSource.getRepository(Booking);

export interface SafeTimeSlot {
  id: number;
  doctor: { id: number; username: string; fullName: string };
  room: { id: number; roomNumber: string; branchId: number };
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: TimeSlotStatus;
  description: string | null;
  createdBy: { id: number; username: string; fullName: string };
}

function toSeconds(time: string): number {
  const [hours, minutes, seconds] = time.split(':').map(Number);
  return hours * 3600 + minutes * 60 + (seconds || 0);
}

function assertValidTimeRange(startTime: string, endTime: string): void {
  if (toSeconds(startTime) >= toSeconds(endTime)) {
    throw new BadRequestError('startTime must be before endTime');
  }
}

async function toSafeTimeSlot(id: number): Promise<SafeTimeSlot> {
  const slot = await timeSlotRepository.findOne({
    where: { id },
    relations: { doctor: true, room: true, createdByUser: true },
  });
  if (!slot) {
    throw new NotFoundError('Time slot not found');
  }
  return {
    id: slot.id,
    doctor: { id: slot.doctor.id, username: slot.doctor.username, fullName: slot.doctor.fullName },
    room: { id: slot.room.id, roomNumber: slot.room.roomNumber, branchId: slot.room.branchId },
    appointmentDate: slot.appointmentDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    status: slot.status,
    description: slot.description,
    createdBy: {
      id: slot.createdByUser.id,
      username: slot.createdByUser.username,
      fullName: slot.createdByUser.fullName,
    },
  };
}

/**
 * Only compares slots for the same doctor + date. The overlap condition is
 * existing.startTime < new.endTime AND existing.endTime > new.startTime,
 * evaluated directly in SQL so MySQL's native TIME comparison is used
 * instead of re-implementing it in JS.
 */
async function assertNoDoctorOverlap(
  doctorId: number,
  appointmentDate: string,
  startTime: string,
  endTime: string,
  excludeSlotId?: number,
): Promise<void> {
  const qb = timeSlotRepository
    .createQueryBuilder('slot')
    .where('slot.doctorId = :doctorId', { doctorId })
    .andWhere('slot.appointmentDate = :appointmentDate', { appointmentDate })
    .andWhere('slot.startTime < :endTime', { endTime })
    .andWhere('slot.endTime > :startTime', { startTime });
  if (excludeSlotId !== undefined) {
    qb.andWhere('slot.id != :excludeSlotId', { excludeSlotId });
  }
  if (await qb.getExists()) {
    throw new ConflictError('Doctor already has a conflicting time slot.');
  }
}

async function assertNoRoomOverlap(
  roomId: number,
  appointmentDate: string,
  startTime: string,
  endTime: string,
  excludeSlotId?: number,
): Promise<void> {
  const qb = timeSlotRepository
    .createQueryBuilder('slot')
    .where('slot.roomId = :roomId', { roomId })
    .andWhere('slot.appointmentDate = :appointmentDate', { appointmentDate })
    .andWhere('slot.startTime < :endTime', { endTime })
    .andWhere('slot.endTime > :startTime', { startTime });
  if (excludeSlotId !== undefined) {
    qb.andWhere('slot.id != :excludeSlotId', { excludeSlotId });
  }
  if (await qb.getExists()) {
    throw new ConflictError('Room already has a conflicting time slot.');
  }
}

/**
 * Validates doctor + room references for a slot: both must exist (404 via
 * the existing Phase 4/5 services — reused rather than re-implemented),
 * the doctor must be active, and they must share a branch. Returns the two
 * loaded resources so callers can pull ids off them without re-querying.
 */
async function validateDoctorAndRoom(doctorId: number, roomId: number) {
  const doctor = await doctorService.getDoctorById(doctorId); // 404 if missing or not a doctor
  if (!doctor.isActive) {
    throw new BadRequestError('Doctor is not active.');
  }

  const room = await roomService.getRoomById(roomId); // 404 if missing

  if (doctor.branch.id !== room.branch.id) {
    throw new BadRequestError('Doctor and room must belong to the same branch.');
  }

  return { doctor, room };
}

export interface ListTimeSlotsQuery {
  doctorId?: number;
  roomId?: number;
  appointmentDate?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
}

export async function listTimeSlots(query: ListTimeSlotsQuery): Promise<SafeTimeSlot[]> {
  const qb = timeSlotRepository
    .createQueryBuilder('slot')
    .leftJoinAndSelect('slot.doctor', 'doctor')
    .leftJoinAndSelect('slot.room', 'room')
    .leftJoinAndSelect('slot.createdByUser', 'createdByUser')
    .orderBy('slot.appointmentDate', 'ASC')
    .addOrderBy('slot.startTime', 'ASC');

  if (query.doctorId !== undefined) {
    qb.andWhere('slot.doctorId = :doctorId', { doctorId: query.doctorId });
  }
  if (query.roomId !== undefined) {
    qb.andWhere('slot.roomId = :roomId', { roomId: query.roomId });
  }
  if (query.status !== undefined) {
    qb.andWhere('slot.status = :status', { status: query.status });
  }
  if (query.appointmentDate !== undefined) {
    qb.andWhere('slot.appointmentDate = :appointmentDate', { appointmentDate: query.appointmentDate });
  } else {
    if (query.fromDate !== undefined) {
      qb.andWhere('slot.appointmentDate >= :fromDate', { fromDate: query.fromDate });
    }
    if (query.toDate !== undefined) {
      qb.andWhere('slot.appointmentDate <= :toDate', { toDate: query.toDate });
    }
  }

  const slots = await qb.getMany();
  return slots.map((slot) => ({
    id: slot.id,
    doctor: { id: slot.doctor.id, username: slot.doctor.username, fullName: slot.doctor.fullName },
    room: { id: slot.room.id, roomNumber: slot.room.roomNumber, branchId: slot.room.branchId },
    appointmentDate: slot.appointmentDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    status: slot.status,
    description: slot.description,
    createdBy: {
      id: slot.createdByUser.id,
      username: slot.createdByUser.username,
      fullName: slot.createdByUser.fullName,
    },
  }));
}

export async function getTimeSlotById(id: number): Promise<SafeTimeSlot> {
  return toSafeTimeSlot(id);
}

export async function createTimeSlot(dto: CreateTimeSlotDto, createdByUserId: number): Promise<SafeTimeSlot> {
  await validateDoctorAndRoom(dto.doctorId, dto.roomId);
  assertValidTimeRange(dto.startTime, dto.endTime);

  await assertNoDoctorOverlap(dto.doctorId, dto.appointmentDate, dto.startTime, dto.endTime);
  await assertNoRoomOverlap(dto.roomId, dto.appointmentDate, dto.startTime, dto.endTime);

  const slot = timeSlotRepository.create({
    doctorId: dto.doctorId,
    roomId: dto.roomId,
    createdBy: createdByUserId,
    appointmentDate: dto.appointmentDate,
    startTime: dto.startTime,
    endTime: dto.endTime,
    description: dto.description ?? null,
    // status is intentionally left unset — the column default ('available')
    // applies. Booking/locking status transitions belong to Phase 7.
  });

  const saved = await timeSlotRepository.save(slot);
  return getTimeSlotById(saved.id);
}

export async function updateTimeSlot(id: number, dto: UpdateTimeSlotDto): Promise<SafeTimeSlot> {
  // Deliberately not loading doctor/room/createdByUser relations here:
  // TypeORM derives each FK from an attached relation object on save() when
  // one is loaded, which would silently clobber a scalar-only reassignment
  // (the exact bug fixed in user.service.ts during the Phase 3 hardening
  // pass, and the same reason room.service.ts avoids it too).
  const slot = await timeSlotRepository.findOne({ where: { id } });
  if (!slot) {
    throw new NotFoundError('Time slot not found');
  }

  const changesSchedulingFields =
    dto.doctorId !== undefined ||
    dto.roomId !== undefined ||
    dto.appointmentDate !== undefined ||
    dto.startTime !== undefined ||
    dto.endTime !== undefined;

  if (changesSchedulingFields) {
    // Full booked-slot lifecycle rules (rescheduling with patient notice,
    // etc.) belong to Phase 7. This is a conservative guard only: once a
    // booking is attached to a slot, its doctor/room/date/time can no
    // longer move out from under that booking. A plain description edit is
    // still allowed even on a booked slot.
    const hasBooking = await bookingRepository.exists({ where: { slotId: id } });
    if (hasBooking) {
      throw new ConflictError('Cannot change doctor, room, date, or time on a time slot that already has a booking.');
    }
  }

  const nextDoctorId = dto.doctorId !== undefined ? dto.doctorId : slot.doctorId;
  const nextRoomId = dto.roomId !== undefined ? dto.roomId : slot.roomId;
  const nextDate = dto.appointmentDate !== undefined ? dto.appointmentDate : slot.appointmentDate;
  const nextStart = dto.startTime !== undefined ? dto.startTime : slot.startTime;
  const nextEnd = dto.endTime !== undefined ? dto.endTime : slot.endTime;

  // Same validations as creation, run against the resulting (post-update)
  // values — not just the fields that changed.
  await validateDoctorAndRoom(nextDoctorId, nextRoomId);
  assertValidTimeRange(nextStart, nextEnd);
  await assertNoDoctorOverlap(nextDoctorId, nextDate, nextStart, nextEnd, id);
  await assertNoRoomOverlap(nextRoomId, nextDate, nextStart, nextEnd, id);

  slot.doctorId = nextDoctorId;
  slot.roomId = nextRoomId;
  slot.appointmentDate = nextDate;
  slot.startTime = nextStart;
  slot.endTime = nextEnd;
  if (dto.description !== undefined) {
    slot.description = dto.description;
  }

  await timeSlotRepository.save(slot);
  return getTimeSlotById(id);
}

/**
 * The application-level booking pre-check below is the primary guard, but
 * it is not airtight against a concurrent booking insert (Phase 7 doesn't
 * exist yet, so that race isn't reachable today). `bookings.slotId` has a
 * real FK with ON DELETE RESTRICT as a database-level backstop; this
 * translates that FK violation into the project's normal 409 response
 * instead of leaking a raw SQL error, the same pattern room.service.ts uses
 * for its UNIQUE constraint.
 */
function translateForeignKeyError(error: unknown): never {
  const isRestrictedByChildRow =
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === 'ER_ROW_IS_REFERENCED_2';

  if (isRestrictedByChildRow) {
    throw new ConflictError('Cannot delete a time slot with an existing booking.');
  }
  throw error;
}

export async function deleteTimeSlot(id: number): Promise<void> {
  const slot = await timeSlotRepository.findOne({ where: { id } });
  if (!slot) {
    throw new NotFoundError('Time slot not found');
  }

  const hasBooking = await bookingRepository.exists({ where: { slotId: id } });
  if (hasBooking) {
    throw new ConflictError('Cannot delete a time slot with an existing booking.');
  }

  try {
    await timeSlotRepository.delete(id);
  } catch (error) {
    translateForeignKeyError(error);
  }
}
