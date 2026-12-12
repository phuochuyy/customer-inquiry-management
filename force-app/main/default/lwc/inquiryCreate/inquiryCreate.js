import { LightningElement, api } from "lwc";
import { CloseActionScreenEvent } from "lightning/actions";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import { RefreshEvent } from "lightning/refresh";

import INQUIRY_OBJECT from "@salesforce/schema/Inquiry__c";
import ACCOUNT_FIELD from "@salesforce/schema/Inquiry__c.Account__c";
import CONTACT_FIELD from "@salesforce/schema/Inquiry__c.Contact__c";
import SUBJECT_FIELD from "@salesforce/schema/Inquiry__c.Subject__c";
import DESCRIPTION_FIELD from "@salesforce/schema/Inquiry__c.Description__c";
import PRIORITY_FIELD from "@salesforce/schema/Inquiry__c.Priority__c";
import STATUS_FIELD from "@salesforce/schema/Inquiry__c.Status__c";

/**
 * "New Inquiry" quick action on the Account record page.
 * The Account is pre-filled from the page and cannot be changed,
 * and the Contact picker only offers contacts of that Account.
 * The validation rules from CIM-004 still run on save.
 */
export default class InquiryCreate extends LightningElement {
  /** Id of the Account the action was launched from. */
  @api recordId;

  objectApiName = INQUIRY_OBJECT;
  fields = {
    account: ACCOUNT_FIELD,
    subject: SUBJECT_FIELD,
    description: DESCRIPTION_FIELD,
    priority: PRIORITY_FIELD,
    status: STATUS_FIELD
  };

  contactId = null;
  isSaving = false;

  /** Limits the Contact picker to contacts of the current Account. */
  get contactFilter() {
    return {
      criteria: [
        { fieldPath: "AccountId", operator: "eq", value: this.recordId }
      ]
    };
  }

  handleContactChange(event) {
    this.contactId = event.detail.recordId ?? null;
  }

  handleSubmit(event) {
    event.preventDefault();
    const fields = {
      ...event.detail.fields,
      [ACCOUNT_FIELD.fieldApiName]: this.recordId,
      [CONTACT_FIELD.fieldApiName]: this.contactId
    };
    this.isSaving = true;
    this.refs.form.submit(fields);
  }

  handleSuccess(event) {
    this.isSaving = false;
    // The response may not include the auto-number Name in every context.
    const name = event.detail.fields?.Name?.value;
    this.dispatchEvent(
      new ShowToastEvent({
        title: "Inquiry created",
        message: name
          ? `Inquiry ${name} was created.`
          : "The inquiry was created.",
        variant: "success"
      })
    );
    // Tells components on the page (such as inquiryList) to reload.
    this.dispatchEvent(new RefreshEvent());
    this.dispatchEvent(new CloseActionScreenEvent());
  }

  handleError() {
    // lightning-messages shows the error details from the server.
    this.isSaving = false;
  }

  handleCancel() {
    this.dispatchEvent(new CloseActionScreenEvent());
  }
}
