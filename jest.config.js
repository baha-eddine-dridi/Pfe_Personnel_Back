/** @type {import('jest').Config} */
/* global module */
module.exports = {
  collectCoverageFrom: ["src/**/*.ts"],
  coverageDirectory: "./coverage",
  moduleFileExtensions: ["js", "json", "ts"],
  moduleNameMapper: {
    "^database/(.*)$": "<rootDir>/database/$1",
    "^src/(.*)$": "<rootDir>/src/$1",
  },
  rootDir: ".",
  testEnvironment: "node",
  testRegex: ".*\\.spec\\.ts$",
  transform: {
    "^.+\\.ts$": "ts-jest",
  },
}
