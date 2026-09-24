import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddActiveSlotUniqueConstraint1790094069170 implements MigrationInterface {
  name = 'AddActiveSlotUniqueConstraint1790094069170';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `bookings` ADD INDEX `idx_bookings_slotId` (`slotId`);');
    await queryRunner.query('ALTER TABLE `bookings` DROP INDEX `slotId`;');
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
