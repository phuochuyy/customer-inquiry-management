import { LightningElement, api, wire } from "lwc";
import { getRelatedListRecords } from "lightning/uiRelatedListApi";
import { getObjectInfo, getPicklistValues } from "lightning/uiObjectInfoApi";
import { refreshApex } from "@salesforce/apex";
import {
  registerRefreshHandler,
  unregisterRefreshHandler
} from "lightning/refresh";
import {
  APPLICATION_SCOPE,
  MessageContext,
  subscribe,
  unsubscribe
} from "lightning/messageService";
import { reduceErrors } from "c/ldsUtils";
import INQUIRY_CREATED from "@salesforce/messageChannel/InquiryCreated__c";

import INQUIRY_OBJECT from "@salesforce/schema/Inquiry__c";
import STATUS_FIELD from "@salesforce/schema/Inquiry__c.Status__c";

const ALL_STATUSES = "All";

// Fields requested from the related list, in "Object.Field" form.
const FIELDS = [
  "Inquiry__c.Name",
  "Inquiry__c.Subject__c",
  "Inquiry__c.Status__c",
  "Inquiry__c.Priority__c",
  "Inquiry__c.Closed_Date__c"
];

const COLUMNS = [
  {
    label: "Inquiry Number",
    fieldName: "recordUrl",
    type: "url",
    typeAttributes: { label: { fieldName: "name" }, target: "_self" }
  },
  { label: "Subject", fieldName: "subject", type: "text", wrapText: true },
  { label: "Status", fieldName: "status", type: "text" },
  { label: "Priority", fieldName: "priority", type: "text" },
  {
    label: "Closed Date",
    fieldName: "closedDate",
    type: "date-local",
    typeAttributes: { day: "2-digit", month: "2-digit", year: "numeric" }
  }
];

/**
 * Shows the inquiries related to the current Account or Contact,
 * with a status filter. Data comes from the UI API (no Apex), so
 * sharing and field-level security are applied by the platform.
 */
export default class InquiryList extends LightningElement {
  /** Id of the Account or Contact record page hosting the component. */
  @api recordId;

  columns = COLUMNS;
  selectedStatus = ALL_STATUSES;
  inquiries = [];
  statusValues = [];
  error;
  isLoading = true;

  wiredInquiries;
  refreshHandlerId;
  subscription;

  @wire(MessageContext)
  messageContext;

  @wire(getRelatedListRecords, {
    parentRecordId: "$recordId",
    relatedListId: "Inquiries__r",
    fields: FIELDS,
    sortBy: ["Inquiry__c.Name"],
    pageSize: 200
  })
  wiredRecords(result) {
    this.wiredInquiries = result;
    const { data, error } = result;
    if (data) {
      this.inquiries = data.records.map((record) => toRow(record));
      this.error = undefined;
      this.isLoading = false;
    } else if (error) {
      this.inquiries = [];
      this.error = error;
      this.isLoading = false;
    }
  }

  @wire(getObjectInfo, { objectApiName: INQUIRY_OBJECT })
  objectInfo;

  @wire(getPicklistValues, {
    recordTypeId: "$objectInfo.data.defaultRecordTypeId",
    fieldApiName: STATUS_FIELD
  })
  wiredStatusValues({ data }) {
    if (data) {
      this.statusValues = data.values.map((item) => ({
        label: item.label,
        value: item.value
      }));
    }
  }

  connectedCallback() {
    // Reload when the New Inquiry quick action saves an inquiry for
    // this record. The action runs in a dialog outside this page's DOM,
    // so it notifies through Lightning Message Service.
    this.subscription = subscribe(
      this.messageContext,
      INQUIRY_CREATED,
      (message) => this.handleInquiryCreated(message),
      { scope: APPLICATION_SCOPE }
    );
    // Also reload on a RefreshEvent from components inside the page.
    this.refreshHandlerId = registerRefreshHandler(this, this.refresh);
  }

  disconnectedCallback() {
    unsubscribe(this.subscription);
    this.subscription = null;
    unregisterRefreshHandler(this.refreshHandlerId);
  }

  handleInquiryCreated(message) {
    if (
      this.recordId &&
      [message?.accountId, message?.contactId].includes(this.recordId)
    ) {
      this.refresh();
    }
  }

  /** Reloads the inquiries from the server. */
  @api
  refresh() {
    if (!this.wiredInquiries) {
      return Promise.resolve(true);
    }
    return refreshApex(this.wiredInquiries).then(() => true);
  }

  get statusOptions() {
    return [{ label: "All", value: ALL_STATUSES }, ...this.statusValues];
  }

  get filteredInquiries() {
    if (this.selectedStatus === ALL_STATUSES) {
      return this.inquiries;
    }
    return this.inquiries.filter((row) => row.status === this.selectedStatus);
  }

  get cardTitle() {
    return `Inquiries (${this.filteredInquiries.length})`;
  }

  get hasInquiries() {
    return this.filteredInquiries.length > 0;
  }

  get showEmptyState() {
    return !this.isLoading && !this.error && !this.hasInquiries;
  }

  get errorMessages() {
    return reduceErrors(this.error).join(", ");
  }

  handleStatusChange(event) {
    this.selectedStatus = event.detail.value;
  }
}

function toRow(record) {
  const fields = record.fields;
  return {
    id: record.id,
    recordUrl: `/${record.id}`,
    name: fields.Name.value,
    subject: fields.Subject__c.value,
    status: fields.Status__c.value,
    priority: fields.Priority__c.value,
    closedDate: fields.Closed_Date__c.value
  };
}
