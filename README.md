# Customer Inquiry Management (CIM)

A Salesforce application for managing customer inquiries: logging them, classifying them by priority, and tracking the status of each inquiry against its Account and Contact.

The project follows the **Salesforce DX (source-driven)** model: all metadata lives in source, is managed with Git, and is deployed to orgs with the Salesforce CLI.

## Contents

- [Current Scope](#current-scope)
- [Data Model](#data-model)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Code Quality](#code-quality)
- [Project Documentation](#project-documentation)

## Current Scope

| Ticket  | Description                           | Status      |
| ------- | ------------------------------------- | ----------- |
| CIM-003 | `Inquiry__c` custom object and fields | Merged      |
| CIM-004 | Validation rules and sample data      | In progress |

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

## Project Structure

```
customer-inquiry-management/
├── config/
│   └── project-scratch-def.json   # Scratch org definition
├── data/
│   └── sample/                    # Sample data and import plan
├── docs/                          # Project documentation (see below)
├── force-app/main/default/
│   ├── objects/Inquiry__c/        # Object, fields, validation rules
│   └── permissionsets/            # Permission sets
├── scripts/                       # Anonymous Apex / SOQL scripts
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

| Command                      | Description                                  |
| ---------------------------- | -------------------------------------------- |
| `npm run lint`               | ESLint for LWC and Aura JavaScript           |
| `npm run prettier`           | Format code (Apex, XML, JS, HTML, JSON, MD…) |
| `npm run prettier:verify`    | Check formatting without changing files      |
| `npm test`                   | Run Jest unit tests for LWC                  |
| `npm run test:unit:coverage` | Run Jest with a coverage report              |

The **pre-commit hook** (Husky + lint-staged) runs automatically on staged files:

- Prettier on all supported files
- ESLint on LWC/Aura JavaScript
- Jest on tests related to changed LWC components

## Project Documentation

| Folder                                               | Contents                            |
| ---------------------------------------------------- | ----------------------------------- |
| [docs/requirements/](docs/requirements/)             | Business requirements               |
| [docs/basic-design/](docs/basic-design/)             | Basic design                        |
| [docs/detail-design/](docs/detail-design/)           | Detailed design                     |
| [docs/test-specification/](docs/test-specification/) | Test case specifications per ticket |
| [docs/evidence/](docs/evidence/)                     | Test execution evidence per ticket  |

Test cases are numbered `TC-<ticket>-<sequence>`, e.g. `TC-004-01`.
