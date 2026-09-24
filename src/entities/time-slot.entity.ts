import { Column, Entity, Index, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';
import { Room } from './room.entity';
import { Booking } from './booking.entity';

export const TIME_SLOT_STATUSES = ['available', 'booked', 'completed', 'blocked', 'cancelled'] as const;
export type TimeSlotStatus = (typeof TIME_SLOT_STATUSES)[number];

@Entity({ name: 'time_slots' })
@Index('idx_slots_date', ['appointmentDate'])
@Index('idx_slots_doctor_date', ['doctorId', 'appointmentDate'])
@Index('idx_slots_room_date', ['roomId', 'appointmentDate'])
@Index('idx_slots_status', ['status'])
export class TimeSlot {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  doctorId!: number;

  @ManyToOne(() => User, (user) => user.doctorTimeSlots, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'doctorId' })
  doctor!: User;

  @Column({ type: 'int' })
  createdBy!: number;

  @ManyToOne(() => User, (user) => user.createdTimeSlots, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'createdBy' })
  createdByUser!: User;

  @Column({ type: 'int' })
  roomId!: number;

  @ManyToOne(() => Room, (room) => room.timeSlots, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'roomId' })
  room!: Room;

  @Column({ type: 'date' })
  appointmentDate!: string;

  @Column({ type: 'time' })
  startTime!: string;

  @Column({ type: 'time' })
  endTime!: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'available',
    comment: 'available, booked, completed, blocked, cancelled',
  })
  status!: TimeSlotStatus;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @OneToOne(() => Booking, (booking) => booking.slot)
  booking!: Booking | null;
}
