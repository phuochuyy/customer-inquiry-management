// CIM-006 UI tests: New Inquiry quick action on the Account page.
// Test case IDs match docs/test-specification/CIM-006.md.
const { test, expect } = require("@playwright/test");
const sf = require("./support/sf");
const { saveEvidence } = require("./support/evidence");
const {
  openRecord,
  inquiryList,
  openNewInquiry,
  searchContact
} = require("./support/pages");

const ACCOUNT_NAME = "Osaka Trading";
// Every inquiry created here starts with this, so cleanup can find it.
const SUBJECT_PREFIX = "E2E CIM-008";

test.describe.serial("CIM-006 New Inquiry", () => {
  let account;

  const inquiryCount = () =>
    sf.count(`SELECT Id FROM Inquiry__c WHERE Account__c = '${account.Id}'`);

  test.beforeAll(() => {
    account = sf.queryOne(
      `SELECT Id FROM Account WHERE Name = '${ACCOUNT_NAME}'`
    );
  });

  test.afterAll(() => {
    const created = sf.query(
      `SELECT Id FROM Inquiry__c WHERE Subject__c LIKE '${SUBJECT_PREFIX}%'`
    );
    created.forEach((r) => sf.deleteRecord("Inquiry__c", r.Id));
  });

  test.beforeEach(async ({ page }) => {
    await openRecord(page, "Account", account.Id);
    await expect(inquiryList(page).links.first()).toBeVisible();
  });

  test("TC-006-14 Account page has the New Inquiry action", async ({
    page
  }) => {
    const button = page
      .locator("records-highlights2")
      .getByRole("button", { name: "New Inquiry" })
      .first();
    await expect(button).toBeVisible();
    await button.highlight();
    await saveEvidence(page, "TC-006-14");
  });

  test("TC-006-15 Dialog opens with the account and defaults filled in", async ({
    page
  }) => {
    const dialog = await openNewInquiry(page);

    await expect(dialog.account).toHaveValue(ACCOUNT_NAME);
    await expect(dialog.account).toBeDisabled();
    await expect(dialog.priority).toHaveText(/Medium/);
    await expect(dialog.status).toHaveText(/New/);
    await saveEvidence(page, "TC-006-15");
  });

  test("TC-006-16 Contact search offers only the account's contacts", async ({
    page
  }) => {
    const dialog = await openNewInquiry(page);

    // Both contacts of Osaka Trading can be found.
    await searchContact(dialog, "Yamada", "Yuki Yamada");
    await searchContact(dialog, "Suzuki", "Ken Suzuki");
    await saveEvidence(page, "TC-006-16");

    // Tanaka works for Tokyo IT Solutions. The picker has just answered
    // the searches above, so an empty result here is a real "no match".
    const options = await searchContact(dialog, "Tanaka");
    await expect(options.filter({ hasText: "Tanaka" })).toHaveCount(0);
  });

  test("TC-006-17 Saving creates the inquiry and refreshes the list", async ({
    page
  }) => {
    const before = inquiryCount();
    const list = inquiryList(page);
    await expect(list.title(before)).toBeVisible();

    const dialog = await openNewInquiry(page);
    await dialog.subject.fill(`${SUBJECT_PREFIX} portal login`);
    await dialog.description.fill("Created by the CIM-008 UI test.");
    const suzuki = await searchContact(dialog, "Suzuki", "Ken Suzuki");
    await suzuki.click();
    await dialog.save.click();

    const toast = page.getByText(/^Inquiry INQ-\d+ was created\.$/);
    await expect(toast).toBeVisible();
    await expect(dialog.root).toBeHidden();
    // The list reloads through the RefreshEvent, without a page reload.
    await expect(list.title(before + 1)).toBeVisible();
    await saveEvidence(page, "TC-006-17");

    const created = sf.queryOne(
      `SELECT Contact__r.Name FROM Inquiry__c WHERE Subject__c = '${SUBJECT_PREFIX} portal login'`
    );
    expect(created.Contact__r.Name).toBe("Ken Suzuki");
  });

  test("TC-006-18 Whitespace-only description is blocked", async ({ page }) => {
    const before = inquiryCount();
    const dialog = await openNewInquiry(page);
    await dialog.subject.fill(`${SUBJECT_PREFIX} blank description`);
    await dialog.description.fill("   ");
    await dialog.save.click();

    // The form's required check trims the value and stops the save in
    // the browser; the server rule (TC-006-12) is never reached.
    await expect(
      dialog.root.getByText("Complete this field.").first()
    ).toBeVisible();
    await expect(dialog.root).toBeVisible();
    await saveEvidence(page, "TC-006-18");
    expect(inquiryCount()).toBe(before);
  });

  test("TC-006-19 Cancel closes the dialog without saving", async ({
    page
  }) => {
    const before = inquiryCount();
    const dialog = await openNewInquiry(page);
    await dialog.subject.fill(`${SUBJECT_PREFIX} cancelled`);
    await dialog.cancel.click();

    await expect(dialog.root).toBeHidden();
    await expect(inquiryList(page).title(before)).toBeVisible();
    await saveEvidence(page, "TC-006-19");
    expect(inquiryCount()).toBe(before);
  });
});
