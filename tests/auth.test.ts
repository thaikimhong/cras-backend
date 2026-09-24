import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { User } from '../src/entities/user.entity';
import { Booking } from '../src/entities/booking.entity';
import { TimeSlot } from '../src/entities/time-slot.entity';
import { Room } from '../src/entities/room.entity';
import { loginAsAdmin } from './helpers/auth';

const AUTH_API = '/api/v1/auth';
const BOOKINGS_API = '/api/v1/bookings';
const SLOTS_API = '/api/v1/time-slots';
const BRANCHES_API = '/api/v1/branches';
const ROOMS_API = '/api/v1/rooms';
const DOCTORS_API = '/api/v1/doctors';
const TEST_PREFIX = 'e2e-auth-';
const GENERAL_MEDICINE_DEPT_ID = 1;

describe('Auth API — register', () => {
  let adminToken: string;
  let branchId: number;
  let roomId: number;
  let doctorId: number;

  const createdSlotIds: number[] = [];
  const createdBookingIds: string[] = [];

  async function createTempSlot(startTime: string, endTime: string, appointmentDate = '2026-12-01') {
    const res = await request(app)
      .post(SLOTS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ doctorId, roomId, appointmentDate, startTime, endTime });
    expect(res.status).toBe(201);
    createdSlotIds.push(res.body.data.id);
    return res.body.data.id as number;
  }

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();

    const branch = await request(app)
      .post(BRANCHES_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_PREFIX}Branch` });
    branchId = branch.body.data.id;

    const room = await request(app)
      .post(ROOMS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId, roomNumber: 'A1' });
    roomId = room.body.data.id;

    const doctor = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}doctor`,
        password: 'Passw0rd!',
        fullName: 'Auth Test Doctor',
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
        .orWhere('tel LIKE :guestTelPrefix', { guestTelPrefix: '0911%' })
        .execute();
      await AppDataSource.getRepository(Room).createQueryBuilder().delete().where('branchId = :branchId', { branchId }).execute();
    } finally {
      await AppDataSource.destroy();
    }
  });

  it('registers a brand-new patient and returns a usable access token', async () => {
    const res = await request(app).post(`${AUTH_API}/register`).send({
      username: `${TEST_PREFIX}new`,
      password: 'Passw0rd!',
      fullName: 'Fresh Patient',
      tel: '091100001',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user.role.name).toBe('patient');

    const me = await request(app).get(`${AUTH_API}/me`).set('Authorization', `Bearer ${res.body.data.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.username).toBe(`${TEST_PREFIX}new`);
  });

  it('rejects a username that is already taken (409)', async () => {
    const res = await request(app).post(`${AUTH_API}/register`).send({
      username: 'admin',
      password: 'Passw0rd!',
      fullName: 'Someone Else',
      tel: '091100002',
    });
    expect(res.status).toBe(409);
  });

  it('rejects a phone number that already belongs to a registered (non-guest) account (409)', async () => {
    await request(app).post(`${AUTH_API}/register`).send({
      username: `${TEST_PREFIX}dup1`,
      password: 'Passw0rd!',
      fullName: 'Dup One',
      tel: '091100003',
    });

    const res = await request(app).post(`${AUTH_API}/register`).send({
      username: `${TEST_PREFIX}dup2`,
      password: 'Passw0rd!',
      fullName: 'Dup Two',
      tel: '091100003',
    });
    expect(res.status).toBe(409);
  });

  it('rejects invalid input (400)', async () => {
    const res = await request(app).post(`${AUTH_API}/register`).send({
      username: 'ab',
      password: '123',
      fullName: '',
      tel: '1',
    });
    expect(res.status).toBe(400);
  });

  it('claims an existing guest-booking record by phone instead of creating a duplicate patient', async () => {
    const slotId = await createTempSlot('09:00', '09:20');
    const guestTel = '091100099';

    const guestBooking = await request(app).post(BOOKINGS_API).send({
      slotId,
      guestName: 'Walk-in Guest',
      guestPhone: guestTel,
    });
    expect(guestBooking.status).toBe(201);
    createdBookingIds.push(guestBooking.body.data.id);
    const guestPatientId = guestBooking.body.data.patient.id;

    // The guest account has a random, unknown password — it cannot log in yet.
    const blockedLogin = await request(app).post(`${AUTH_API}/login`).send({ username: guestBooking.body.data.patient.username, password: 'anything' });
    expect(blockedLogin.status).toBe(401);

    const registerRes = await request(app).post(`${AUTH_API}/register`).send({
      username: `${TEST_PREFIX}claimed`,
      password: 'Passw0rd!',
      fullName: 'Walk-in Guest',
      tel: guestTel,
    });
    expect(registerRes.status).toBe(201);
    expect(registerRes.body.data.user.id).toBe(guestPatientId);

    const myBookings = await request(app).get(BOOKINGS_API).set('Authorization', `Bearer ${registerRes.body.data.accessToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data.some((b: { id: string }) => b.id === guestBooking.body.data.id)).toBe(true);

    // The phone is now claimed — a second registration attempt must be rejected, not silently reclaim it.
    const reclaim = await request(app).post(`${AUTH_API}/register`).send({
      username: `${TEST_PREFIX}reclaim`,
      password: 'Passw0rd!',
      fullName: 'Someone Else',
      tel: guestTel,
    });
    expect(reclaim.status).toBe(409);
  });

  it('only lets one of two concurrent registrations claim the same guest phone, and the winner keeps their own credentials', async () => {
    const slotId = await createTempSlot('09:20', '09:40');
    const guestTel = '091100077';

    const guestBooking = await request(app).post(BOOKINGS_API).send({ slotId, guestName: 'Race Guest', guestPhone: guestTel });
    expect(guestBooking.status).toBe(201);
    createdBookingIds.push(guestBooking.body.data.id);

    const [resA, resB] = await Promise.all([
      request(app).post(`${AUTH_API}/register`).send({ username: `${TEST_PREFIX}racerA`, password: 'PasswordA1!', fullName: 'Racer A', tel: guestTel }),
      request(app).post(`${AUTH_API}/register`).send({ username: `${TEST_PREFIX}racerB`, password: 'PasswordB1!', fullName: 'Racer B', tel: guestTel }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winner = resA.status === 201 ? { res: resA, username: `${TEST_PREFIX}racerA`, password: 'PasswordA1!' } : { res: resB, username: `${TEST_PREFIX}racerB`, password: 'PasswordB1!' };

    // The winner's own submitted credentials must still work — not silently
    // overwritten by the loser's request racing the same row.
    const login = await request(app).post(`${AUTH_API}/login`).send({ username: winner.username, password: winner.password });
    expect(login.status).toBe(200);
    expect(login.body.data.user.id).toBe(winner.res.body.data.user.id);
  });

  it('rejects a duplicate username with 409 even when two registrations race for it', async () => {
    const sharedUsername = `${TEST_PREFIX}sameuser`;

    const [resA, resB] = await Promise.all([
      request(app).post(`${AUTH_API}/register`).send({ username: sharedUsername, password: 'Passw0rd!', fullName: 'First', tel: '091100081' }),
      request(app).post(`${AUTH_API}/register`).send({ username: sharedUsername, password: 'Passw0rd!', fullName: 'Second', tel: '091100082' }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);
  });
});
