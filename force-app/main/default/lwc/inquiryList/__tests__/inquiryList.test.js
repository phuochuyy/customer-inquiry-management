import { createElement } from "@lwc/engine-dom";
import InquiryList from "c/inquiryList";
import { getRelatedListRecords } from "lightning/uiRelatedListApi";
import { getObjectInfo, getPicklistValues } from "lightning/uiObjectInfoApi";
import { registerRefreshHandler } from "lightning/refresh";
import { refreshApex } from "@salesforce/apex";
import { subscribe, unsubscribe } from "lightning/messageService";
import INQUIRY_CREATED from "@salesforce/messageChannel/InquiryCreated__c";

const mockRecords = require("./data/getRelatedListRecords.json");
const mockPicklistValues = require("./data/getPicklistValues.json");

jest.mock(
  "@salesforce/apex",
  () => ({ refreshApex: jest.fn(() => Promise.resolve()) }),
  { virtual: true }
);

const ACCOUNT_ID = "001000000000001AAA";

function createComponent() {
  const element = createElement("c-inquiry-list", { is: InquiryList });
  element.recordId = ACCOUNT_ID;
  document.body.appendChild(element);
  return element;
}

// Resolves pending promises so the template re-renders.
function flushPromises() {
  return Promise.resolve();
}

describe("c-inquiry-list", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("shows a spinner until data arrives", () => {
    const element = createComponent();

    const spinner = element.shadowRoot.querySelector("lightning-spinner");
    expect(spinner).not.toBeNull();
  });

  it("requests the Inquiries__r related list of the current record", async () => {
    createComponent();
    await flushPromises();

    expect(getRelatedListRecords.getLastConfig()).toEqual(
      expect.objectContaining({
        parentRecordId: ACCOUNT_ID,
        relatedListId: "Inquiries__r"
      })
    );
  });

  it("renders one row per inquiry with a link to the record", async () => {
    const element = createComponent();
    getRelatedListRecords.emit(mockRecords);
    await flushPromises();

    const table = element.shadowRoot.querySelector("lightning-datatable");
    expect(table.data).toHaveLength(3);
    expect(table.data[0]).toEqual({
      id: "a00000000000001AAA",
      recordUrl: "/a00000000000001AAA",
      name: "INQ-00004",
      subject: "Cannot access customer portal",
      status: "New",
      priority: "High",
      closedDate: null
    });
    expect(element.shadowRoot.querySelector("lightning-card").title).toBe(
      "Inquiries (3)"
    );
    expect(element.shadowRoot.querySelector("lightning-spinner")).toBeNull();
  });

  it("builds the status filter from the picklist values", async () => {
    const element = createComponent();
    getObjectInfo.emit({ defaultRecordTypeId: "012000000000000AAA" });
    getPicklistValues.emit(mockPicklistValues);
    await flushPromises();

    const combobox = element.shadowRoot.querySelector("lightning-combobox");
    expect(combobox.options.map((o) => o.value)).toEqual([
      "All",
      "New",
      "Processing",
      "Closed"
    ]);
    expect(combobox.value).toBe("All");
  });

  it("filters rows by the selected status", async () => {
    const element = createComponent();
    getRelatedListRecords.emit(mockRecords);
    await flushPromises();

    const combobox = element.shadowRoot.querySelector("lightning-combobox");
    combobox.dispatchEvent(
      new CustomEvent("change", { detail: { value: "Closed" } })
    );
    await flushPromises();

    const table = element.shadowRoot.querySelector("lightning-datatable");
    expect(table.data).toHaveLength(1);
    expect(table.data[0].name).toBe("INQ-00006");
    expect(element.shadowRoot.querySelector("lightning-card").title).toBe(
      "Inquiries (1)"
    );
  });

  it("shows an empty state when the filter matches nothing", async () => {
    const element = createComponent();
    getRelatedListRecords.emit({
      ...mockRecords,
      records: [mockRecords.records[0]]
    });
    await flushPromises();

    const combobox = element.shadowRoot.querySelector("lightning-combobox");
    combobox.dispatchEvent(
      new CustomEvent("change", { detail: { value: "Closed" } })
    );
    await flushPromises();

    expect(element.shadowRoot.querySelector("lightning-datatable")).toBeNull();
    expect(element.shadowRoot.querySelector(".empty")).not.toBeNull();
  });

  it("shows an empty state when the record has no inquiries", async () => {
    const element = createComponent();
    getRelatedListRecords.emit({ ...mockRecords, count: 0, records: [] });
    await flushPromises();

    expect(element.shadowRoot.querySelector("lightning-datatable")).toBeNull();
    expect(element.shadowRoot.querySelector(".empty").textContent).toBe(
      "No inquiries found."
    );
  });

  it("shows the error message when loading fails", async () => {
    const element = createComponent();
    getRelatedListRecords.error({ message: "Insufficient access" });
    await flushPromises();

    const error = element.shadowRoot.querySelector(".error");
    expect(error.textContent).toContain("Insufficient access");
    expect(element.shadowRoot.querySelector(".empty")).toBeNull();
    expect(element.shadowRoot.querySelector("lightning-spinner")).toBeNull();
  });

  it("reloads the data through refresh()", async () => {
    const element = createComponent();
    getRelatedListRecords.emit(mockRecords);
    await flushPromises();

    const result = await element.refresh();

    expect(result).toBe(true);
    expect(refreshApex).toHaveBeenCalledTimes(1);
  });

  it("subscribes to InquiryCreated and unsubscribes when removed", () => {
    subscribe.mockReturnValue({ id: "sub-1" });
    const element = createComponent();

    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(subscribe.mock.calls[0][1]).toBe(INQUIRY_CREATED);

    document.body.removeChild(element);
    expect(unsubscribe).toHaveBeenCalledWith({ id: "sub-1" });
  });

  it("reloads when an inquiry is created for this record", async () => {
    createComponent();
    getRelatedListRecords.emit(mockRecords);
    await flushPromises();
    const onMessage = subscribe.mock.calls[0][2];

    onMessage({ accountId: ACCOUNT_ID, contactId: null });
    onMessage({ accountId: "001000000000009AAA", contactId: ACCOUNT_ID });

    expect(refreshApex).toHaveBeenCalledTimes(2);
  });

  it("ignores inquiries created for other records", async () => {
    createComponent();
    getRelatedListRecords.emit(mockRecords);
    await flushPromises();
    const onMessage = subscribe.mock.calls[0][2];

    onMessage({ accountId: "001000000000009AAA", contactId: null });
    onMessage(undefined);

    expect(refreshApex).not.toHaveBeenCalled();
  });

  it("registers for page refresh events", () => {
    createComponent();

    expect(registerRefreshHandler).toHaveBeenCalledTimes(1);
  });
});
