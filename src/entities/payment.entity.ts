import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Booking } from './booking.entity';

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'qr';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

@Entity({ name: 'payments' })
export class Payment {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  bookingId!: string;

  @OneToOne(() => Booking, (booking) => booking.payment, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'bookingId' })
  booking!: Booking;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: 'cash, card, bank_transfer, qr' })
  paymentMethod!: PaymentMethod | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: string;

  @Column({ type: 'varchar', length: 20, default: 'unpaid', comment: 'unpaid, paid, refunded' })
  paymentStatus!: PaymentStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  transactionRef!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamp', nullable: true })
  createdAt!: Date;
}
