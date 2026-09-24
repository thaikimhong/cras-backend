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
  const qb = roomRepository
    .createQueryBuilder('room')
    .innerJoinAndSelect('room.branch', 'branch')
    .orderBy('room.id', 'ASC');
  if (query.branchId !== undefined) qb.andWhere('room.branchId = :branchId', { branchId: query.branchId });

  const rooms = await qb.getMany();
  return rooms.map(toSafeRoom);
}

export async function getRoomById(id: number): Promise<SafeRoom> {
  const room = await roomRepository
    .createQueryBuilder('room')
    .innerJoinAndSelect('room.branch', 'branch')
    .where('room.id = :id', { id })
    .getOne();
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
