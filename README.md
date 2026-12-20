# Customer Inquiry Management (CIM)

A Salesforce DX application for logging customer inquiries, classifying them by priority, and tracking their status against the related Account and Contact.

## Features

- `Inquiry__c` custom object with status, priority, field history and private sharing
- Inquiry List on Account and Contact record pages (LWC), with a status filter
- New Inquiry quick action on Account (LWC), with the Account pre-filled and Contacts limited to that Account
- Validation rules that apply on every save: UI, API and import
- Sample data, Jest unit tests and Playwright UI tests

## Tech stack

Salesforce DX (API version 68.0), Lightning Web Components, Lightning Message Service, Jest, Playwright, ESLint, Prettier, Husky.

## Getting started

Prerequisites: the Salesforce CLI (`sf`) v2, Node.js LTS, and a Developer Edition org, sandbox or Dev Hub.

```bash
npm install
sf org login web --alias cim-dev --set-default
sf project deploy start --source-dir force-app
sf org assign permset --name CIM_Developer
sf data import tree --plan data/sample/import-plan.json
sf org open
```

Open the Account **Osaka Trading**: the sidebar shows **Inquiries (4)** and the **New Inquiry** button is in the highlights panel. Scratch org setup is in [docs/setup.md](docs/setup.md).

## Running tests

```bash
npm test                                   # Jest unit tests for the LWC components
npm run lint
npm run prettier:verify
npx playwright install chromium            # first time only
npm run test:e2e                           # UI tests against the org cim-dev
sf apex run --file scripts/apex/cim-004-validation-tests.apex   # validation rule checks, rolled back
```

## Project structure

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

## Documentation

- [docs/setup.md](docs/setup.md): prerequisites, org options and the UI test setup
- [docs/data-model.md](docs/data-model.md): the `Inquiry__c` object, validation rules and permissions
- [docs/development.md](docs/development.md): branches, commit messages, naming and code quality
- [docs/basic-design/overview.md](docs/basic-design/overview.md): design overview and requirement-to-test traceability
- [docs/requirements/](docs/requirements/), [docs/detail-design/](docs/detail-design/), [docs/test-specification/](docs/test-specification/), [docs/evidence/](docs/evidence/): requirements, detailed design, test cases (`TC-<ticket>-<sequence>`) and test evidence per ticket
