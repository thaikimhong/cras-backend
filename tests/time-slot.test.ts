import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { User } from '../src/entities/user.entity';
import { Branch } from '../src/entities/branch.entity';
import { Room } from '../src/entities/room.entity';
import { TimeSlot } from '../src/entities/time-slot.entity';
import { Booking } from '../src/entities/booking.entity';
import { loginAs, loginAsAdmin } from './helpers/auth';

const SLOTS_API = '/api/v1/time-slots';
const BOOKINGS_API = '/api/v1/bookings';
const BRANCHES_API = '/api/v1/branches';
const ROOMS_API = '/api/v1/rooms';
const DOCTORS_API = '/api/v1/doctors';
const TEST_PREFIX = 'e2e-slot-';

const GENERAL_MEDICINE_DEPT_ID = 1;

describe('Time Slot API', () => {
  let adminToken: string;
  let receptionistToken: string;
  let doctorToken: string;
  let patientToken: string;

  let branchAId: number;
  let branchBId: number;
  let roomA1Id: number;
  let roomA2Id: number;
  let roomB1Id: number;
  let doctorAId: number;
  let doctorA2Id: number;
  let doctorBId: number;
  let doctorInactiveId: number;

  const createdSlotIds: number[] = [];
  const createdBookingIds: string[] = [];

  async function createSlot(overrides: Record<string, unknown>, token = adminToken) {
    const res = await request(app)
      .post(SLOTS_API)
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: doctorAId,
        roomId: roomA1Id,
        appointmentDate: '2026-10-01',
        startTime: '09:00',
        endTime: '09:20',
        ...overrides,
      });
    if (res.status === 201) {
      createdSlotIds.push(res.body.data.id);
    }
    return res;
  }

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();
    receptionistToken = await loginAs('bopha');
    doctorToken = await loginAs('dr.visal');
    patientToken = await loginAs('mony');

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

    const roomA1 = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchAId, roomNumber: 'A1' });
    roomA1Id = roomA1.body.data.id;

    const roomA2 = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchAId, roomNumber: 'A2' });
    roomA2Id = roomA2.body.data.id;

    const roomB1 = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchBId, roomNumber: 'B1' });
    roomB1Id = roomB1.body.data.id;

    const doctorA = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctorA`,
        password: 'Passw0rd!',
        fullName: 'Doctor A',
        branchId: branchAId,
        departmentId: GENERAL_MEDICINE_DEPT_ID,
      });
    doctorAId = doctorA.body.data.id;

    const doctorA2 = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctorA2`,
        password: 'Passw0rd!',
        fullName: 'Doctor A2',
        branchId: branchAId,
        departmentId: GENERAL_MEDICINE_DEPT_ID,
      });
    doctorA2Id = doctorA2.body.data.id;

    const doctorB = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctorB`,
        password: 'Passw0rd!',
        fullName: 'Doctor B',
        branchId: branchBId,
        departmentId: GENERAL_MEDICINE_DEPT_ID,
      });
    doctorBId = doctorB.body.data.id;

    const doctorInactive = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctorInactive`,
        password: 'Passw0rd!',
        fullName: 'Doctor Inactive',
        branchId: branchAId,
        departmentId: GENERAL_MEDICINE_DEPT_ID,
      });
    doctorInactiveId = doctorInactive.body.data.id;
    await request(app)
      .put(`${DOCTORS_API}/${doctorInactiveId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
  });

  afterAll(async () => {
    try {
      if (createdBookingIds.length) {
        await AppDataSource.getRepository(Booking)
          .createQueryBuilder()
          .delete()
          .where('id IN (:...ids)', { ids: createdBookingIds })
          .execute();
      }
      await AppDataSource.getRepository(TimeSlot)
        .createQueryBuilder()
        .delete()
        .where('id IN (:...ids)', { ids: createdSlotIds.length ? createdSlotIds : [0] })
        .execute();
      await AppDataSource.getRepository(User)
        .createQueryBuilder()
        .delete()
        .where('username LIKE :prefix', { prefix: `${TEST_PREFIX}%` })
        .execute();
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

  // ---------- Authorization ----------

  it('rejects unauthenticated create requests', async () => {
    const res = await request(app).post(SLOTS_API).send({});
    expect(res.status).toBe(401);
  });

  it('allows an admin to create a slot', async () => {
    const res = await createSlot({ startTime: '13:00', endTime: '13:20' });
    expect(res.status).toBe(201);
  });

  it('allows a receptionist to create a slot', async () => {
    const res = await createSlot({ startTime: '13:20', endTime: '13:40' }, receptionistToken);
    expect(res.status).toBe(201);
  });

  it('forbids a doctor from creating a slot', async () => {
    const res = await createSlot({ startTime: '13:40', endTime: '14:00' }, doctorToken);
    expect(res.status).toBe(403);
  });

  it('forbids a patient from creating a slot', async () => {
    const res = await createSlot({ startTime: '14:00', endTime: '14:20' }, patientToken);
    expect(res.status).toBe(403);
  });

  it('allows any authenticated role to list slots (documented GET decision)', async () => {
    for (const token of [adminToken, receptionistToken, doctorToken, patientToken]) {
      const res = await request(app).get(SLOTS_API).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    }
  });

  // ---------- Create: creator identity & defaults ----------

  it('sets createdBy from the authenticated user, not the client', async () => {
    const res = await createSlot({ startTime: '15:00', endTime: '15:20' }, receptionistToken);
    expect(res.status).toBe(201);
    expect(res.body.data.createdBy.username).toBe('bopha');
  });

  it('rejects a client-supplied createdBy field (unknown field, 400)', async () => {
    const res = await createSlot({ startTime: '15:20', endTime: '15:40', createdBy: 999 });
    expect(res.status).toBe(400);
  });

  it('defaults a newly created slot to status "available"', async () => {
    const res = await createSlot({ startTime: '15:40', endTime: '16:00' });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('available');
  });

  // ---------- Create: validation ----------

  it('rejects a nonexistent doctor (404)', async () => {
    const res = await createSlot({ doctorId: 999999, startTime: '16:00', endTime: '16:20' });
    expect(res.status).toBe(404);
  });

  it('rejects a nonexistent room (404)', async () => {
    const res = await createSlot({ roomId: 999999, startTime: '16:20', endTime: '16:40' });
    expect(res.status).toBe(404);
  });

  it('rejects a non-doctor user id as doctorId (404, mony is a patient)', async () => {
    const res = await createSlot({ doctorId: 5, startTime: '16:40', endTime: '17:00' });
    expect(res.status).toBe(404);
  });

  it('rejects an inactive doctor (400)', async () => {
    const res = await createSlot({ doctorId: doctorInactiveId, startTime: '17:00', endTime: '17:20' });
    expect(res.status).toBe(400);
  });

  it('rejects doctor and room from different branches (400)', async () => {
    const res = await createSlot({ doctorId: doctorBId, roomId: roomA1Id, startTime: '17:20', endTime: '17:40' });
    expect(res.status).toBe(400);
  });

  it('rejects startTime === endTime (400)', async () => {
    const res = await createSlot({ startTime: '18:00', endTime: '18:00' });
    expect(res.status).toBe(400);
  });

  it('rejects startTime > endTime (400)', async () => {
    const res = await createSlot({ startTime: '18:20', endTime: '18:00' });
    expect(res.status).toBe(400);
  });

  // ---------- Create: overlap logic ----------

  it('allows the first slot of a conflict-test block', async () => {
    const res = await createSlot({ startTime: '09:00', endTime: '09:20', appointmentDate: '2026-10-02' });
    expect(res.status).toBe(201);
  });

  it('rejects an overlapping slot for the same doctor, even in a different room (409)', async () => {
    const res = await createSlot({
      roomId: roomA2Id,
      startTime: '09:10',
      endTime: '09:30',
      appointmentDate: '2026-10-02',
    });
    expect(res.status).toBe(409);
  });

  it('rejects an overlapping slot for the same room, even with a different doctor (409)', async () => {
    const res = await createSlot({
      doctorId: doctorA2Id,
      startTime: '09:10',
      endTime: '09:30',
      appointmentDate: '2026-10-02',
    });
    expect(res.status).toBe(409);
  });

  it('allows an adjacent (touching, non-overlapping) slot for the same doctor and room', async () => {
    const res = await createSlot({ startTime: '09:20', endTime: '09:40', appointmentDate: '2026-10-02' });
    expect(res.status).toBe(201);
  });

  it('allows a different doctor in a different room at the same time', async () => {
    const res = await createSlot({
      doctorId: doctorA2Id,
      roomId: roomA2Id,
      startTime: '09:00',
      endTime: '09:20',
      appointmentDate: '2026-10-02',
    });
    expect(res.status).toBe(201);
  });

  // ---------- Update ----------

  let updateTargetSlotId: number;

  it('creates a slot to use as an update target', async () => {
    const res = await createSlot({ startTime: '11:00', endTime: '11:20', appointmentDate: '2026-10-03' });
    expect(res.status).toBe(201);
    updateTargetSlotId = res.body.data.id;
  });

  it('updates only the description', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated note' });
    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('Updated note');
  });

  it('re-applying the same time range does not falsely self-conflict', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startTime: '11:00', endTime: '11:20' });
    expect(res.status).toBe(200);
  });

  it('updates the time to a free window', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startTime: '11:30', endTime: '11:50' });
    expect(res.status).toBe(200);
    expect(res.body.data.startTime).toBe('11:30:00');
  });

  it('updates the room', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roomId: roomA2Id });
    expect(res.status).toBe(200);
    expect(res.body.data.room.id).toBe(roomA2Id);
  });

  it('updates the doctor', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ doctorId: doctorA2Id });
    expect(res.status).toBe(200);
    expect(res.body.data.doctor.id).toBe(doctorA2Id);
  });

  it('detects a doctor conflict on update (409)', async () => {
    // updateTargetSlotId is now doctorA2 @ roomA2, 11:30-11:50, 2026-10-03.
    // The "different doctor in different room" slot created earlier put
    // doctorA2 @ roomA2, 09:00-09:20, 2026-10-02 — use a fresh doctorA2 clash instead.
    const other = await createSlot({
      doctorId: doctorA2Id,
      roomId: roomA1Id,
      startTime: '12:00',
      endTime: '12:20',
      appointmentDate: '2026-10-03',
    });
    expect(other.status).toBe(201);

    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startTime: '12:10', endTime: '12:30' });
    expect(res.status).toBe(409);
  });

  it('detects a room conflict on update (409)', async () => {
    const other = await createSlot({
      doctorId: doctorAId,
      roomId: roomA1Id,
      startTime: '14:30',
      endTime: '14:50',
      appointmentDate: '2026-10-03',
    });
    expect(other.status).toBe(201);

    // updateTargetSlotId is doctorA2 @ roomA2 right now; move it into roomA1
    // at an overlapping time with the slot above.
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roomId: roomA1Id, startTime: '14:40', endTime: '15:00' });
    expect(res.status).toBe(409);
  });

  it('rejects updating to an inactive doctor (400)', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/${updateTargetSlotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ doctorId: doctorInactiveId });
    expect(res.status).toBe(400);
  });

  it('returns 404 when updating a nonexistent slot', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/999999`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'nope' });
    expect(res.status).toBe(404);
  });

  // ---------- Booked-slot guard (real seed data: slot 1 has booking BK-000001) ----------

  it('rejects changing scheduling fields on a slot that already has a booking (409)', async () => {
    const res = await request(app)
      .put(`${SLOTS_API}/1`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startTime: '09:05', endTime: '09:25' });
    expect(res.status).toBe(409);

    // The booking itself must remain completely untouched.
    const booking = await AppDataSource.getRepository(Booking).findOne({ where: { id: 'BK-000001' } });
    expect(booking?.slotId).toBe(1);
    expect(booking?.status).toBe('confirmed');
  });

  it('still allows a description-only update on a booked slot', async () => {
    const original = await AppDataSource.getRepository(TimeSlot).findOne({ where: { id: 1 } });
    const originalDescription = original?.description ?? null;

    const res = await request(app)
      .put(`${SLOTS_API}/1`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Regular checkup' });
    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('Regular checkup');

    // Restore the seed description afterwards.
    await request(app)
      .put(`${SLOTS_API}/1`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: originalDescription as unknown as string });
  });

  it('allows changing scheduling fields once the slot\'s only booking is cancelled', async () => {
    const slot = await createSlot({ startTime: '11:00', endTime: '11:20', appointmentDate: '2026-10-05' });
    expect(slot.status).toBe(201);
    const slotId = slot.body.data.id;

    const booking = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ slotId });
    expect(booking.status).toBe(201);
    createdBookingIds.push(booking.body.data.id);

    const cancel = await request(app)
      .put(`${BOOKINGS_API}/${booking.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(cancel.status).toBe(200);

    const edit = await request(app)
      .put(`${SLOTS_API}/${slotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startTime: '11:05', endTime: '11:25' });
    expect(edit.status).toBe(200);
    expect(edit.body.data.startTime).toBe('11:05:00');
  });

  it('still rejects changing scheduling fields when the booking is active, not cancelled', async () => {
    const slot = await createSlot({ startTime: '11:30', endTime: '11:50', appointmentDate: '2026-10-05' });
    const slotId = slot.body.data.id;

    const booking = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ slotId });
    createdBookingIds.push(booking.body.data.id);

    const edit = await request(app)
      .put(`${SLOTS_API}/${slotId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ startTime: '11:35', endTime: '11:55' });
    expect(edit.status).toBe(409);

    // Clean up so this slot doesn't linger with an active booking.
    await request(app)
      .put(`${BOOKINGS_API}/${booking.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);
  });

  // ---------- Delete ----------

  it('deletes an available slot', async () => {
    const res = await createSlot({ startTime: '10:00', endTime: '10:20', appointmentDate: '2026-10-04' });
    expect(res.status).toBe(201);
    const id = res.body.data.id;

    const del = await request(app).delete(`${SLOTS_API}/${id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);

    const getRes = await request(app).get(`${SLOTS_API}/${id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 404 deleting a nonexistent slot', async () => {
    const res = await request(app).delete(`${SLOTS_API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it('rejects deleting a slot that has a booking (409), and the booking is untouched', async () => {
    const res = await request(app).delete(`${SLOTS_API}/1`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);

    const booking = await AppDataSource.getRepository(Booking).findOne({ where: { id: 'BK-000001' } });
    expect(booking).not.toBeNull();
    expect(booking?.slotId).toBe(1);

    const slot = await AppDataSource.getRepository(TimeSlot).findOne({ where: { id: 1 } });
    expect(slot).not.toBeNull();
  });

  // ---------- GET filters ----------

  it('filters by doctorId', async () => {
    const res = await request(app)
      .get(SLOTS_API)
      .query({ doctorId: doctorAId })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((s: { doctor: { id: number } }) => s.doctor.id === doctorAId)).toBe(true);
  });

  it('filters by roomId', async () => {
    const res = await request(app)
      .get(SLOTS_API)
      .query({ roomId: roomA1Id })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((s: { room: { id: number } }) => s.room.id === roomA1Id)).toBe(true);
  });

  it('filters by appointmentDate', async () => {
    const res = await request(app)
      .get(SLOTS_API)
      .query({ appointmentDate: '2026-10-02' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((s: { appointmentDate: string }) => s.appointmentDate === '2026-10-02')).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('filters by status', async () => {
    const res = await request(app)
      .get(SLOTS_API)
      .query({ status: 'available' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((s: { status: string }) => s.status === 'available')).toBe(true);
  });

  it('gets a slot by id with nested doctor/room/createdBy, no password anywhere', async () => {
    const res = await request(app).get(`${SLOTS_API}/1`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.doctor).toBeTruthy();
    expect(res.body.data.room).toBeTruthy();
    expect(res.body.data.createdBy).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('returns 404 for a nonexistent slot id', async () => {
    const res = await request(app).get(`${SLOTS_API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  // ---------- Manual-only generation (critical CRAS rule) ----------

  it('creates exactly one slot and never auto-generates adjacent slots', async () => {
    const before = await AppDataSource.getRepository(TimeSlot).count();

    const res = await request(app)
      .post(SLOTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        doctorId: 3, // dr.visal, real seed doctor
        roomId: 1, // Room 101, real seed room
        appointmentDate: '2026-09-25',
        startTime: '08:00',
        endTime: '08:20',
        description: 'Morning consultation',
      });
    expect(res.status).toBe(201);
    createdSlotIds.push(res.body.data.id);

    const after = await AppDataSource.getRepository(TimeSlot).count();
    expect(after - before).toBe(1);

    const shouldNotExist = await AppDataSource.getRepository(TimeSlot).find({
      where: [
        { doctorId: 3, appointmentDate: '2026-09-25', startTime: '08:20:00' as never },
        { doctorId: 3, appointmentDate: '2026-09-25', startTime: '08:40:00' as never },
        { doctorId: 3, appointmentDate: '2026-09-25', startTime: '09:00:00' as never },
      ],
    });
    expect(shouldNotExist.length).toBe(0);
  });

  it('list: invalid filters return 400, not 500', async () => {
    for (const query of ['appointmentDate=garbage', 'fromDate=2026-02-30', 'doctorId=abc', 'status=locked']) {
      const res = await request(app).get(`${SLOTS_API}?${query}`).set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(400);
    }
  });
});
