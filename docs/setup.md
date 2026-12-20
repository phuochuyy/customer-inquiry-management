# Setup

## Prerequisites

- [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli) (`sf`) v2
- Node.js (LTS) and npm
- VS Code with the [Salesforce Extension Pack](https://marketplace.visualstudio.com/items?itemName=salesforce.salesforcedx-vscode); recommended extensions are listed in [.vscode/extensions.json](../.vscode/extensions.json)
- A development org: Developer Edition, sandbox, or a Dev Hub (for scratch orgs)

## 1. Clone and install dependencies

```bash
git clone <repository-url>
cd customer-inquiry-management
npm install
```

`npm install` also installs the Husky pre-commit hook (see [Code Quality](development.md#code-quality)).

## 2. Connect an org

**Option A: Developer Edition or sandbox**

```bash
sf org login web --alias cim-dev --set-default
```

**Option B: scratch org** (requires a Dev Hub)

```bash
sf org login web --alias devhub --set-default-dev-hub
sf org create scratch --definition-file config/project-scratch-def.json --alias cim-scratch --set-default --duration-days 7
```

## 3. Deploy metadata

```bash
sf project deploy start --source-dir force-app
```

## 4. Assign the permission set

```bash
sf org assign permset --name CIM_Developer
```

## 5. Import sample data

The sample data set contains 3 Accounts, 6 Contacts and 10 Inquiries; relationships between records are linked through `referenceId`.

```bash
sf data import tree --plan data/sample/import-plan.json
```

## 6. Open the org

```bash
sf org open
```

Open the Account **Osaka Trading**: the sidebar shows **Inquiries (4)**, and the **New Inquiry** button is in the highlights panel.

## 7. Check the validation rules (optional)

Runs the CIM-004 test cases against the org. Every insert is rolled back.

```bash
sf apex run --file scripts/apex/cim-004-validation-tests.apex
```

## 8. Run the UI tests (optional)

The UI tests open the CIM pages in a headless Chrome, click through every UI test case of CIM-005 and CIM-006, and save the screenshots to `docs/evidence/`. No manual clicking is needed.

```bash
npx playwright install chromium   # first time only
npm run test:e2e                  # or: npm run test:e2e:headed to watch the browser
```

- The tests log in through the Salesforce CLI, using the org `cim-dev`. Set `SF_TARGET_ORG=<alias>` to use another org.
- They need the metadata deployed and the sample data imported (steps 3–5).
- Records created by the tests are deleted at the end.
- On failure, `npx playwright show-report` shows a screenshot and a trace of each failed step.
