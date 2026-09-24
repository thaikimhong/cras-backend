import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { loginAs, loginAsAdmin } from './helpers/auth';

const USERS_API = '/api/v1/users';

describe('User API — list filters', () => {
  let adminToken: string;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    adminToken = await loginAsAdmin();
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  it('filters users by role', async () => {
    const res = await request(app).get(`${USERS_API}?roleId=4&isActive=true`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBeGreaterThan(0);
    expect(res.body.data.data.every((u: { role: { name: string } }) => u.role.name === 'patient')).toBe(true);
  });

  it('rejects invalid filters with 400, not 500', async () => {
    for (const query of ['roleId=abc', 'isActive=yes', 'page=abc', 'limit=1.5']) {
      const res = await request(app).get(`${USERS_API}?${query}`).set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(400);
    }
  });

  it('forbids non-admin roles', async () => {
    const receptionistToken = await loginAs('bopha');
    const res = await request(app).get(USERS_API).set('Authorization', `Bearer ${receptionistToken}`);
    expect(res.status).toBe(403);
  });
});
