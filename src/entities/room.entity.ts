import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Branch } from './branch.entity';
import { TimeSlot } from './time-slot.entity';

@Entity({ name: 'rooms' })
@Index('uq_rooms_branch_room', ['branchId', 'roomNumber'], { unique: true })
export class Room {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  branchId!: number;

  @ManyToOne(() => Branch, (branch) => branch.rooms, { onDelete: 'RESTRICT', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'branchId' })
  branch!: Branch;

  @Column({ type: 'varchar', length: 20 })
  roomNumber!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  floor!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @OneToMany(() => TimeSlot, (timeSlot) => timeSlot.room)
  timeSlots!: TimeSlot[];
}
