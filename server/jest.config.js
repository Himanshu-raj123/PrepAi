// Load environment variables for testing
require('dotenv').config();

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  verbose: true,
  clearMocks: true,
  restoreMocks: true,
};
