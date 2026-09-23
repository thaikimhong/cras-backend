import 'reflect-metadata';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../config/data-source';
import { Role } from '../entities/role.entity';
import { Branch } from '../entities/branch.entity';
import { Department } from '../entities/department.entity';
import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';
import { TimeSlot } from '../entities/time-slot.entity';
import { Booking } from '../entities/booking.entity';
import { Payment } from '../entities/payment.entity';

/**
 * Development-only seed credential. Every seeded user shares this password
 * hash; never reuse it beyond local development.
 */
const SEED_PASSWORD = '12345678';

async function run(): Promise<void> {
  await AppDataSource.initialize();

  const roleRepo = AppDataSource.getRepository(Role);
  const alreadySeeded = (await roleRepo.count()) > 0;
  if (alreadySeeded) {
    console.log('Seed data already present — skipping.');
    await AppDataSource.destroy();
    return;
  }

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  await AppDataSource.transaction(async (manager) => {
    const roles = await manager.getRepository(Role).save([
      { name: 'admin', description: 'System-wide administrator' },
      { name: 'receptionist', description: 'Clinic front-desk staff' },
      { name: 'doctor', description: 'Clinic doctor' },
      { name: 'patient', description: 'Clinic patient' },
    ]);
    const roleByName = Object.fromEntries(roles.map((role) => [role.name, role]));

    const branch = await manager.getRepository(Branch).save({
      name: 'Kimhong Clinic',
    });

    const departments = await manager.getRepository(Department).save([
      { name: 'General Medicine' },
      { name: 'Dermatology' },
      { name: 'Pediatrics' },
    ]);
    const departmentByName = Object.fromEntries(departments.map((dept) => [dept.name, dept]));

    const rooms = await manager.getRepository(Room).save([
      { branchId: branch.id, roomNumber: '101', floor: '1' },
      { branchId: branch.id, roomNumber: '102', floor: '1' },
      { branchId: branch.id, roomNumber: '201', floor: '2' },
    ]);

    await manager.getRepository(User).save({
      username: 'admin',
      password: passwordHash,
      fullName: 'Administrator',
      roleId: roleByName.admin.id,
      branchId: null,
      departmentId: null,
    });

    const receptionist = await manager.getRepository(User).save({
      username: 'bopha',
      password: passwordHash,
      fullName: 'Bopha',
      roleId: roleByName.receptionist.id,
      branchId: branch.id,
      departmentId: null,
    });

    const drVisal = await manager.getRepository(User).save({
      username: 'dr.visal',
      password: passwordHash,
      fullName: 'Dr. Visal',
      roleId: roleByName.doctor.id,
      branchId: branch.id,
      departmentId: departmentByName['General Medicine'].id,
      specialization: 'General Medicine',
    });

    const drDara = await manager.getRepository(User).save({
      username: 'dr.dara',
      password: passwordHash,
      fullName: 'Dr. Dara',
      roleId: roleByName.doctor.id,
      branchId: branch.id,
      departmentId: departmentByName.Dermatology.id,
      specialization: 'Dermatology',
    });

    const mony = await manager.getRepository(User).save({
      username: 'mony',
      password: passwordHash,
      fullName: 'Mony',
      roleId: roleByName.patient.id,
      branchId: null,
      departmentId: null,
    });

    await manager.getRepository(User).save({
      username: 'sophea',
      password: passwordHash,
      fullName: 'Sophea',
      roleId: roleByName.patient.id,
      branchId: null,
      departmentId: null,
    });

    const slots = await manager.getRepository(TimeSlot).save([
      {
        doctorId: drVisal.id,
        createdBy: receptionist.id,
        roomId: rooms[0].id,
        appointmentDate: '2026-09-21',
        startTime: '09:00:00',
        endTime: '09:20:00',
        status: 'booked',
      },
      {
        doctorId: drVisal.id,
        createdBy: receptionist.id,
        roomId: rooms[0].id,
        appointmentDate: '2026-09-21',
        startTime: '09:20:00',
        endTime: '09:40:00',
        status: 'blocked',
      },
      {
        doctorId: drDara.id,
        createdBy: receptionist.id,
        roomId: rooms[1].id,
        appointmentDate: '2026-09-21',
        startTime: '10:00:00',
        endTime: '10:20:00',
        status: 'available',
      },
    ]);

    const booking = await manager.getRepository(Booking).save({
      id: 'BK-000001',
      patientId: mony.id,
      slotId: slots[0].id,
      status: 'confirmed',
    });

    await manager.getRepository(Payment).save({
      bookingId: booking.id,
      paymentMethod: 'qr',
      amount: '15.00',
      paymentStatus: 'paid',
      transactionRef: 'TRX-000001',
    });
  });

  console.log('Seed data inserted successfully.');
  await AppDataSource.destroy();
}

run().catch(async (error) => {
  console.error('Seed failed:', error);
  await AppDataSource.destroy();
  process.exit(1);
});
