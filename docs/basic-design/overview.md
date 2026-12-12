# CIM Basic Design: System Overview

## Purpose

Customer Inquiry Management (CIM) lets support staff record customer inquiries against an Account and, optionally, one of its Contacts, and follow each inquiry from New to Closed.

## Data Model

```mermaid
erDiagram
    Account ||--o{ Inquiry__c : "Account__c (required, Restrict delete)"
    Contact |o--o{ Inquiry__c : "Contact__c (optional, SetNull on delete)"
    Account ||--o{ Contact : "AccountId"

    Inquiry__c {
        AutoNumber Name "INQ-{00000}"
        Text Subject__c "required"
        LongTextArea Description__c "required by validation rule"
        Picklist Status__c "New | Processing | Closed"
        Picklist Priority__c "Low | Medium | High"
        Date Closed_Date__c
    }
```

Business rules (CIM-004):

- Every inquiry has a description.
- The inquiry's Contact must work for the inquiry's Account.

These rules are validation rules, so they apply to every way of saving: UI, API and data import.

## Components

```mermaid
flowchart LR
    subgraph AccountPage["Account record page (Account_Record_Page_CIM)"]
        A1["Highlights panel<br/>New Inquiry action"]
        A2["c-inquiry-list"]
    end
    subgraph ContactPage["Contact record page (Contact_Record_Page_CIM)"]
        C1["c-inquiry-list"]
    end

    A1 -->|opens| QA["c-inquiry-create<br/>(Account.New_Inquiry)"]
    QA -->|"create (UI API)"| DB[("Inquiry__c<br/>+ validation rules")]
    QA -.->|"InquiryCreated (Lightning Message Service)"| A2
    A2 -->|"getRelatedListRecords<br/>Inquiries__r"| DB
    C1 -->|"getRelatedListRecords<br/>Inquiries__r"| DB
```

The project uses no Apex. Both components work through Lightning Data Service, so record sharing and field-level security are applied by the platform.

## Screen Flow: Registering an Inquiry

1. The user opens an Account. The Inquiry List shows its inquiries.
2. The user clicks **New Inquiry**. The dialog opens with the Account already filled in.
3. The user enters Subject and Description, and optionally picks one of the Account's Contacts.
4. The user clicks **Save**:
   - **Success:** a toast shows the new number (`INQ-xxxxx`), the dialog closes, and the Inquiry List reloads.
   - **Rejected:** the dialog stays open and shows the validation message.

## Traceability

| Requirement                           | Design / Metadata                                          | Test cases                | Evidence                 |
| ------------------------------------- | ---------------------------------------------------------- | ------------------------- | ------------------------ |
| REQ-004-01 Description required       | `Description_Required`                                     | TC-004-02, 05, 06         | `docs/evidence/CIM-004/` |
| REQ-004-02 Contact belongs to Account | `Contact_Account_Mismatch`                                 | TC-004-01, 03, 04, 06     | `docs/evidence/CIM-004/` |
| REQ-004-03 Error on the field         | `errorDisplayField` of both rules                          | TC-004-02, 03             | `docs/evidence/CIM-004/` |
| REQ-004-04 Sample data                | `data/sample/`                                             | Import in README step 5   | —                        |
| REQ-005-01 List on Account            | `inquiryList`, `Account_Record_Page_CIM`                   | TC-005-02, 11, 12         | `docs/evidence/CIM-005/` |
| REQ-005-02 List on Contact            | `inquiryList`, `Contact_Record_Page_CIM`                   | TC-005-11, 13             | `docs/evidence/CIM-005/` |
| REQ-005-03 Columns and link           | `inquiryList` columns                                      | TC-005-03, 15             | `docs/evidence/CIM-005/` |
| REQ-005-04 Status filter              | `inquiryList` + `getPicklistValues`                        | TC-005-04, 05, 14         | `docs/evidence/CIM-005/` |
| REQ-005-05 Count in title             | `inquiryList.cardTitle`                                    | TC-005-03, 05             | `docs/evidence/CIM-005/` |
| REQ-005-06 Loading, empty, error      | `inquiryList` template states                              | TC-005-01, 06, 07, 08, 16 | `docs/evidence/CIM-005/` |
| REQ-005-07 Sharing and FLS            | UI API (no Apex)                                           | By design                 | —                        |
| REQ-005-08 Reload                     | `refresh()`, `InquiryCreated__c`, `registerRefreshHandler` | TC-005-09, 10, 17, 18, 19 | `docs/evidence/CIM-005/` |
| REQ-006-01 Action on Account          | `Account.New_Inquiry`, Account Layout                      | TC-006-14                 | `docs/evidence/CIM-006/` |
| REQ-006-02 Account pre-filled         | `inquiryCreate` Account field                              | TC-006-01, 03, 15         | `docs/evidence/CIM-006/` |
| REQ-006-03 Contact limited            | `lightning-record-picker` filter                           | TC-006-02, 03, 04, 16     | `docs/evidence/CIM-006/` |
| REQ-006-04 Form fields and defaults   | `lightning-record-edit-form`                               | TC-006-11, 15             | `docs/evidence/CIM-006/` |
| REQ-006-05 Toast and close            | `handleSuccess`                                            | TC-006-05, 06, 11, 17     | `docs/evidence/CIM-006/` |
| REQ-006-06 List refresh               | `InquiryCreated__c` → `inquiryList`                        | TC-006-05, 09, 17         | `docs/evidence/CIM-006/` |
| REQ-006-07 Server errors shown        | `lightning-messages`, `handleError`                        | TC-006-07, 12, 13, 18     | `docs/evidence/CIM-006/` |
| REQ-006-08 Cancel                     | `handleCancel`                                             | TC-006-08, 19             | `docs/evidence/CIM-006/` |

## Tests

| Level            | Tool                         | Where                               | Run                                                             |
| ---------------- | ---------------------------- | ----------------------------------- | --------------------------------------------------------------- |
| Unit             | Jest (`sfdx-lwc-jest`)       | `force-app/**/lwc/**/__tests__/`    | `npm test`                                                      |
| Validation rules | Anonymous Apex, rolled back  | `scripts/apex/`                     | `sf apex run --file scripts/apex/cim-004-validation-tests.apex` |
| Integration      | UI API calls                 | `docs/evidence/CIM-00x/*ui-api.txt` | See the test specifications                                     |
| UI               | Playwright (headless Chrome) | `e2e/`                              | `npm run test:e2e`                                              |

## Known Limitations

- The record pages are activated for desktop only.
- The New Inquiry action is on "Account Layout" only, the layout assigned to System Administrator. Other profiles need it added to their layout.
- The Inquiry List loads up to 200 inquiries per record.
