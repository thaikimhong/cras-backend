import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { Room } from '../src/entities/room.entity';
import { Branch } from '../src/entities/branch.entity';
import { loginAs, loginAsAdmin } from './helpers/auth';

const ROOMS_API = '/api/v1/rooms';
const BRANCHES_API = '/api/v1/branches';
const TEST_PREFIX = 'e2e-room-';

describe('Room API', () => {
  let adminToken: string;
  let receptionistToken: string;
  let branchAId: number;
  let branchBId: number;
  let createdRoomId: number;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();
    receptionistToken = await loginAs('bopha');

    const branchA = await request(app)
      .post(BRANCHES_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_PREFIX}Branch-A` });
    branchAId = branchA.body.data.id;

    const branchB = await request(app)
      .post(BRANCHES_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_PREFIX}Branch-B` });
    branchBId = branchB.body.data.id;
  });

  afterAll(async () => {
    try {
      await AppDataSource.getRepository(Room)
        .createQueryBuilder()
        .delete()
        .where('branchId IN (:...ids)', { ids: [branchAId, branchBId] })
        .execute();
      await AppDataSource.getRepository(Branch)
        .createQueryBuilder()
        .delete()
        .where('id IN (:...ids)', { ids: [branchAId, branchBId] })
        .execute();
    } finally {
      await AppDataSource.destroy();
    }
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get(ROOMS_API);
    expect(res.status).toBe(401);
  });

  it('allows a receptionist to read rooms (needed to create time slots)', async () => {
    const list = await request(app).get(ROOMS_API).set('Authorization', `Bearer ${receptionistToken}`);
    expect(list.status).toBe(200);
    const one = await request(app).get(`${ROOMS_API}/1`).set('Authorization', `Bearer ${receptionistToken}`);
    expect(one.status).toBe(200);
  });

  it('forbids a receptionist from creating a room', async () => {
    const res = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ branchId: branchAId, roomNumber: 'R-NO' });
    expect(res.status).toBe(403);
  });

  it('forbids a patient from reading rooms', async () => {
    const patientToken = await loginAs('mony');
    const res = await request(app).get(ROOMS_API).set('Authorization', `Bearer ${patientToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects a non-integer branchId filter with 400, not 500', async () => {
    const res = await request(app).get(`${ROOMS_API}?branchId=abc`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });

  it('lists rooms for an admin, including seeded Room 101', async () => {
    const res = await request(app).get(ROOMS_API).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((r: { roomNumber: string }) => r.roomNumber === 'Room 101')).toBe(true);
  });

  it('rejects creation against a nonexistent branch (404)', async () => {
    const res = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: 999999, roomNumber: '1' });
    expect(res.status).toBe(404);
  });

  it('rejects creation with missing roomNumber (400)', async () => {
    const res = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchAId });
    expect(res.status).toBe(400);
  });

  it('creates a valid room', async () => {
    const res = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchAId, roomNumber: '101', floor: '1' });

    expect(res.status).toBe(201);
    expect(res.body.data.roomNumber).toBe('101');
    expect(res.body.data.branch.id).toBe(branchAId);
    createdRoomId = res.body.data.id;
  });

  it('rejects a duplicate room number within the same branch (409)', async () => {
    const res = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchAId, roomNumber: '101' });
    expect(res.status).toBe(409);
  });

  it('allows the same room number in a different branch', async () => {
    const res = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchBId, roomNumber: '101' });
    expect(res.status).toBe(201);
    expect(res.body.data.branch.id).toBe(branchBId);
  });

  it('gets a room by id', async () => {
    const res = await request(app)
      .get(`${ROOMS_API}/${createdRoomId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(createdRoomId);
  });

  it('returns 404 for a nonexistent room id', async () => {
    const res = await request(app).get(`${ROOMS_API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it('updates a room (floor)', async () => {
    const res = await request(app)
      .put(`${ROOMS_API}/${createdRoomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ floor: '2' });
    expect(res.status).toBe(200);
    expect(res.body.data.floor).toBe('2');
    expect(res.body.data.roomNumber).toBe('101');
  });

  it('rejects updating a room into a colliding (branchId, roomNumber) pair (409)', async () => {
    const res = await request(app)
      .put(`${ROOMS_API}/${createdRoomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchBId, roomNumber: '101' });
    expect(res.status).toBe(409);
  });

  it('rejects updating a room to a nonexistent branch (404)', async () => {
    const res = await request(app)
      .put(`${ROOMS_API}/${createdRoomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: 999999 });
    expect(res.status).toBe(404);
  });

  it('rejects a non-admin update attempt', async () => {
    const res = await request(app)
      .put(`${ROOMS_API}/${createdRoomId}`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ floor: '3' });
    expect(res.status).toBe(403);
  });
});
