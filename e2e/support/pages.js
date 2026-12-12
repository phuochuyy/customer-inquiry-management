// Locators for the CIM components on Lightning record pages.
// Playwright locators pierce the LWC shadow DOM, so tag names work.
const { expect } = require("@playwright/test");

async function openRecord(page, sobject, id) {
  await page.goto(`/lightning/r/${sobject}/${id}/view`);
}

function inquiryList(page) {
  const root = page.locator("c-inquiry-list");
  return {
    root,
    title: (count) => root.getByText(`Inquiries (${count})`, { exact: true }),
    links: root.getByRole("link", { name: /^INQ-\d+$/ }),
    statusFilter: root.getByRole("combobox", { name: "Status" }),
    emptyMessage: root.getByText("No inquiries found.")
  };
}

/** Clicks New Inquiry, directly or from the "Show more actions" menu. */
async function openNewInquiry(page) {
  const highlights = page.locator("records-highlights2");
  const button = highlights
    .getByRole("button", { name: "New Inquiry" })
    .first();
  const more = highlights.getByRole("button", { name: "Show more actions" });
  // Wait until the action bar has rendered before deciding where to click.
  await expect(button.or(more).first()).toBeVisible();
  if (!(await button.isVisible())) {
    await more.click();
    await page.getByRole("menuitem", { name: "New Inquiry" }).click();
  } else {
    await button.click();
  }
  const dialog = inquiryDialog(page);
  await expect(dialog.root).toBeVisible();
  return dialog;
}

function inquiryDialog(page) {
  const root = page.locator("c-inquiry-create");
  return {
    root,
    account: root.getByRole("combobox", { name: "Account" }),
    subject: root.getByRole("textbox", { name: "Subject" }),
    description: root.getByRole("textbox", { name: "Description" }),
    contact: root.getByRole("combobox", { name: "Contact" }),
    priority: root.getByRole("combobox", { name: "Priority" }),
    status: root.getByRole("combobox", { name: "Status" }),
    save: root.getByRole("button", { name: "Save" }),
    cancel: root.getByRole("button", { name: "Cancel" })
  };
}

/**
 * Types a term into the Contact picker the way a user does.
 * The picker's first search after the dialog opens can come back
 * empty, so the search is retyped until `expectedOption` appears.
 * Without `expectedOption` the term is typed once and the picker
 * gets time to answer. Returns the option locator.
 */
async function searchContact(dialog, term, expectedOption) {
  const options = dialog.root.getByRole("option");
  const type = async () => {
    await dialog.contact.click();
    await dialog.contact.clear();
    await dialog.contact.pressSequentially(term, { delay: 80 });
  };
  if (!expectedOption) {
    await type();
    await dialog.root.page().waitForTimeout(3000);
    return options;
  }
  const option = options.filter({ hasText: expectedOption });
  await expect(async () => {
    await type();
    await expect(option).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 45_000 });
  return option;
}

module.exports = {
  openRecord,
  inquiryList,
  openNewInquiry,
  inquiryDialog,
  searchContact
};
