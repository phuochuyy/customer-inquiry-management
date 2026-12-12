const { jestConfig } = require("@salesforce/sfdx-lwc-jest/config");

module.exports = {
  ...jestConfig,
  moduleNameMapper: {
    ...jestConfig.moduleNameMapper,
    // Modules that sfdx-lwc-jest does not stub
    "^lightning/actions$": "<rootDir>/jest-mocks/lightning/actions"
  },
  // e2e/ holds Playwright UI tests (npm run test:e2e), not Jest tests.
  testPathIgnorePatterns: [
    ...(jestConfig.testPathIgnorePatterns ?? ["/node_modules/"]),
    "<rootDir>/e2e/"
  ],
  modulePathIgnorePatterns: ["<rootDir>/.localdevserver"]
};
