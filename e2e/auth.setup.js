// Logs in to the target org once through a frontdoor URL from the
// Salesforce CLI, and saves the browser session for the UI tests.
const fs = require("node:fs");
const path = require("node:path");
const { test: setup, expect } = require("@playwright/test");
const { AUTH_FILE } = require("../playwright.config");
const { frontdoorUrl, TARGET_ORG } = require("./support/sf");

setup(`log in to ${TARGET_ORG}`, async ({ page }) => {
  await page.goto(frontdoorUrl());
  await page.waitForURL(/\/lightning\//);
  await expect(page.locator(".slds-global-header").first()).toBeVisible();

  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});
