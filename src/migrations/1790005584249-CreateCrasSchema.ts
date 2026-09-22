import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * This migration mirrors the finalized CRAS schema exactly as it exists in
 * the shared MySQL database (column widths, constraint/index names, and
 * column comments), so a fresh environment ends up bit-for-bit identical to
 * the reference database.
 */
export class CreateCrasSchema1790005584249 implements MigrationInterface {
  name = 'CreateCrasSchema1790005584249';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`roles\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'admin, receptionist, doctor, patient',
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`name\` (\`name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`branch\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`logo\` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`phone\` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`address\` TEXT COLLATE utf8mb4_unicode_ci,
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        \`createdAt\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`departments\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`rooms\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`branchId\` INT NOT NULL,
        \`roomNumber\` VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`floor\` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_rooms_branch_room\` (\`branchId\`, \`roomNumber\`),
        CONSTRAINT \`fk_rooms_branch\` FOREIGN KEY (\`branchId\`) REFERENCES \`branch\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`users\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`username\` VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`password\` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`fullName\` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`email\` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`tel\` VARCHAR(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`gender\` VARCHAR(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`dateOfBirth\` DATE DEFAULT NULL,
        \`specialization\` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Primarily populated for doctors',
        \`isActive\` TINYINT(1) NOT NULL DEFAULT 1,
        \`roleId\` INT NOT NULL,
        \`branchId\` INT DEFAULT NULL,
        \`departmentId\` INT DEFAULT NULL,
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        \`createdAt\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        \`updatedAt\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`username\` (\`username\`),
        KEY \`fk_users_roles\` (\`roleId\`),
        KEY \`fk_users_branch\` (\`branchId\`),
        KEY \`fk_users_departments\` (\`departmentId\`),
        CONSTRAINT \`fk_users_branch\` FOREIGN KEY (\`branchId\`) REFERENCES \`branch\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_users_departments\` FOREIGN KEY (\`departmentId\`) REFERENCES \`departments\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_users_roles\` FOREIGN KEY (\`roleId\`) REFERENCES \`roles\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`time_slots\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`doctorId\` INT NOT NULL,
        \`createdBy\` INT NOT NULL,
        \`roomId\` INT NOT NULL,
        \`appointmentDate\` DATE NOT NULL,
        \`startTime\` TIME NOT NULL,
        \`endTime\` TIME NOT NULL,
        \`status\` VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'available' COMMENT 'available, booked, completed, blocked, cancelled',
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        PRIMARY KEY (\`id\`),
        KEY \`fk_slots_staff\` (\`createdBy\`),
        KEY \`idx_slots_date\` (\`appointmentDate\`),
        KEY \`idx_slots_doctor_date\` (\`doctorId\`, \`appointmentDate\`),
        KEY \`idx_slots_room_date\` (\`roomId\`, \`appointmentDate\`),
        KEY \`idx_slots_status\` (\`status\`),
        CONSTRAINT \`fk_slots_doctor\` FOREIGN KEY (\`doctorId\`) REFERENCES \`users\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_slots_room\` FOREIGN KEY (\`roomId\`) REFERENCES \`rooms\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_slots_staff\` FOREIGN KEY (\`createdBy\`) REFERENCES \`users\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`bookings\` (
        \`id\` VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`patientId\` INT NOT NULL,
        \`slotId\` INT NOT NULL,
        \`status\` VARCHAR(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending_payment' COMMENT 'pending_payment, confirmed, arrived, completed, no_show, cancelled',
        \`complaintNotes\` TEXT COLLATE utf8mb4_unicode_ci,
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        \`createdAt\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        \`updatedAt\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`slotId\` (\`slotId\`),
        KEY \`idx_bookings_patient\` (\`patientId\`),
        KEY \`idx_bookings_status\` (\`status\`),
        KEY \`idx_bookings_created_at\` (\`createdAt\`),
        CONSTRAINT \`fk_bookings_patient\` FOREIGN KEY (\`patientId\`) REFERENCES \`users\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_bookings_slot\` FOREIGN KEY (\`slotId\`) REFERENCES \`time_slots\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`payments\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`bookingId\` VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL,
        \`paymentMethod\` VARCHAR(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'cash, card, bank_transfer, qr',
        \`amount\` DECIMAL(10,2) NOT NULL,
        \`paymentStatus\` VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unpaid' COMMENT 'unpaid, paid, refunded',
        \`transactionRef\` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        \`description\` TEXT COLLATE utf8mb4_unicode_ci,
        \`createdAt\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`bookingId\` (\`bookingId\`),
        CONSTRAINT \`fk_payments_booking\` FOREIGN KEY (\`bookingId\`) REFERENCES \`bookings\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `payments`;');
    await queryRunner.query('DROP TABLE IF EXISTS `bookings`;');
    await queryRunner.query('DROP TABLE IF EXISTS `time_slots`;');
    await queryRunner.query('DROP TABLE IF EXISTS `users`;');
    await queryRunner.query('DROP TABLE IF EXISTS `rooms`;');
    await queryRunner.query('DROP TABLE IF EXISTS `departments`;');
    await queryRunner.query('DROP TABLE IF EXISTS `branch`;');
    await queryRunner.query('DROP TABLE IF EXISTS `roles`;');
  }
}
