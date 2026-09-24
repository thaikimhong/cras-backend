import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { TimeSlot } from './time-slot.entity';
import { Payment } from './payment.entity';

export const BOOKING_STATUSES = ['pending_payment', 'confirmed', 'arrived', 'completed', 'no_show', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

@Entity({ name: 'bookings' })
@Index('idx_bookings_patient', ['patientId'])
@Index('idx_bookings_status', ['status'])
@Index('idx_bookings_created_at', ['createdAt'])
export class Booking {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'int' })
  patientId!: number;

  @ManyToOne(() => User, (user) => user.patientBookings, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'patientId' })
  patient!: User;

  @Column({ type: 'int' })
  slotId!: number;

  @OneToOne(() => TimeSlot, (timeSlot) => timeSlot.booking, { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
  @JoinColumn({ name: 'slotId' })
  slot!: TimeSlot;

  @Column({ type: 'int', nullable: true, insert: false, update: false, select: false })
  activeSlotId!: number | null;

  @Column({
    type: 'varchar',
    length: 30,
    default: 'pending_payment',
    comment: 'pending_payment, confirmed, arrived, completed, no_show, cancelled',
  })
  status!: BookingStatus;

  @Column({ type: 'text', nullable: true })
  complaintNotes!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamp', nullable: true })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp', nullable: true })
  updatedAt!: Date;

  @OneToOne(() => Payment, (payment) => payment.booking)
  payment!: Payment | null;
}
