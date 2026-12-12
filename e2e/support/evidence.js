// Saves a screenshot as test evidence: docs/evidence/CIM-<ticket>/<caseId>.png
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..", "docs", "evidence");

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} caseId e.g. "TC-005-12"
 */
async function saveEvidence(page, caseId) {
  const ticket = `CIM-${caseId.split("-")[1]}`;
  // Let spinners and animations settle before the capture.
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ROOT, ticket, `${caseId}.png`) });
}

module.exports = { saveEvidence };
