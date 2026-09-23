import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The original `bookings.slotId` UNIQUE constraint means "at most one
 * booking row can ever exist for a slot" — but cancelled/no-show bookings
 * are kept as permanent historical records (never deleted), so that
 * constraint permanently blocks any future booking against a slot that was
 * ever booked-then-cancelled, even once the slot is legitimately available
 * again. Discovered via a real Phase 7 test: cancel a booking, confirm the
 * slot returns to 'available', then have a different patient book it —
 * MySQL rejected the insert with ER_DUP_ENTRY on `bookings.slotId`.
 *
 * Fix: replace the plain UNIQUE(slotId) with a UNIQUE index on a generated
 * column that is `slotId` only while the booking is in an active status
 * (pending_payment/confirmed/arrived), and NULL otherwise. MySQL treats
 * multiple NULLs in a unique index as distinct, so any number of historical
 * cancelled/no_show/completed bookings can reference the same slot, while
 * two simultaneously-active bookings on the same slot still collide — this
 * preserves the "final database-level safety net" role the constraint was
 * always meant to play, without blocking legitimate rebooking.
 *
 * Two real MySQL 8.0 restrictions had to be worked around, verified by hand
 * against the live database before being encoded here:
 * 1. Adding a STORED generated column forces ALGORITHM=COPY, which cannot
 *    rebuild a table that currently has its OWN outgoing foreign keys —
 *    they must be dropped first and re-added after.
 *    (Confirmed: the same ALTER succeeds immediately once
 *    fk_bookings_slot/fk_bookings_patient are dropped, and fails with
 *    ambiguous ER_CANNOT_ADD_FOREIGN otherwise.)
 * 2. A foreign key cannot use ON UPDATE CASCADE (or SET NULL/SET DEFAULT)
 *    on a column that a stored generated column's expression depends on —
 *    `fk_bookings_slot` (on `slotId`, which activeSlotId derives from) must
 *    use ON UPDATE RESTRICT instead of its original CASCADE. This has no
 *    practical effect: `time_slots.id` is an auto-increment primary key
 *    that application code never updates.
 */
export class AddActiveSlotUniqueConstraint1790094069170 implements MigrationInterface {
  name = 'AddActiveSlotUniqueConstraint1790094069170';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // The existing UNIQUE index `slotId` also backs `fk_bookings_slot` — MySQL
    // refuses to drop it without a replacement index for the FK to use.
    await queryRunner.query('ALTER TABLE `bookings` ADD INDEX `idx_bookings_slotId` (`slotId`);');
    await queryRunner.query('ALTER TABLE `bookings` DROP INDEX `slotId`;');

    // Drop bookings' own outgoing FKs — required before ALGORITHM=COPY can
    // add a STORED generated column (see class doc, restriction 1).
    await queryRunner.query('ALTER TABLE `bookings` DROP FOREIGN KEY `fk_bookings_slot`;');
    await queryRunner.query('ALTER TABLE `bookings` DROP FOREIGN KEY `fk_bookings_patient`;');

    await queryRunner.query(`
      ALTER TABLE \`bookings\`
      ADD COLUMN \`activeSlotId\` INT GENERATED ALWAYS AS (
        CASE WHEN \`status\` IN ('pending_payment', 'confirmed', 'arrived') THEN \`slotId\` ELSE NULL END
      ) STORED,
      ALGORITHM=COPY;
    `);

    await queryRunner.query('ALTER TABLE `bookings` ADD UNIQUE INDEX `uq_bookings_active_slot` (`activeSlotId`);');

    // Re-add the FKs. fk_bookings_slot uses ON UPDATE RESTRICT, not the
    // original CASCADE (see class doc, restriction 2).
    await queryRunner.query(`
      ALTER TABLE \`bookings\`
      ADD CONSTRAINT \`fk_bookings_slot\` FOREIGN KEY (\`slotId\`) REFERENCES \`time_slots\` (\`id\`)
      ON DELETE RESTRICT ON UPDATE RESTRICT;
    `);
    await queryRunner.query(`
      ALTER TABLE \`bookings\`
      ADD CONSTRAINT \`fk_bookings_patient\` FOREIGN KEY (\`patientId\`) REFERENCES \`users\` (\`id\`)
      ON DELETE RESTRICT ON UPDATE CASCADE;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `bookings` DROP FOREIGN KEY `fk_bookings_slot`;');
    await queryRunner.query('ALTER TABLE `bookings` DROP FOREIGN KEY `fk_bookings_patient`;');

    await queryRunner.query('ALTER TABLE `bookings` DROP INDEX `uq_bookings_active_slot`;');
    await queryRunner.query('ALTER TABLE `bookings` DROP COLUMN `activeSlotId`, ALGORITHM=COPY;');

    await queryRunner.query('ALTER TABLE `bookings` ADD UNIQUE INDEX `slotId` (`slotId`);');
    await queryRunner.query('ALTER TABLE `bookings` DROP INDEX `idx_bookings_slotId`;');

    await queryRunner.query(`
      ALTER TABLE \`bookings\`
      ADD CONSTRAINT \`fk_bookings_slot\` FOREIGN KEY (\`slotId\`) REFERENCES \`time_slots\` (\`id\`)
      ON DELETE RESTRICT ON UPDATE CASCADE;
    `);
    await queryRunner.query(`
      ALTER TABLE \`bookings\`
      ADD CONSTRAINT \`fk_bookings_patient\` FOREIGN KEY (\`patientId\`) REFERENCES \`users\` (\`id\`)
      ON DELETE RESTRICT ON UPDATE CASCADE;
    `);
  }
}
