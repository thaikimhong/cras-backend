import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from './role.entity';
import { Branch } from './branch.entity';
import { Department } from './department.entity';
import { TimeSlot } from './time-slot.entity';
import { Booking } from './booking.entity';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  username!: string;

  @Column({ type: 'varchar', length: 255 })
  password!: string;

  @Column({ type: 'varchar', length: 100 })
  fullName!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  tel!: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  gender!: string | null;

  @Column({ type: 'date', nullable: true })
  dateOfBirth!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true, comment: 'Primarily populated for doctors' })
  specialization!: string | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, comment: 'True for an unclaimed guest-booking record; cleared once POST /auth/register attaches real credentials' })
  isGuest!: boolean;

  @Column({ type: 'int' })
  roleId!: number;

  @ManyToOne(() => Role, (role) => role.users, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'roleId' })
  role!: Role;

  @Column({ type: 'int', nullable: true })
  branchId!: number | null;

  @ManyToOne(() => Branch, (branch) => branch.users, { onDelete: 'RESTRICT', onUpdate: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'branchId' })
  branch!: Branch | null;

  @Column({ type: 'int', nullable: true })
  departmentId!: number | null;

  @ManyToOne(() => Department, (department) => department.users, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'departmentId' })
  department!: Department | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamp', nullable: true })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp', nullable: true })
  updatedAt!: Date;

  @OneToMany(() => TimeSlot, (timeSlot) => timeSlot.doctor)
  doctorTimeSlots!: TimeSlot[];

  @OneToMany(() => TimeSlot, (timeSlot) => timeSlot.createdBy)
  createdTimeSlots!: TimeSlot[];

  @OneToMany(() => Booking, (booking) => booking.patient)
  patientBookings!: Booking[];
}
