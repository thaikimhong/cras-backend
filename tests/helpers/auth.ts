import request from 'supertest';
import app from '../../src/app';

// The account tests use for admin-only operations. Kept in one place because
// the dev database is also used manually — if the admin account changes
// again, update it here only.
export const TEST_ADMIN_USERNAME = 'admin';
const TEST_ADMIN_PASSWORD = '123456';

export async function loginAs(username: string, password = 'Passw0rd!'): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send({ username, password });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${username}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data.accessToken as string;
}

export function loginAsAdmin(): Promise<string> {
  return loginAs(TEST_ADMIN_USERNAME, TEST_ADMIN_PASSWORD);
}
