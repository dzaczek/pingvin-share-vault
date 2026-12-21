module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  // the integration suite needs a running server, it has its own config
  testPathIgnorePatterns: [
    '/node_modules/',
    '\\.integration\\.spec\\.ts$',
    // needs a migrated sqlite file, see jest.db.config.js
    '\\.db\\.spec\\.ts$',
  ],
  transform: {
    "^.+[.]js$": "@swc/jest",
    '^.+\\.ts$': 'ts-jest',
  },
  // NestJS 12 and nanoid v5 ship ESM only, so they have to go through the transform
  transformIgnorePatterns: ['node_modules/(?!(nanoid|@nestjs)/)'],
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1'
  }
};
