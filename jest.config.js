/** @type {import('ts-jest').JestConfigWithTsJest} */

module.exports = {
    // collectCoverage: true,
    collectCoverageFrom: [
        'src/packages/{core,react}/**/*.{ts,tsx}'
    ],
    coveragePathIgnorePatterns: [
        'constants.ts',
        'index.ts',
        'types.ts'
    ],
    moduleNameMapper: {
        '^@core$': '<rootDir>/src/packages/core/index.ts',
        '^@core/(.*)$': '<rootDir>/src/packages/core/$1',
        '^@/(.*)$': '<rootDir>/src/packages/react/$1',
        '^\\$$': '<rootDir>/src/packages/react/store'
    },
    modulePathIgnorePatterns: [
        '<rootDir>/dist/',
        '<rootDir>/src/packages/nuxt/'
    ],
    preset: 'ts-jest',
    testEnvironment: 'node',
    transform: {
        '^.+\\.tsx?$': [
            'ts-jest',
            { tsconfig: './tsconfig.test.json' },
        ],
    },
    verbose: true,
};