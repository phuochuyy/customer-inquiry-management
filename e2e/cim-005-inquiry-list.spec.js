// CIM-005 UI tests: Inquiry List on Account and Contact pages.
// Test case IDs match docs/test-specification/CIM-005.md.
const { test, expect } = require("@playwright/test");
const sf = require("./support/sf");
const { saveEvidence } = require("./support/evidence");
const { openRecord, inquiryList } = require("./support/pages");

const ACCOUNT_NAME = "Osaka Trading";

test.describe.serial("CIM-005 Inquiry List", () => {
  let account;
  let contact;

  test.beforeAll(() => {
    account = sf.queryOne(
      `SELECT Id FROM Account WHERE Name = '${ACCOUNT_NAME}'`
    );
    contact = sf.queryOne(
      "SELECT Id FROM Contact WHERE FirstName = 'Ken' AND LastName = 'Suzuki'"
    );
  });

  function inquiryNames(where) {
    return sf
      .query(`SELECT Name FROM Inquiry__c WHERE ${where} ORDER BY Name`)
      .map((r) => r.Name);
  }

  test("TC-005-12 Account page lists the account's inquiries", async ({
    page
  }) => {
    const expected = inquiryNames(`Account__c = '${account.Id}'`);
    await openRecord(page, "Account", account.Id);

    const list = inquiryList(page);
    await expect(list.title(expected.length)).toBeVisible();
    await expect(list.links).toHaveText(expected);
    await saveEvidence(page, "TC-005-12");
  });

  test("TC-005-13 Contact page lists the contact's inquiries", async ({
    page
  }) => {
    const expected = inquiryNames(`Contact__c = '${contact.Id}'`);
    await openRecord(page, "Contact", contact.Id);

    const list = inquiryList(page);
    await expect(list.title(expected.length)).toBeVisible();
    await expect(list.links).toHaveText(expected);
    await saveEvidence(page, "TC-005-13");
  });

  test("TC-005-14 Status filter shows only matching inquiries", async ({
    page
  }) => {
    const expected = inquiryNames(
      `Account__c = '${account.Id}' AND Status__c = 'Processing'`
    );
    await openRecord(page, "Account", account.Id);

    const list = inquiryList(page);
    await expect(list.links.first()).toBeVisible();
    await list.statusFilter.click();
    await list.root.getByRole("option", { name: "Processing" }).click();

    await expect(list.title(expected.length)).toBeVisible();
    await expect(list.links).toHaveText(expected);
    await saveEvidence(page, "TC-005-14");
  });

  test("TC-005-15 Inquiry Number opens the inquiry record", async ({
    page
  }) => {
    const [first] = inquiryNames(`Account__c = '${account.Id}'`);
    await openRecord(page, "Account", account.Id);

    await inquiryList(page).root.getByRole("link", { name: first }).click();

    await page.waitForURL(/\/lightning\/r\/Inquiry__c\/a\w+\/view/);
    await expect(
      page.locator("records-highlights2").getByText(first, { exact: true })
    ).toBeVisible();
    await saveEvidence(page, "TC-005-15");
  });

  test("TC-005-16 Account without inquiries shows the empty message", async ({
    page
  }) => {
    const emptyAccountId = sf.createRecord("Account", {
      Name: `E2E CIM-008 Empty ${Date.now()}`
    });
    try {
      await openRecord(page, "Account", emptyAccountId);

      const list = inquiryList(page);
      await expect(list.emptyMessage).toBeVisible();
      await expect(list.title(0)).toBeVisible();
      await saveEvidence(page, "TC-005-16");
    } finally {
      sf.deleteRecord("Account", emptyAccountId);
    }
  });
});
