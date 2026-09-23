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

export type BookingStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'arrived'
  | 'completed'
  | 'no_show'
  | 'cancelled';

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

  // onUpdate is RESTRICT, not CASCADE: MySQL disallows ON UPDATE CASCADE on a
  // column that a STORED generated column depends on (slotId feeds
  // activeSlotId below). Has no practical effect — time_slots.id is an
  // auto-increment PK the application never updates.
  @OneToOne(() => TimeSlot, (timeSlot) => timeSlot.booking, { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
  @JoinColumn({ name: 'slotId' })
  slot!: TimeSlot;

  /**
   * DB-generated (STORED, `GENERATED ALWAYS AS`): equals slotId while the
   * booking is active (pending_payment/confirmed/arrived), NULL otherwise.
   * A UNIQUE index on this column — not on slotId directly — is what
   * actually enforces "at most one ACTIVE booking per slot": MySQL treats
   * multiple NULLs as distinct, so historical cancelled/no_show/completed
   * bookings never collide with each other or with a new active booking.
   * Never read or written directly by application code.
   */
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
