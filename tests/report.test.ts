import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { loginAs } from './helpers/auth';

const REPORTS_API = '/api/v1/reports';

// These tests read real, pre-existing seed data only (no mutation, no
// cleanup needed): dr.visal (doctorId 3, departmentId 1) has two seed slots
// on 2026-09-05 — slot 1 (booked, with booking BK-000001 confirmed) and
// slot 2 (blocked). Every other test file in this suite uses dates in
// October/November/December 2026 or its own temp branch, so nothing else
// touches 2026-09-05 for this doctor.

describe('Report API', () => {
  let adminToken: string;
  let receptionistToken: string;
  let doctorToken: string;
  let patientToken: string;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAs('sothea');
    receptionistToken = await loginAs('bopha');
    doctorToken = await loginAs('dr.visal');
    patientToken = await loginAs('mony');
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  // ---------- Authorization ----------

  it('rejects an unauthenticated request', async () => {
    const res = await request(app).get(`${REPORTS_API}/occupancy`);
    expect(res.status).toBe(401);
  });

  it('forbids receptionist, doctor, and patient from viewing reports', async () => {
    for (const token of [receptionistToken, doctorToken, patientToken]) {
      const res = await request(app).get(`${REPORTS_API}/occupancy`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    }
  });

  it('allows admin to view reports', async () => {
    const res = await request(app).get(`${REPORTS_API}/occupancy`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  // ---------- Occupancy ----------

  it('computes occupancy correctly for dr.visal on 2026-09-05 (1 booked of 2 slots)', async () => {
    const res = await request(app)
      .get(`${REPORTS_API}/occupancy`)
      .query({ doctorId: 3, fromDate: '2026-09-05', toDate: '2026-09-05' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.totalSlots).toBe(2);
    expect(res.body.data.occupiedSlots).toBe(1);
    expect(res.body.data.occupancyRate).toBe(50);
  });

  // ---------- No-show ----------

  it('computes no-show rate correctly for dr.visal on 2026-09-05 (0 no-shows of 1 appointment)', async () => {
    const res = await request(app)
      .get(`${REPORTS_API}/no-show`)
      .query({ doctorId: 3, fromDate: '2026-09-05', toDate: '2026-09-05' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.totalAppointments).toBe(1);
    expect(res.body.data.noShowAppointments).toBe(0);
    expect(res.body.data.noShowRate).toBe(0);
  });

  // ---------- Appointment trend ----------

  it('groups appointment volume daily for dr.visal on 2026-09-05', async () => {
    const res = await request(app)
      .get(`${REPORTS_API}/appointments/trend`)
      .query({ groupBy: 'daily', doctorId: 3, fromDate: '2026-09-05', toDate: '2026-09-05' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ period: '2026-09-05', appointments: 1 }]);
  });

  it('rejects an invalid groupBy value (400)', async () => {
    const res = await request(app)
      .get(`${REPORTS_API}/appointments/trend`)
      .query({ groupBy: 'hourly' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });

  // ---------- Doctor report ----------

  it('computes per-doctor stats correctly for General Medicine on 2026-09-05', async () => {
    const res = await request(app)
      .get(`${REPORTS_API}/doctors`)
      .query({ departmentId: 1, fromDate: '2026-09-05', toDate: '2026-09-05' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const drVisalRow = res.body.data.find((row: { doctor: { id: number } }) => row.doctor.id === 3);
    expect(drVisalRow).toBeTruthy();
    expect(drVisalRow.totalSlots).toBe(2);
    expect(drVisalRow.bookedSlots).toBe(1);
    expect(drVisalRow.completedAppointments).toBe(0);
    expect(drVisalRow.cancelledAppointments).toBe(0);
    expect(drVisalRow.noShows).toBe(0);
    expect(drVisalRow.occupancyRate).toBe(50);
  });
});
