import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { Branch } from '../src/entities/branch.entity';
import { loginAs, loginAsAdmin } from './helpers/auth';

const API = '/api/v1/branches';
const TEST_NAME_PREFIX = 'e2e-branch-';

describe('Branch API', () => {
  let adminToken: string;
  let patientToken: string;
  let createdBranchId: number;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();
    patientToken = await loginAs('mony');
  });

  afterAll(async () => {
    try {
      await AppDataSource.getRepository(Branch)
        .createQueryBuilder()
        .delete()
        .where('name LIKE :prefix', { prefix: `${TEST_NAME_PREFIX}%` })
        .execute();
    } finally {
      await AppDataSource.destroy();
    }
  });

  it('allows an anonymous request to browse branches (public portal)', async () => {
    const res = await request(app).get(API);
    expect(res.status).toBe(200);
  });

  it('allows a non-admin user to browse branches too', async () => {
    const res = await request(app).get(API).set('Authorization', `Bearer ${patientToken}`);
    expect(res.status).toBe(200);
  });

  it('lists branches for an admin, including the seeded Kimhong Clinic', async () => {
    const res = await request(app).get(API).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.some((b: { name: string }) => b.name === 'Kimhong Clinic')).toBe(true);
  });

  it('creates a branch with only the required field', async () => {
    const res = await request(app)
      .post(API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_NAME_PREFIX}Minimal` });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe(`${TEST_NAME_PREFIX}Minimal`);
    expect(res.body.data.logo).toBeNull();
    createdBranchId = res.body.data.id;
  });

  it('rejects creation with an empty name (400)', async () => {
    const res = await request(app).post(API).set('Authorization', `Bearer ${adminToken}`).send({ name: '' });
    expect(res.status).toBe(400);
  });

  it('rejects creation with a name over 100 chars (400)', async () => {
    const res = await request(app)
      .post(API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'x'.repeat(101) });
    expect(res.status).toBe(400);
  });

  it('gets a branch by id', async () => {
    const res = await request(app).get(`${API}/${createdBranchId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(createdBranchId);
  });

  it('returns 404 for a nonexistent branch id', async () => {
    const res = await request(app).get(`${API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it('partially updates a branch', async () => {
    const res = await request(app)
      .put(`${API}/${createdBranchId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ phone: '012345678' });

    expect(res.status).toBe(200);
    expect(res.body.data.phone).toBe('012345678');
    expect(res.body.data.name).toBe(`${TEST_NAME_PREFIX}Minimal`);
  });

  it('rejects a non-admin update attempt', async () => {
    const res = await request(app)
      .put(`${API}/${createdBranchId}`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ phone: '000' });
    expect(res.status).toBe(403);
  });
});
