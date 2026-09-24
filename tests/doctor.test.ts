import request from 'supertest';
import app from '../src/app';
import { AppDataSource } from '../src/config/data-source';
import { User } from '../src/entities/user.entity';
import { Branch } from '../src/entities/branch.entity';
import { loginAs, loginAsAdmin, TEST_ADMIN_USERNAME } from './helpers/auth';

const DOCTORS_API = '/api/v1/doctors';
const BRANCHES_API = '/api/v1/branches';
const TEST_PREFIX = 'e2e-doctor-';

describe('Doctor API', () => {
  let adminToken: string;
  let receptionistToken: string;
  let doctorToken: string;
  let patientToken: string;

  let branchAId: number;
  let branchBId: number;
  const generalMedicineDeptId = 1;
  const dermatologyDeptId = 2;

  let createdDoctorId: number;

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
  });

  afterAll(async () => {
    try {
      await AppDataSource.getRepository(User)
        .createQueryBuilder()
        .delete()
        .where('username LIKE :prefix', { prefix: `${TEST_PREFIX}%` })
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

  it('allows an anonymous request to browse doctors (public portal)', async () => {
    const res = await request(app).get(DOCTORS_API);
    expect(res.status).toBe(200);
  });

  it('allows a receptionist to read doctors (needed to create time slots)', async () => {
    const list = await request(app).get(DOCTORS_API).set('Authorization', `Bearer ${receptionistToken}`);
    expect(list.status).toBe(200);
    const one = await request(app).get(`${DOCTORS_API}/3`).set('Authorization', `Bearer ${receptionistToken}`);
    expect(one.status).toBe(200);
  });

  it('forbids a receptionist from creating, updating, or deactivating a doctor', async () => {
    const create = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ username: `${TEST_PREFIX}recep`, password: 'Passw0rd!', fullName: 'X', branchId: 1, departmentId: 1 });
    expect(create.status).toBe(403);
    // Nonexistent id on purpose: if authorization were broken this fails as
    // 404 instead of silently editing a real doctor in the shared dev DB.
    const update = await request(app)
      .put(`${DOCTORS_API}/999999`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ tel: '000' });
    expect(update.status).toBe(403);
    const status = await request(app)
      .put(`${DOCTORS_API}/999999/status`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ isActive: false });
    expect(status.status).toBe(403);
  });

  it('allows a signed-in doctor to browse doctors too', async () => {
    const res = await request(app).get(DOCTORS_API).set('Authorization', `Bearer ${doctorToken}`);
    expect(res.status).toBe(200);
  });

  it('allows a signed-in patient to browse doctors too', async () => {
    const res = await request(app).get(DOCTORS_API).set('Authorization', `Bearer ${patientToken}`);
    expect(res.status).toBe(200);
  });

  // ---------- GET ----------

  it('lists only doctor-role users, excluding admin/receptionist/patient', async () => {
    const res = await request(app).get(DOCTORS_API).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const usernames = res.body.data.map((d: { username: string }) => d.username);
    expect(usernames).toContain('dr.visal');
    expect(usernames).toContain('dr.dara');
    expect(usernames).not.toContain(TEST_ADMIN_USERNAME);
    expect(usernames).not.toContain('bopha');
    expect(usernames).not.toContain('mony');
  });

  it('gets an existing doctor by id (dr.visal)', async () => {
    const res = await request(app).get(`${DOCTORS_API}/3`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe('dr.visal');
    expect(res.body.data.branch).toBeTruthy();
    expect(res.body.data.department).toBeTruthy();
    expect(res.body.data.password).toBeUndefined();
  });

  it('returns 404 for a nonexistent doctor id', async () => {
    const res = await request(app).get(`${DOCTORS_API}/999999`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it('returns 404 when fetching an existing non-doctor user through /doctors/:id', async () => {
    // id 5 is mony, a patient
    const res = await request(app).get(`${DOCTORS_API}/5`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  // ---------- CREATE ----------

  it('creates a doctor with a hashed, never-returned password, correct role/branch/department', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}new`,
        password: 'Passw0rd!',
        fullName: 'Temp Doctor',
        branchId: branchAId,
        departmentId: generalMedicineDeptId,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.branch.id).toBe(branchAId);
    expect(res.body.data.department.id).toBe(generalMedicineDeptId);
    expect(res.body.data.password).toBeUndefined();
    createdDoctorId = res.body.data.id;

    // Confirm it is fetchable through the doctor-scoped getter (proves role=doctor).
    const getRes = await request(app)
      .get(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(getRes.status).toBe(200);

    // Confirm the stored password is a real bcrypt hash, not plaintext.
    const raw = await AppDataSource.getRepository(User).findOne({ where: { id: createdDoctorId } });
    expect(raw?.password).not.toBe('Passw0rd!');
    expect(raw?.password.length).toBe(60);
    expect(raw?.roleId).toBe(3); // doctor role id from seed data
  });

  it('rejects creation against a nonexistent branch (404)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}badbranch`,
        password: 'Passw0rd!',
        fullName: 'Bad Branch',
        branchId: 999999,
        departmentId: generalMedicineDeptId,
      });
    expect(res.status).toBe(404);
  });

  it('rejects creation against a nonexistent department (404)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}baddept`,
        password: 'Passw0rd!',
        fullName: 'Bad Dept',
        branchId: branchAId,
        departmentId: 999999,
      });
    expect(res.status).toBe(404);
  });

  it('rejects a duplicate username (409)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: 'dr.visal',
        password: 'Passw0rd!',
        fullName: 'Duplicate',
        branchId: branchAId,
        departmentId: generalMedicineDeptId,
      });
    expect(res.status).toBe(409);
  });

  it('rejects creation missing branchId (400)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}nobranch`,
        password: 'Passw0rd!',
        fullName: 'No Branch',
        departmentId: generalMedicineDeptId,
      });
    expect(res.status).toBe(400);
  });

  it('rejects creation missing departmentId (400)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}nodept`,
        password: 'Passw0rd!',
        fullName: 'No Dept',
        branchId: branchAId,
      });
    expect(res.status).toBe(400);
  });

  it('rejects an attempt to choose the admin role (400, unknown field)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}wantsadmin`,
        password: 'Passw0rd!',
        fullName: 'Wants Admin',
        branchId: branchAId,
        departmentId: generalMedicineDeptId,
        roleId: 1,
      });
    expect(res.status).toBe(400);
  });

  it('rejects an attempt to choose the patient role (400, unknown field)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}wantspatient`,
        password: 'Passw0rd!',
        fullName: 'Wants Patient',
        branchId: branchAId,
        departmentId: generalMedicineDeptId,
        roleId: 4,
      });
    expect(res.status).toBe(400);
  });

  it('rejects unknown fields in the request body (400)', async () => {
    const res = await request(app)
      .post(DOCTORS_API)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        username: `${TEST_PREFIX}unknownfield`,
        password: 'Passw0rd!',
        fullName: 'Unknown Field',
        branchId: branchAId,
        departmentId: generalMedicineDeptId,
        someRandomField: 'nope',
      });
    expect(res.status).toBe(400);
  });

  // ---------- UPDATE ----------

  it('updates a doctor (general profile fields)', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tel: '099111222' });
    expect(res.status).toBe(200);
    expect(res.body.data.tel).toBe('099111222');
  });

  it('updates specialization', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ specialization: 'Neurology' });
    expect(res.status).toBe(200);
    expect(res.body.data.specialization).toBe('Neurology');
  });

  it('updates branch', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: branchBId });
    expect(res.status).toBe(200);
    expect(res.body.data.branch.id).toBe(branchBId);
  });

  it('updates department', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ departmentId: dermatologyDeptId });
    expect(res.status).toBe(200);
    expect(res.body.data.department.id).toBe(dermatologyDeptId);
  });

  it('rejects updating to a nonexistent branch (404)', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: 999999 });
    expect(res.status).toBe(404);
  });

  it('rejects updating to a nonexistent department (404)', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ departmentId: 999999 });
    expect(res.status).toBe(404);
  });

  it('rejects trying to convert the doctor into another role (400, unknown field)', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roleId: 4 });
    expect(res.status).toBe(400);
  });

  it('rejects removing the required branch (400)', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ branchId: null });
    expect(res.status).toBe(400);
  });

  it('rejects removing the required department (400)', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ departmentId: null });
    expect(res.status).toBe(400);
  });

  // ---------- STATUS ----------

  it('deactivates a doctor', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data.isActive).toBe(false);
  });

  it('reactivates a doctor', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/${createdDoctorId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });
    expect(res.status).toBe(200);
    expect(res.body.data.isActive).toBe(true);
  });

  it('returns 404 when changing status of a nonexistent doctor', async () => {
    const res = await request(app)
      .put(`${DOCTORS_API}/999999/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(res.status).toBe(404);
  });

  it('returns 404 when changing status of an existing non-doctor user', async () => {
    // id 5 is mony, a patient
    const res = await request(app)
      .put(`${DOCTORS_API}/5/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(res.status).toBe(404);
  });
});
