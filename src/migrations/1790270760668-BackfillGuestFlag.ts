import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The AddUserIsGuestFlag migration added `isGuest` with DEFAULT 0, which
 * left every guest-booking patient created *before* that deploy stuck as
 * isGuest=false — permanently unclaimable via POST /auth/register (they
 * read as "already registered", but they have no way to sign in: their
 * password is a random value only findOrCreateGuestPatient knows). There's
 * no other column marking which existing rows were guest-created, so this
 * backfills by the one distinguishing trait: findOrCreateGuestPatient's
 * generated username, always exactly `guest<digits>` or
 * `guest<digits>-<4 digits>` (see booking.service.ts).
 */
export class BackfillGuestFlag1790270760668 implements MigrationInterface {
  name = 'BackfillGuestFlag1790270760668';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE \`users\` u
      JOIN \`roles\` r ON r.id = u.roleId
      SET u.isGuest = 1
      WHERE r.name = 'patient'
        AND u.isGuest = 0
        AND u.username REGEXP '^guest[0-9]+(-[0-9]+)?$';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE \`users\` u
      JOIN \`roles\` r ON r.id = u.roleId
      SET u.isGuest = 0
      WHERE r.name = 'patient'
        AND u.isGuest = 1
        AND u.username REGEXP '^guest[0-9]+(-[0-9]+)?$';
    `);
  }
}
