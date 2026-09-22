import { QueryFailedError } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Room } from '../entities/room.entity';
import { Branch } from '../entities/branch.entity';
import { ConflictError, NotFoundError } from '../utils/errors';
import { CreateRoomDto, UpdateRoomDto } from '../validation/room.validation';

const roomRepository = AppDataSource.getRepository(Room);
const branchRepository = AppDataSource.getRepository(Branch);

export interface SafeRoom {
  id: number;
  roomNumber: string;
  floor: string | null;
  description: string | null;
  branch: { id: number; name: string };
}

function toSafeRoom(room: Room): SafeRoom {
  return {
    id: room.id,
    roomNumber: room.roomNumber,
    floor: room.floor,
    description: room.description,
    branch: { id: room.branch.id, name: room.branch.name },
  };
}

async function assertBranchExists(branchId: number): Promise<void> {
  const exists = await branchRepository.exists({ where: { id: branchId } });
  if (!exists) {
    // A room's branchId names a specific resource that must already exist,
    // so a missing branch is reported as 404, not a 400 validation error.
    throw new NotFoundError('Branch not found');
  }
}

async function assertRoomNumberAvailable(
  branchId: number,
  roomNumber: string,
  excludeRoomId?: number,
): Promise<void> {
  const existing = await roomRepository.findOne({ where: { branchId, roomNumber } });
  if (existing && existing.id !== excludeRoomId) {
    throw new ConflictError(`Room number "${roomNumber}" already exists in this branch`);
  }
}

/**
 * The application-level check above is a best-effort UX nicety, not the real
 * guarantee — two concurrent requests could both pass it before either
 * commits. The database's UNIQUE(branchId, roomNumber) constraint is the
 * actual protection; this translates its duplicate-key error into the
 * project's normal 409 response instead of leaking a raw SQL error.
 */
function translateDuplicateKeyError(error: unknown): never {
  const isDuplicateKey =
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === 'ER_DUP_ENTRY';

  if (isDuplicateKey) {
    throw new ConflictError('Room number already exists in this branch');
  }
  throw error;
}

export interface ListRoomsQuery {
  branchId?: number;
}

export async function listRooms(query: ListRoomsQuery): Promise<SafeRoom[]> {
  const where: Record<string, unknown> = {};
  if (query.branchId !== undefined) where.branchId = query.branchId;

  const rooms = await roomRepository.find({
    where,
    relations: { branch: true },
    order: { id: 'ASC' },
  });
  return rooms.map(toSafeRoom);
}

export async function getRoomById(id: number): Promise<SafeRoom> {
  const room = await roomRepository.findOne({ where: { id }, relations: { branch: true } });
  if (!room) {
    throw new NotFoundError('Room not found');
  }
  return toSafeRoom(room);
}

export async function createRoom(dto: CreateRoomDto): Promise<SafeRoom> {
  await assertBranchExists(dto.branchId);
  await assertRoomNumberAvailable(dto.branchId, dto.roomNumber);

  const room = roomRepository.create({
    branchId: dto.branchId,
    roomNumber: dto.roomNumber,
    floor: dto.floor ?? null,
    description: dto.description ?? null,
  });

  try {
    const saved = await roomRepository.save(room);
    return getRoomById(saved.id);
  } catch (error) {
    translateDuplicateKeyError(error);
  }
}

export async function updateRoom(id: number, dto: UpdateRoomDto): Promise<SafeRoom> {
  // Deliberately not loading the `branch` relation here: TypeORM derives the
  // branchId FK from an attached relation object on save() when one is
  // loaded, which would silently clobber a scalar-only branchId reassignment
  // (see the identical bug fixed in user.service.ts during the Phase 3
  // hardening pass). Working with the scalar column only avoids that trap.
  const room = await roomRepository.findOne({ where: { id } });
  if (!room) {
    throw new NotFoundError('Room not found');
  }

  const nextBranchId = dto.branchId !== undefined ? dto.branchId : room.branchId;
  const nextRoomNumber = dto.roomNumber !== undefined ? dto.roomNumber : room.roomNumber;

  if (dto.branchId !== undefined) {
    await assertBranchExists(dto.branchId);
  }
  await assertRoomNumberAvailable(nextBranchId, nextRoomNumber, id);

  room.branchId = nextBranchId;
  room.roomNumber = nextRoomNumber;
  if (dto.floor !== undefined) room.floor = dto.floor;
  if (dto.description !== undefined) room.description = dto.description;

  try {
    await roomRepository.save(room);
    return getRoomById(id);
  } catch (error) {
    translateDuplicateKeyError(error);
  }
}
