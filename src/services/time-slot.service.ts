import { Not, QueryFailedError, SelectQueryBuilder } from 'typeorm';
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
  department: { id: number; name: string } | null;
  room: { id: number; roomNumber: string; branchId: number };
  branch: { id: number; name: string };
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

function mapSlotToSafe(slot: TimeSlot): SafeTimeSlot {
  return {
    id: slot.id,
    doctor: { id: slot.doctor.id, username: slot.doctor.username, fullName: slot.doctor.fullName },
    department: slot.doctor.department ? { id: slot.doctor.department.id, name: slot.doctor.department.name } : null,
    room: { id: slot.room.id, roomNumber: slot.room.roomNumber, branchId: slot.room.branchId },
    branch: { id: slot.room.branch.id, name: slot.room.branch.name },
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
 * doctor/room/branch/createdByUser are all NOT NULL + ON DELETE RESTRICT, so
 * they should always resolve — but a slot whose creator or room record was
 * removed by something that bypassed the FK (a hand-edited dev DB, an old
 * migration) must not 500 the whole request. Inner-joining them means such a
 * row is just left out of the result instead of crashing the mapping below,
 * which reads these relations unconditionally.
 */
function selectSlotRelations(qb: SelectQueryBuilder<TimeSlot>): SelectQueryBuilder<TimeSlot> {
  return qb
    .innerJoinAndSelect('slot.doctor', 'doctor')
    .leftJoinAndSelect('doctor.department', 'department')
    .innerJoinAndSelect('slot.room', 'room')
    .innerJoinAndSelect('room.branch', 'branch')
    .innerJoinAndSelect('slot.createdByUser', 'createdByUser');
}

async function toSafeTimeSlot(id: number): Promise<SafeTimeSlot> {
  const slot = await selectSlotRelations(timeSlotRepository.createQueryBuilder('slot'))
    .where('slot.id = :id', { id })
    .getOne();
  if (!slot) {
    throw new NotFoundError('Time slot not found');
  }
  return mapSlotToSafe(slot);
}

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

async function validateDoctorAndRoom(doctorId: number, roomId: number) {
  const doctor = await doctorService.getDoctorById(doctorId);
  if (!doctor.isActive) {
    throw new BadRequestError('Doctor is not active.');
  }

  const room = await roomService.getRoomById(roomId);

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
  const qb = selectSlotRelations(timeSlotRepository.createQueryBuilder('slot'))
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
  return slots.map(mapSlotToSafe);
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
  });

  const saved = await timeSlotRepository.save(slot);
  return getTimeSlotById(saved.id);
}

export async function updateTimeSlot(id: number, dto: UpdateTimeSlotDto): Promise<SafeTimeSlot> {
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
    // A *cancelled* booking means the slot reverted to available and never
    // actually happened, so it shouldn't permanently lock the slot out of
    // being reassigned. Any other booking (including completed/no_show) is
    // a real historical record whose displayed doctor/room/time is read
    // live from this slot — changing those fields would rewrite that
    // history, so those statuses still block the edit.
    const hasBooking = await bookingRepository.exists({ where: { slotId: id, status: Not('cancelled') } });
    if (hasBooking) {
      throw new ConflictError('Cannot change doctor, room, date, or time on a time slot that already has a booking.');
    }
  }

  const nextDoctorId = dto.doctorId !== undefined ? dto.doctorId : slot.doctorId;
  const nextRoomId = dto.roomId !== undefined ? dto.roomId : slot.roomId;
  const nextDate = dto.appointmentDate !== undefined ? dto.appointmentDate : slot.appointmentDate;
  const nextStart = dto.startTime !== undefined ? dto.startTime : slot.startTime;
  const nextEnd = dto.endTime !== undefined ? dto.endTime : slot.endTime;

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
