const { jestConfig } = require("@salesforce/sfdx-lwc-jest/config");

module.exports = {
  ...jestConfig,
  moduleNameMapper: {
    ...jestConfig.moduleNameMapper,
    // Modules that sfdx-lwc-jest does not stub
    "^lightning/actions$": "<rootDir>/jest-mocks/lightning/actions"
  },
  modulePathIgnorePatterns: ["<rootDir>/.localdevserver"]
};
