# Development

## Tickets

| Ticket  | Description                                       | Status |
| ------- | ------------------------------------------------- | ------ |
| CIM-003 | `Inquiry__c` custom object and fields             | Merged |
| CIM-004 | Validation rules and sample data                  | Merged |
| CIM-005 | Inquiry List on Account and Contact pages (LWC)   | Merged |
| CIM-006 | New Inquiry quick action on Account (LWC)         | Merged |
| CIM-007 | Documentation wrap-up                             | Merged |
| CIM-008 | Automated UI tests (Playwright); list refresh fix | Merged |

## Branches

- `main`: the stable branch; changes reach it only through merges.
- One branch per ticket, named `feature/CIM-<number>-<short-description>`, e.g. `feature/CIM-004-validation-data`.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/), with the ticket ID as the scope:

```
feat(CIM-003): implement inquiry object and fields
chore: configure VS Code XML validation
```

Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.

## Working on a ticket

1. Create a branch from `main`.
2. Write the requirements and design in `docs/` (if the ticket needs them).
3. Develop and deploy to your own org to verify.
4. Write the test specification, run the tests, and save the results in `docs/evidence/<ticket>/`.
5. Commit and merge into `main`.

## Metadata naming conventions

- Permission sets, apps, classes, etc. use the `CIM_` prefix (e.g. `CIM_Developer`).
- Fields and validation rules use English names with words joined by `_` (e.g. `Closed_Date__c`, `Contact_Account_Mismatch`).
- Every object, field and validation rule must have a `description`.

## Code quality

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
