import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({
  dir: './',
})

const config: Config = {
  // Test environment
  testEnvironment: 'jsdom',

  // Run @testing-library/jest-dom matchers in every test
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],

  // Coverage
  collectCoverage: true,
  coverageProvider: 'v8',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/.next/**',
  ],

  // Path aliases (mirrors tsconfig @/ alias)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },

  // Clean mocks between tests
  clearMocks: true,

  // Ignore
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.next/'],
}

export default createJestConfig(config)