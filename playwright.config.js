// UI tests (CIM-008) for the CIM Lightning pages.
// They run against a real org: SF_TARGET_ORG (default: cim-dev),
// with the metadata deployed and the sample data imported.
const { defineConfig, devices } = require("@playwright/test");
const { instanceUrl } = require("./e2e/support/sf");

const AUTH_FILE = "e2e/.auth/state.json";

module.exports = defineConfig({
  testDir: "e2e",
  // Lightning pages load slowly; the cases share org data, so run in order.
  timeout: 120_000,
  expect: { timeout: 30_000 },
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: instanceUrl(),
    viewport: { width: 1440, height: 900 },
    actionTimeout: 30_000,
    navigationTimeout: 60_000,
    screenshot: "only-on-failure",
    trace: "retain-on-failure"
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.js/ },
    {
      name: "ui",
      testMatch: /.*\.spec\.js/,
      dependencies: ["setup"],
      use: { storageState: AUTH_FILE }
    }
  ]
});

module.exports.AUTH_FILE = AUTH_FILE;
