import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { User } from '../src/entities/user.entity';
import { Branch } from '../src/entities/branch.entity';
import { Room } from '../src/entities/room.entity';
import { TimeSlot } from '../src/entities/time-slot.entity';
import { Booking } from '../src/entities/booking.entity';
import { loginAs } from './helpers/auth';

const BOOKINGS_API = '/api/v1/bookings';
const SLOTS_API = '/api/v1/time-slots';
const BRANCHES_API = '/api/v1/branches';
const ROOMS_API = '/api/v1/rooms';
const DOCTORS_API = '/api/v1/doctors';
const TEST_PREFIX = 'e2e-booking-';
const GENERAL_MEDICINE_DEPT_ID = 1;

describe('Booking API', () => {
  let adminToken: string;
  let receptionistToken: string;
  let doctorToken: string;
  let patient1Token: string; // mony
  let patient2Token: string; // sophea

  let branchId: number;
  let roomId: number;
  let doctorId: number;

  const createdBookingIds: string[] = [];
  const createdSlotIds: number[] = [];

  async function createTempSlot(startTime: string, endTime: string, appointmentDate = '2026-11-01') {
    const res = await request(app)
      .post(SLOTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ doctorId, roomId, appointmentDate, startTime, endTime });
    expect(res.status).toBe(201);
    createdSlotIds.push(res.body.data.id);
    return res.body.data.id as number;
  }

  async function bookSlot(slotId: number, token = patient1Token, complaintNotes = 'Test complaint') {
    const res = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${token}`)
      .send({ slotId, complaintNotes });
    if (res.status === 201) {
      createdBookingIds.push(res.body.data.id);
    }
    return res;
  }

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAs('sothea');
    receptionistToken = await loginAs('bopha');
    doctorToken = await loginAs('dr.visal');
    patient1Token = await loginAs('mony');
    patient2Token = await loginAs('sophea');

    const branch = await request(app)
      .post(BRANCHES_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_PREFIX}Branch` });
    branchId = branch.body.data.id;

    const room = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId, roomNumber: 'B1' });
    roomId = room.body.data.id;

    const doctor = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctor`,
        password: 'Passw0rd!',
        fullName: 'Booking Test Doctor',
        branchId,
        departmentId: GENERAL_MEDICINE_DEPT_ID,
      });
    doctorId = doctor.body.data.id;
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
      if (createdSlotIds.length) {
        await AppDataSource.getRepository(TimeSlot)
          .createQueryBuilder()
          .delete()
          .where('id IN (:...ids)', { ids: createdSlotIds })
          .execute();
      }
      await AppDataSource.getRepository(User)
        .createQueryBuilder()
        .delete()
        .where('username LIKE :prefix', { prefix: `${TEST_PREFIX}%` })
        .execute();
      await AppDataSource.getRepository(Room)
        .createQueryBuilder()
        .delete()
        .where('branchId = :branchId', { branchId })
        .execute();
      await AppDataSource.getRepository(Branch)
        .createQueryBuilder()
        .delete()
        .where('id = :branchId', { branchId })
        .execute();
    } finally {
      await AppDataSource.destroy();
    }
  });

  // ---------- Authorization ----------

  it('rejects an unauthenticated create request', async () => {
    const res = await request(app).post(BOOKINGS_API).send({ slotId: 1 });
    expect(res.status).toBe(401);
  });

  it('allows a patient to create a booking', async () => {
    const slotId = await createTempSlot('08:00', '08:20');
    const res = await bookSlot(slotId);
    expect(res.status).toBe(201);
  });

  it('forbids a doctor from creating a booking', async () => {
    const slotId = await createTempSlot('08:20', '08:40');
    const res = await bookSlot(slotId, doctorToken);
    expect(res.status).toBe(403);
  });

  it('forbids an admin from creating a booking (patient-only action)', async () => {
    const slotId = await createTempSlot('08:40', '09:00');
    const res = await bookSlot(slotId, adminToken);
    expect(res.status).toBe(403);
  });

  it('allows admin and receptionist to list bookings', async () => {
    for (const token of [adminToken, receptionistToken]) {
      const res = await request(app).get(BOOKINGS_API).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    }
  });

  it('forbids a patient from checking in a booking', async () => {
    const slotId = await createTempSlot('09:00', '09:20');
    const booked = await bookSlot(slotId);
    const res = await request(app)
      .put(`${BOOKINGS_API}/${booked.body.data.id}/check-in`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(res.status).toBe(403);
  });

  it('forbids a patient from completing a booking', async () => {
    const slotId = await createTempSlot('09:20', '09:40');
    const booked = await bookSlot(slotId);
    const res = await request(app)
      .put(`${BOOKINGS_API}/${booked.body.data.id}/complete`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(res.status).toBe(403);
  });

  it('forbids a patient from marking a booking no-show', async () => {
    const slotId = await createTempSlot('09:40', '10:00');
    const booked = await bookSlot(slotId);
    const res = await request(app)
      .put(`${BOOKINGS_API}/${booked.body.data.id}/no-show`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(res.status).toBe(403);
  });

  // ---------- Creation ----------

  it('creates a valid booking with status confirmed and correct nested data', async () => {
    const slotId = await createTempSlot('10:00', '10:20');
    const res = await bookSlot(slotId, patient1Token, 'Sore throat');
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('confirmed');
    expect(res.body.data.complaintNotes).toBe('Sore throat');
    expect(res.body.data.slot.id).toBe(slotId);
    expect(res.body.data.patient.username).toBe('mony');
  });

  it('rejects booking a nonexistent slot (404)', async () => {
    const res = await bookSlot(999999);
    expect(res.status).toBe(404);
  });

  it('rejects booking an already-booked slot (409)', async () => {
    const slotId = await createTempSlot('10:20', '10:40');
    const first = await bookSlot(slotId, patient1Token);
    expect(first.status).toBe(201);

    const second = await bookSlot(slotId, patient2Token);
    expect(second.status).toBe(409);
  });

  it('rejects a booking missing slotId (400)', async () => {
    const res = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${patient1Token}`)
      .send({ complaintNotes: 'no slot' });
    expect(res.status).toBe(400);
  });

  it('rejects a client-supplied patientId field (400, unknown field)', async () => {
    const slotId = await createTempSlot('10:40', '11:00');
    const res = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${patient1Token}`)
      .send({ slotId, patientId: 999 });
    expect(res.status).toBe(400);
  });

  it('rejects a client-supplied status field (400, unknown field)', async () => {
    const slotId = await createTempSlot('11:00', '11:20');
    const res = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${patient1Token}`)
      .send({ slotId, status: 'completed' });
    expect(res.status).toBe(400);
  });

  it('cannot be impersonated: patientId always comes from the JWT, not the body', async () => {
    const slotId = await createTempSlot('11:20', '11:40');
    // Even though the field is rejected outright above, confirm end-to-end
    // that a booking made by patient1 is owned by patient1, never anyone else.
    const res = await bookSlot(slotId, patient1Token);
    expect(res.status).toBe(201);
    expect(res.body.data.patient.username).toBe('mony');
  });

  // ---------- Ownership ----------

  it('allows a patient to view their own booking', async () => {
    const slotId = await createTempSlot('12:00', '12:20');
    const booked = await bookSlot(slotId, patient1Token);
    const res = await request(app)
      .get(`${BOOKINGS_API}/${booked.body.data.id}`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(res.status).toBe(200);
  });

  it("returns 404 when a patient requests another patient's booking", async () => {
    const slotId = await createTempSlot('12:20', '12:40');
    const booked = await bookSlot(slotId, patient1Token);
    const res = await request(app)
      .get(`${BOOKINGS_API}/${booked.body.data.id}`)
      .set('Authorization', `Bearer ${patient2Token}`);
    expect(res.status).toBe(404);
  });

  // ---------- Lifecycle ----------

  it('walks confirmed → arrived → completed', async () => {
    const slotId = await createTempSlot('13:00', '13:20');
    const booked = await bookSlot(slotId, patient1Token);
    const id = booked.body.data.id;

    const checkIn = await request(app)
      .put(`${BOOKINGS_API}/${id}/check-in`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(checkIn.status).toBe(200);
    expect(checkIn.body.data.status).toBe('arrived');

    const complete = await request(app)
      .put(`${BOOKINGS_API}/${id}/complete`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(complete.status).toBe(200);
    expect(complete.body.data.status).toBe('completed');

    // ---- invalid transitions from a terminal state ----
    const cancelAfterComplete = await request(app)
      .put(`${BOOKINGS_API}/${id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(cancelAfterComplete.status).toBe(409);

    const arriveAfterComplete = await request(app)
      .put(`${BOOKINGS_API}/${id}/check-in`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(arriveAfterComplete.status).toBe(409);
  });

  it('walks confirmed → no_show, and no_show is terminal', async () => {
    const slotId = await createTempSlot('13:20', '13:40');
    const booked = await bookSlot(slotId, patient1Token);
    const id = booked.body.data.id;

    const noShow = await request(app)
      .put(`${BOOKINGS_API}/${id}/no-show`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(noShow.status).toBe(200);
    expect(noShow.body.data.status).toBe('no_show');

    const completeAfterNoShow = await request(app)
      .put(`${BOOKINGS_API}/${id}/complete`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(completeAfterNoShow.status).toBe(409);
  });

  it('rejects check-in on a completed booking (completed → arrived invalid)', async () => {
    const slotId = await createTempSlot('13:40', '14:00');
    const booked = await bookSlot(slotId, patient1Token);
    const id = booked.body.data.id;
    await request(app).put(`${BOOKINGS_API}/${id}/check-in`).set('Authorization', `Bearer ${adminToken}`);
    await request(app).put(`${BOOKINGS_API}/${id}/complete`).set('Authorization', `Bearer ${adminToken}`);

    const res = await request(app).put(`${BOOKINGS_API}/${id}/check-in`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
  });

  it('rejects trying to re-cancel an already-cancelled booking (cancelled is terminal)', async () => {
    const slotId = await createTempSlot('14:00', '14:20');
    const booked = await bookSlot(slotId, patient1Token);
    const id = booked.body.data.id;

    const cancel1 = await request(app)
      .put(`${BOOKINGS_API}/${id}/cancel`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(cancel1.status).toBe(200);

    const cancel2 = await request(app)
      .put(`${BOOKINGS_API}/${id}/cancel`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(cancel2.status).toBe(409);

    const checkInAfterCancel = await request(app)
      .put(`${BOOKINGS_API}/${id}/check-in`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(checkInAfterCancel.status).toBe(409);
  });

  // ---------- Cancellation restores slot availability ----------

  it('cancellation sets booking to cancelled and slot back to available', async () => {
    const slotId = await createTempSlot('14:20', '14:40');
    const booked = await bookSlot(slotId, patient1Token);
    const id = booked.body.data.id;

    const slotBefore = await request(app)
      .get(`${SLOTS_API}/${slotId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(slotBefore.body.data.status).toBe('booked');

    const cancel = await request(app)
      .put(`${BOOKINGS_API}/${id}/cancel`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('cancelled');

    const slotAfter = await request(app)
      .get(`${SLOTS_API}/${slotId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(slotAfter.body.data.status).toBe('available');

    // The now-available slot can be booked again by someone else.
    const rebooked = await bookSlot(slotId, patient2Token);
    expect(rebooked.status).toBe(201);
  });

  // ---------- Concurrency ----------

  it('allows only one of two simultaneous bookings for the same slot to succeed', async () => {
    const slotId = await createTempSlot('15:00', '15:20');

    const [resA, resB] = await Promise.all([
      request(app).post(BOOKINGS_API).set('Authorization', `Bearer ${patient1Token}`).send({ slotId }),
      request(app).post(BOOKINGS_API).set('Authorization', `Bearer ${patient2Token}`).send({ slotId }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winner = resA.status === 201 ? resA : resB;
    createdBookingIds.push(winner.body.data.id);

    const bookingsForSlot = await AppDataSource.getRepository(Booking).find({ where: { slotId } });
    expect(bookingsForSlot.length).toBe(1);

    const slot = await AppDataSource.getRepository(TimeSlot).findOne({ where: { id: slotId } });
    expect(slot?.status).toBe('booked');
  });
});
