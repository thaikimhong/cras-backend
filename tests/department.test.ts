import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { Department } from '../src/entities/department.entity';
import { loginAs, loginAsAdmin } from './helpers/auth';

const API = '/api/v1/departments';
const TEST_NAME_PREFIX = 'e2e-dept-';

describe('Department API', () => {
  let adminToken: string;
  let doctorToken: string;
  let createdDepartmentId: number;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();
    doctorToken = await loginAs('dr.visal');
  });

  afterAll(async () => {
    try {
      await AppDataSource.getRepository(Department)
        .createQueryBuilder()
        .delete()
        .where('name LIKE :prefix', { prefix: `${TEST_NAME_PREFIX}%` })
        .execute();
    } finally {
      await AppDataSource.destroy();
    }
  });

  it('allows an anonymous request to browse departments (public portal)', async () => {
    const res = await request(app).get(API);
    expect(res.status).toBe(200);
  });

  it('allows a non-admin user (doctor) to browse departments too', async () => {
    const res = await request(app).get(API).set('Authorization', `Bearer ${doctorToken}`);
    expect(res.status).toBe(200);
  });

  it('lists departments for an admin, including seeded General Medicine', async () => {
    const res = await request(app).get(API).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((d: { name: string }) => d.name === 'General Medicine')).toBe(true);
  });

  it('creates a department', async () => {
    const res = await request(app)
      .post(API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `${TEST_NAME_PREFIX}Cardiology`, description: 'Heart stuff' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe(`${TEST_NAME_PREFIX}Cardiology`);
    createdDepartmentId = res.body.data.id;
  });

  it('rejects creation with an empty name (400)', async () => {
    const res = await request(app).post(API).set('Authorization', `Bearer ${adminToken}`).send({ name: '' });
    expect(res.status).toBe(400);
  });

  it('gets a department by id', async () => {
    const res = await request(app)
      .get(`${API}/${createdDepartmentId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(createdDepartmentId);
  });

  it('returns 404 for a nonexistent department id', async () => {
    const res = await request(app).get(`${API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it('partially updates a department', async () => {
    const res = await request(app)
      .put(`${API}/${createdDepartmentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated description' });

    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('Updated description');
    expect(res.body.data.name).toBe(`${TEST_NAME_PREFIX}Cardiology`);
  });

  it('rejects a non-admin update attempt', async () => {
    const res = await request(app)
      .put(`${API}/${createdDepartmentId}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ description: 'nope' });
    expect(res.status).toBe(403);
  });
});
