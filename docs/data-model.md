# Data model

## `Inquiry__c` Object

- **Record name:** Auto Number, format `INQ-{00000}` (e.g. `INQ-00001`)
- **Sharing model:** `Private`: users see only the inquiries they own
- **Enabled:** Activities, Field History, Reports

| API Name         | Label       | Type                  | Required | Notes                                                        |
| ---------------- | ----------- | --------------------- | -------- | ------------------------------------------------------------ |
| `Subject__c`     | Subject     | Text(255)             | Yes      |                                                              |
| `Description__c` | Description | Long Text Area(32768) | Yes\*    | \*Enforced by the `Description_Required` validation rule     |
| `Account__c`     | Account     | Lookup(Account)       | Yes      | An Account that has Inquiries cannot be deleted (`Restrict`) |
| `Contact__c`     | Contact     | Lookup(Contact)       | No       | Cleared when the Contact is deleted (`SetNull`)              |
| `Status__c`      | Status      | Picklist (restricted) | Yes      | `New` (default), `Processing`, `Closed`                      |
| `Priority__c`    | Priority    | Picklist (restricted) | Yes      | `Low`, `Medium` (default), `High`                            |
| `Closed_Date__c` | Closed Date | Date                  | No       |                                                              |

## Validation Rules

| Name                       | Error Condition                                                    | Error Message                                             |
| -------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------- |
| `Description_Required`     | `Description__c` is blank                                          | Please enter the inquiry description.                     |
| `Contact_Account_Mismatch` | A Contact is selected that does not belong to the selected Account | The selected contact must belong to the selected account. |

## Permissions

| Permission Set  | Purpose                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| `CIM_Developer` | For development: Read/Create/Edit on `Inquiry__c` (no Delete), and edit access to the non-required fields |
