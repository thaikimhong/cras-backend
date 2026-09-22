/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.jest.json' }],
  },
  // Tests run against the shared dev MySQL database (no isolated test DB in
  // this project), so files are run one at a time to avoid cross-file
  // contention on the same rows.
  maxWorkers: 1,
  testTimeout: 15000,
};
