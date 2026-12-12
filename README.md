# Customer Inquiry Management (CIM)

A Salesforce application for managing customer inquiries: logging them, classifying them by priority, and tracking the status of each inquiry against its Account and Contact.

The project follows the **Salesforce DX (source-driven)** model: all metadata lives in source, is managed with Git, and is deployed to orgs with the Salesforce CLI.

## Contents

- [Current Scope](#current-scope)
- [Features](#features)
- [Data Model](#data-model)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Code Quality](#code-quality)
- [Project Documentation](#project-documentation)

## Current Scope

| Ticket  | Description                                       | Status |
| ------- | ------------------------------------------------- | ------ |
| CIM-003 | `Inquiry__c` custom object and fields             | Merged |
| CIM-004 | Validation rules and sample data                  | Merged |
| CIM-005 | Inquiry List on Account and Contact pages (LWC)   | Merged |
| CIM-006 | New Inquiry quick action on Account (LWC)         | Merged |
| CIM-007 | Documentation wrap-up                             | Merged |
| CIM-008 | Automated UI tests (Playwright); list refresh fix | Merged |

For an overview of the design and the requirement-to-test traceability, see [docs/basic-design/overview.md](docs/basic-design/overview.md).

## Features

| Feature         | Where                                     | Implementation                                                                                               |
| --------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Inquiry List    | Account and Contact record pages, sidebar | LWC `inquiryList`; shows the record's inquiries via the UI API, with a status filter                         |
| New Inquiry     | Account record page, highlights panel     | Quick action `Account.New_Inquiry` → LWC `inquiryCreate`; Account pre-filled, Contact limited to the Account |
| Data validation | Every save (UI, API, import)              | Validation rules `Description_Required`, `Contact_Account_Mismatch`                                          |

The Account and Contact record pages (`Account_Record_Page_CIM`, `Contact_Record_Page_CIM`) are activated as the desktop org default by the deploy.

## Data Model

### `Inquiry__c` Object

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

### Validation Rules

| Name                       | Error Condition                                                    | Error Message                                             |
| -------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------- |
| `Description_Required`     | `Description__c` is blank                                          | Please enter the inquiry description.                     |
| `Contact_Account_Mismatch` | A Contact is selected that does not belong to the selected Account | The selected contact must belong to the selected account. |

### Permissions

| Permission Set  | Purpose                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| `CIM_Developer` | For development: Read/Create/Edit on `Inquiry__c` (no Delete), and edit access to the non-required fields |

## Prerequisites

- [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli) (`sf`) v2
- Node.js (LTS) and npm
- VS Code with the [Salesforce Extension Pack](https://marketplace.visualstudio.com/items?itemName=salesforce.salesforcedx-vscode); recommended extensions are listed in [.vscode/extensions.json](.vscode/extensions.json)
- A development org: Developer Edition, sandbox, or a Dev Hub (for scratch orgs)

## Setup

### 1. Clone and install dependencies

```bash
git clone <repository-url>
cd customer-inquiry-management
npm install
```

`npm install` also installs the Husky pre-commit hook (see [Code Quality](#code-quality)).

### 2. Connect an org

**Option A: Developer Edition or sandbox**

```bash
sf org login web --alias cim-dev --set-default
```

**Option B: scratch org** (requires a Dev Hub)

```bash
sf org login web --alias devhub --set-default-dev-hub
sf org create scratch --definition-file config/project-scratch-def.json --alias cim-scratch --set-default --duration-days 7
```

### 3. Deploy metadata

```bash
sf project deploy start --source-dir force-app
```

### 4. Assign the permission set

```bash
sf org assign permset --name CIM_Developer
```

### 5. Import sample data

The sample data set contains 3 Accounts, 6 Contacts and 10 Inquiries; relationships between records are linked through `referenceId`.

```bash
sf data import tree --plan data/sample/import-plan.json
```

### 6. Open the org

```bash
sf org open
```

Open the Account **Osaka Trading**: the sidebar shows **Inquiries (4)**, and the **New Inquiry** button is in the highlights panel.

### 7. Check the validation rules (optional)

Runs the CIM-004 test cases against the org. Every insert is rolled back.

```bash
sf apex run --file scripts/apex/cim-004-validation-tests.apex
```

### 8. Run the UI tests (optional)

The UI tests open the CIM pages in a headless Chrome, click through every UI test case of CIM-005 and CIM-006, and save the screenshots to `docs/evidence/`. No manual clicking is needed.

```bash
npx playwright install chromium   # first time only
npm run test:e2e                  # or: npm run test:e2e:headed to watch the browser
```

- The tests log in through the Salesforce CLI, using the org `cim-dev`. Set `SF_TARGET_ORG=<alias>` to use another org.
- They need the metadata deployed and the sample data imported (steps 3–5).
- Records created by the tests are deleted at the end.
- On failure, `npx playwright show-report` shows a screenshot and a trace of each failed step.

## Project Structure

```
customer-inquiry-management/
├── config/
│   └── project-scratch-def.json   # Scratch org definition
├── data/
│   └── sample/                    # Sample data and import plan
├── docs/                          # Project documentation (see below)
├── force-app/main/default/
│   ├── flexipages/                # Account and Contact record pages
│   ├── layouts/                   # Account layout (New Inquiry action)
│   ├── lwc/
│   │   ├── inquiryList/           # Inquiry List component + Jest tests
│   │   ├── inquiryCreate/         # New Inquiry form + Jest tests
│   │   └── ldsUtils/              # Shared error helper
│   ├── objects/
│   │   ├── Inquiry__c/            # Object, fields, validation rules
│   │   ├── Account/               # Record page activation (View override)
│   │   └── Contact/               # Record page activation (View override)
│   ├── permissionsets/            # Permission sets
│   ├── messageChannels/           # InquiryCreated (quick action → list refresh)
│   └── quickActions/              # Account.New_Inquiry
├── e2e/                           # Playwright UI tests (TC-005-12.., TC-006-14..)
├── jest-mocks/                    # Jest mocks for modules sfdx-lwc-jest does not stub
├── scripts/apex/                  # Anonymous Apex scripts (validation test run)
├── .husky/                        # Git hooks
├── .forceignore                   # Files excluded from deploy/retrieve
└── sfdx-project.json              # Project configuration (API version 68.0)
```

## Development Workflow

### Branches

- `main`: the stable branch; changes reach it only through merges.
- One branch per ticket, named `feature/CIM-<number>-<short-description>`, e.g. `feature/CIM-004-validation-data`.

### Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/), with the ticket ID as the scope:

```
feat(CIM-003): implement inquiry object and fields
chore: configure VS Code XML validation
```

Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.

### Working on a ticket

1. Create a branch from `main`.
2. Write the requirements and design in `docs/` (if the ticket needs them).
3. Develop and deploy to your own org to verify.
4. Write the test specification, run the tests, and save the results in `docs/evidence/<ticket>/`.
5. Commit and merge into `main`.

### Metadata naming conventions

- Permission sets, apps, classes, etc. use the `CIM_` prefix (e.g. `CIM_Developer`).
- Fields and validation rules use English names with words joined by `_` (e.g. `Closed_Date__c`, `Contact_Account_Mismatch`).
- Every object, field and validation rule must have a `description`.

## Code Quality

| Command                      | Description                                   |
| ---------------------------- | --------------------------------------------- |
| `npm run lint`               | ESLint for LWC and Aura JavaScript            |
| `npm run prettier`           | Format code (Apex, XML, JS, HTML, JSON, MD…)  |
| `npm run prettier:verify`    | Check formatting without changing files       |
| `npm test`                   | Run Jest unit tests for LWC                   |
| `npm run test:unit:coverage` | Run Jest with a coverage report               |
| `npm run test:e2e`           | Run the UI tests (Playwright) against the org |
| `npm run test:e2e:headed`    | Same, with a visible browser window           |

The **pre-commit hook** (Husky + lint-staged) runs automatically on staged files:

- Prettier on all supported files
- ESLint on LWC/Aura JavaScript
- Jest on tests related to changed LWC components

## Project Documentation

| Folder                                               | Contents                            |
| ---------------------------------------------------- | ----------------------------------- |
| [docs/requirements/](docs/requirements/)             | Business requirements               |
| [docs/basic-design/](docs/basic-design/)             | System overview and traceability    |
| [docs/detail-design/](docs/detail-design/)           | Detailed design                     |
| [docs/test-specification/](docs/test-specification/) | Test case specifications per ticket |
| [docs/evidence/](docs/evidence/)                     | Test execution evidence per ticket  |

Test cases are numbered `TC-<ticket>-<sequence>`, e.g. `TC-004-01`.
