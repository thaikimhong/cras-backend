import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Booking } from './booking.entity';

export const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'qr'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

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
