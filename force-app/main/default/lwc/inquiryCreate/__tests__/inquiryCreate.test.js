import { createElement } from "@lwc/engine-dom";
import InquiryCreate from "c/inquiryCreate";
import { publish } from "lightning/messageService";
import INQUIRY_CREATED from "@salesforce/messageChannel/InquiryCreated__c";

const ACCOUNT_ID = "001000000000001AAA";
const CONTACT_ID = "003000000000001AAA";

function createComponent() {
  const element = createElement("c-inquiry-create", { is: InquiryCreate });
  element.recordId = ACCOUNT_ID;
  document.body.appendChild(element);
  return element;
}

function flushPromises() {
  return Promise.resolve();
}

function getForm(element) {
  return element.shadowRoot.querySelector("lightning-record-edit-form");
}

function submitForm(element, fields) {
  const form = getForm(element);
  form.submit = jest.fn();
  form.dispatchEvent(new CustomEvent("submit", { detail: { fields } }));
  return form;
}

describe("c-inquiry-create", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("pre-fills the Account with the current record and disables it", () => {
    const element = createComponent();

    const accountField = Array.from(
      element.shadowRoot.querySelectorAll("lightning-input-field")
    ).find((f) => f.fieldName.fieldApiName === "Account__c");
    expect(accountField.value).toBe(ACCOUNT_ID);
    expect(accountField.disabled).toBe(true);
  });

  it("limits the Contact picker to contacts of the current Account", () => {
    const element = createComponent();

    const picker = element.shadowRoot.querySelector("lightning-record-picker");
    expect(picker.objectApiName).toBe("Contact");
    expect(picker.filter).toEqual({
      criteria: [{ fieldPath: "AccountId", operator: "eq", value: ACCOUNT_ID }]
    });
  });

  it("submits the Account and the selected Contact with the form fields", async () => {
    const element = createComponent();
    const picker = element.shadowRoot.querySelector("lightning-record-picker");
    picker.dispatchEvent(
      new CustomEvent("change", { detail: { recordId: CONTACT_ID } })
    );

    const form = submitForm(element, {
      Subject__c: "Portal login",
      Description__c: "Cannot log in."
    });
    await flushPromises();

    expect(form.submit).toHaveBeenCalledWith({
      Subject__c: "Portal login",
      Description__c: "Cannot log in.",
      Account__c: ACCOUNT_ID,
      Contact__c: CONTACT_ID
    });
    expect(
      element.shadowRoot.querySelector("lightning-spinner")
    ).not.toBeNull();
    expect(element.shadowRoot.querySelector(".save").disabled).toBe(true);
  });

  it("submits no Contact when the picker is cleared", () => {
    const element = createComponent();
    const picker = element.shadowRoot.querySelector("lightning-record-picker");
    picker.dispatchEvent(
      new CustomEvent("change", { detail: { recordId: CONTACT_ID } })
    );
    picker.dispatchEvent(new CustomEvent("change", { detail: {} }));

    const form = submitForm(element, { Subject__c: "S" });

    expect(form.submit.mock.calls[0][0].Contact__c).toBeNull();
  });

  it("shows a toast, refreshes the page and closes on success", async () => {
    const element = createComponent();
    const handlers = { toast: jest.fn(), refresh: jest.fn(), close: jest.fn() };
    element.addEventListener("lightning__showtoast", handlers.toast);
    element.addEventListener("lightning__refresh", handlers.refresh);
    element.addEventListener("close", handlers.close);
    submitForm(element, { Subject__c: "S" });

    getForm(element).dispatchEvent(
      new CustomEvent("success", {
        detail: {
          id: "a00000000000009AAA",
          fields: { Name: { value: "INQ-00099" } }
        }
      })
    );
    await flushPromises();

    const toast = handlers.toast.mock.calls[0][0];
    expect(toast.detail.message).toBe("Inquiry INQ-00099 was created.");
    expect(toast.detail.variant).toBe("success");
    expect(handlers.refresh).toHaveBeenCalledTimes(1);
    expect(handlers.close).toHaveBeenCalledTimes(1);
    expect(element.shadowRoot.querySelector("lightning-spinner")).toBeNull();
  });

  it("publishes InquiryCreated with the account and contact on success", async () => {
    const element = createComponent();
    const picker = element.shadowRoot.querySelector("lightning-record-picker");
    picker.dispatchEvent(
      new CustomEvent("change", { detail: { recordId: CONTACT_ID } })
    );

    getForm(element).dispatchEvent(
      new CustomEvent("success", { detail: { id: "a00000000000009AAA" } })
    );
    await flushPromises();

    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0][1]).toBe(INQUIRY_CREATED);
    expect(publish.mock.calls[0][2]).toEqual({
      inquiryId: "a00000000000009AAA",
      accountId: ACCOUNT_ID,
      contactId: CONTACT_ID
    });
  });

  it("uses a generic message when the new record has no Name", async () => {
    const element = createComponent();
    const toastHandler = jest.fn();
    element.addEventListener("lightning__showtoast", toastHandler);

    getForm(element).dispatchEvent(
      new CustomEvent("success", { detail: { id: "a00000000000009AAA" } })
    );
    await flushPromises();

    expect(toastHandler.mock.calls[0][0].detail.message).toBe(
      "The inquiry was created."
    );
  });

  it("stays open and re-enables Save when the server rejects the record", async () => {
    const element = createComponent();
    const closeHandler = jest.fn();
    element.addEventListener("close", closeHandler);
    submitForm(element, { Subject__c: "S" });
    await flushPromises();

    getForm(element).dispatchEvent(
      new CustomEvent("error", {
        detail: { message: "Please enter the inquiry description." }
      })
    );
    await flushPromises();

    expect(closeHandler).not.toHaveBeenCalled();
    expect(
      element.shadowRoot.querySelector("lightning-messages")
    ).not.toBeNull();
    expect(element.shadowRoot.querySelector(".save").disabled).toBe(false);
  });

  it("closes without saving on Cancel", () => {
    const element = createComponent();
    const closeHandler = jest.fn();
    element.addEventListener("close", closeHandler);

    element.shadowRoot.querySelector(".cancel").click();

    expect(closeHandler).toHaveBeenCalledTimes(1);
  });
});
