import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Marks a `users` row created by the anonymous guest-booking flow
 * (findOrCreateGuestPatient) as claimable: `POST /auth/register` looks up
 * this flag to decide whether a phone number belongs to an unclaimed guest
 * record (attach real credentials to it) or an already-registered account
 * (reject).
 */
export class AddUserIsGuestFlag1790264373043 implements MigrationInterface {
  name = 'AddUserIsGuestFlag1790264373043';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `users` ADD COLUMN `isGuest` TINYINT(1) NOT NULL DEFAULT 0 AFTER `isActive`;',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `users` DROP COLUMN `isGuest`;');
  }
}
