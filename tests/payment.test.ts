import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { User } from '../src/entities/user.entity';
import { Branch } from '../src/entities/branch.entity';
import { Room } from '../src/entities/room.entity';
import { TimeSlot } from '../src/entities/time-slot.entity';
import { Booking } from '../src/entities/booking.entity';
import { Payment } from '../src/entities/payment.entity';
import { loginAs, loginAsAdmin } from './helpers/auth';

const PAYMENTS_API = '/api/v1/payments';
const BOOKINGS_API = '/api/v1/bookings';
const SLOTS_API = '/api/v1/time-slots';
const BRANCHES_API = '/api/v1/branches';
const ROOMS_API = '/api/v1/rooms';
const DOCTORS_API = '/api/v1/doctors';
const TEST_PREFIX = 'e2e-payment-';
const GENERAL_MEDICINE_DEPT_ID = 1;

describe('Payment API', () => {
  let adminToken: string;
  let receptionistToken: string;
  let doctorToken: string;
  let patientToken: string;

  let branchId: number;
  let roomId: number;
  let doctorId: number;

  const createdPaymentIds: number[] = [];
  const createdBookingIds: string[] = [];
  const createdSlotIds: number[] = [];

  async function createTempBooking(startTime: string, endTime: string, appointmentDate = '2026-11-15') {
    const slotRes = await request(app)
      .post(SLOTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ doctorId, roomId, appointmentDate, startTime, endTime });
    expect(slotRes.status).toBe(201);
    createdSlotIds.push(slotRes.body.data.id);

    const bookingRes = await request(app)
      .post(BOOKINGS_API)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ slotId: slotRes.body.data.id });
    expect(bookingRes.status).toBe(201);
    createdBookingIds.push(bookingRes.body.data.id);
    return bookingRes.body.data.id as string;
  }

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();
    receptionistToken = await loginAs('bopha');
    doctorToken = await loginAs('dr.visal');
    patientToken = await loginAs('mony');

    const branch = await request(app)
      .post(BRANCHES_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_PREFIX}Branch` });
    branchId = branch.body.data.id;

    const room = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId, roomNumber: 'P1' });
    roomId = room.body.data.id;

    const doctor = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctor`,
        password: 'Passw0rd!',
        fullName: 'Payment Test Doctor',
        branchId,
        departmentId: GENERAL_MEDICINE_DEPT_ID,
      });
    doctorId = doctor.body.data.id;
  });

  afterAll(async () => {
    // try/finally: AppDataSource.destroy() must run even if a cleanup step
    // fails, or the connection leaks and the test process never exits.
    try {
      if (createdPaymentIds.length) {
        await AppDataSource.getRepository(Payment)
          .createQueryBuilder()
          .delete()
          .where('id IN (:...ids)', { ids: createdPaymentIds })
          .execute();
      }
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

  it('rejects an unauthenticated request', async () => {
    const res = await request(app).post(PAYMENTS_API).send({ bookingId: 'BK-000001', amount: 10 });
    expect(res.status).toBe(401);
  });

  it('forbids a patient from creating a payment', async () => {
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ bookingId: 'BK-000001', amount: 10 });
    expect(res.status).toBe(403);
  });

  it('forbids a doctor from creating a payment', async () => {
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ bookingId: 'BK-000001', amount: 10 });
    expect(res.status).toBe(403);
  });

  // ---------- Creation ----------

  it('allows an admin to create a payment', async () => {
    const bookingId = await createTempBooking('08:00', '08:20');
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 20, paymentMethod: 'cash' });
    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe('20.00');
    expect(res.body.data.paymentStatus).toBe('unpaid');
    createdPaymentIds.push(res.body.data.id);
  });

  it('allows a receptionist to create a payment', async () => {
    const bookingId = await createTempBooking('08:20', '08:40');
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ bookingId, amount: 25.5, paymentMethod: 'qr', paymentStatus: 'paid', transactionRef: 'TRX-TEST-1' });
    expect(res.status).toBe(201);
    expect(res.body.data.paymentStatus).toBe('paid');
    createdPaymentIds.push(res.body.data.id);
  });

  it('rejects a duplicate payment for the same booking (409)', async () => {
    const bookingId = await createTempBooking('08:40', '09:00');
    const first = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10 });
    expect(first.status).toBe(201);
    createdPaymentIds.push(first.body.data.id);

    const second = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10 });
    expect(second.status).toBe(409);
  });

  it('rejects a payment for a nonexistent booking (404)', async () => {
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId: 'BK-999999', amount: 10 });
    expect(res.status).toBe(404);
  });

  it('rejects a payment missing amount (400)', async () => {
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId: 'BK-000001' });
    expect(res.status).toBe(400);
  });

  it('rejects an invalid paymentMethod (400)', async () => {
    const bookingId = await createTempBooking('09:00', '09:20');
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10, paymentMethod: 'bitcoin' });
    expect(res.status).toBe(400);
  });

  it('rejects unknown fields (400)', async () => {
    const bookingId = await createTempBooking('09:20', '09:40');
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10, randomField: 'nope' });
    expect(res.status).toBe(400);
  });

  // ---------- Get ----------

  it('gets an existing payment by id (real seed payment)', async () => {
    const res = await request(app).get(`${PAYMENTS_API}/1`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.bookingId).toBe('BK-000001');
    expect(res.body.data.amount).toBe('15.00');
    expect(res.body.data.paymentStatus).toBe('paid');
  });

  it('gets a payment by booking id (real seed payment)', async () => {
    const res = await request(app)
      .get(`${PAYMENTS_API}/booking/BK-000001`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(1);
  });

  it('returns 404 for a nonexistent payment id', async () => {
    const res = await request(app).get(`${PAYMENTS_API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  // ---------- Update & status transitions ----------

  it('updates editable payment fields', async () => {
    const bookingId = await createTempBooking('10:00', '10:20');
    const created = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10 });
    createdPaymentIds.push(created.body.data.id);

    const res = await request(app)
      .put(`${PAYMENTS_API}/${created.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ transactionRef: 'TRX-UPDATED', amount: 12.5 });
    expect(res.status).toBe(200);
    expect(res.body.data.transactionRef).toBe('TRX-UPDATED');
    expect(res.body.data.amount).toBe('12.50');
  });

  it('walks unpaid → paid → refunded, and rejects invalid transitions', async () => {
    const bookingId = await createTempBooking('10:20', '10:40');
    const created = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10 });
    const id = created.body.data.id;
    createdPaymentIds.push(id);
    expect(created.body.data.paymentStatus).toBe('unpaid');

    const invalidJump = await request(app)
      .put(`${PAYMENTS_API}/${id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentStatus: 'refunded' });
    expect(invalidJump.status).toBe(409);

    const toPaid = await request(app)
      .put(`${PAYMENTS_API}/${id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentStatus: 'paid' });
    expect(toPaid.status).toBe(200);
    expect(toPaid.body.data.paymentStatus).toBe('paid');

    const backToUnpaid = await request(app)
      .put(`${PAYMENTS_API}/${id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentStatus: 'unpaid' });
    expect(backToUnpaid.status).toBe(409);

    const toRefunded = await request(app)
      .put(`${PAYMENTS_API}/${id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentStatus: 'refunded' });
    expect(toRefunded.status).toBe(200);
    expect(toRefunded.body.data.paymentStatus).toBe('refunded');

    // Refunded is terminal — cannot be modified further.
    const editAfterRefund = await request(app)
      .put(`${PAYMENTS_API}/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 99 });
    expect(editAfterRefund.status).toBe(409);
  });

  it('rejects a zero or negative amount (400)', async () => {
    const bookingId = await createTempBooking('11:00', '11:20');
    for (const amount of [0, -5]) {
      const res = await request(app)
        .post(PAYMENTS_API)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ bookingId, amount });
      expect(res.status).toBe(400);
    }
  });

  it('rejects an invalid paymentStatus (400)', async () => {
    const bookingId = await createTempBooking('11:20', '11:40');
    const res = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10, paymentStatus: 'pending' });
    expect(res.status).toBe(400);
  });

  it('does not change the booking status when a payment is created and paid', async () => {
    const bookingId = await createTempBooking('11:40', '12:00');
    const created = await request(app)
      .post(PAYMENTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bookingId, amount: 10 });
    createdPaymentIds.push(created.body.data.id);
    await request(app)
      .put(`${PAYMENTS_API}/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentStatus: 'paid' });

    const booking = await request(app).get(`${BOOKINGS_API}/${bookingId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(booking.body.data.status).toBe('confirmed');
    expect(booking.body.data.payment.paymentStatus).toBe('paid');
  });

  it('lists payments for staff, filterable by status', async () => {
    const all = await request(app).get(PAYMENTS_API).set('Authorization', `Bearer ${receptionistToken}`);
    expect(all.status).toBe(200);
    expect(all.body.data.some((p: { bookingId: string }) => p.bookingId === 'BK-000001')).toBe(true);

    const paid = await request(app)
      .get(`${PAYMENTS_API}?paymentStatus=paid`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(paid.status).toBe(200);
    expect(paid.body.data.length).toBeGreaterThan(0);
    expect(paid.body.data.every((p: { paymentStatus: string }) => p.paymentStatus === 'paid')).toBe(true);
  });

  it('rejects an invalid list filter (400) and forbids patients from listing payments (403)', async () => {
    const bad = await request(app)
      .get(`${PAYMENTS_API}?paymentStatus=pending`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bad.status).toBe(400);

    const patient = await request(app).get(PAYMENTS_API).set('Authorization', `Bearer ${patientToken}`);
    expect(patient.status).toBe(403);
  });
});
