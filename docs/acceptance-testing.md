# MVP Acceptance Testing

This document records traceability from the requirements in
[`requirements.md`](./requirements.md) to the current implementation, automated
tests, and manual browser acceptance cases. Manual test identifiers (AT-xxx)
identify test cases only; they are not new requirement identifiers.

## Requirements traceability

| Requirement | Implementation | Existing automated coverage | Manual browser verification | Gaps and notes |
|---|---|---|---|---|
| FR-001 – Weekly Timesheet View | [`timesheet.ts`](../frontend/src/app/features/timesheet/timesheet.ts), [`timesheet.html`](../frontend/src/app/features/timesheet/timesheet.html), and [`timesheet.utils.ts`](../frontend/src/app/features/timesheet/timesheet.utils.ts) implement the current week, Monday–Sunday grid, populated-project rows, empty state, and totals. | `timesheet.spec.ts` covers populated and empty weeks, project visibility, aggregation, and week changes. `timesheet.utils.spec.ts` covers week dates, ISO weeks, and totals. | Required: AT-001, AT-002, AT-005, AT-007. | No implementation gap identified in the reviewed source or tests. Visual behavior remains to be confirmed manually. |
| FR-002 – Week Navigation | `Timesheet` provides previous, next, and current-week actions; week utilities calculate Monday-based ISO weeks. | `timesheet.spec.ts` covers navigation and returning to the current week. `timesheet.utils.spec.ts` covers month/year boundaries and ISO week-years. | Required: AT-002. | Manual interaction is not established by unit tests. |
| FR-003 – Register Working Hours | [`hour-registration.ts`](../frontend/src/app/features/timesheet/components/hour-registration/hour-registration.ts) and its template handle date, project, duration, submit, cancel, and refresh. `Timesheet` refreshes the selected week after saving. | `hour-registration.spec.ts` covers form initialization, date defaults, save, cancellation-related reopening, and pending submission. `timesheet.spec.ts` covers saved-entry refresh and out-of-week registration. | Required: AT-003, AT-004. | No known functional gap; verify actual browser interaction and feedback. |
| FR-004 – Project Selection | [`ProjectController.java`](../backend/src/main/java/com/hourbooking/backend/controller/ProjectController.java), [`ProjectService.java`](../backend/src/main/java/com/hourbooking/backend/service/ProjectService.java), and Flyway migration `V3__insert_initial_projects.sql` provide predefined projects. The registration dialog receives all loaded projects. | `ProjectApiIntegrationTests` covers predefined project responses and ordering; `DatabaseSchemaIntegrationTests` covers migration data. Frontend project service, timesheet, and registration specs cover loading and selection. | Required: AT-003. | No implementation gap identified. |
| FR-005 – Working Time Validation | Frontend typed reactive form validators and backend [`HourEntryRequest.java`](../backend/src/main/java/com/hourbooking/backend/dto/HourEntryRequest.java) validate required fields and duration limits. | `hour-registration.spec.ts` covers invalid date, missing project, negative/fractional values, minutes above 59, zero duration, and over-24-hour duration. `HourEntryApiIntegrationTests` covers request validation and duration boundaries. | Required: AT-004. | API validation is additionally exercised by `scripts/smoke-test.ps1`; live UI validation remains a browser check. |
| FR-006 – Working Time Totals | `aggregateTimesheet` calculates project/day, daily, project, and weekly totals in integer minutes; `timesheet.html` renders the values. | `timesheet.utils.spec.ts` and `timesheet.spec.ts` cover aggregation, empty totals, and durations greater than 24 hours. | Required: AT-005, AT-006. | No gap identified in reviewed calculation coverage. |
| FR-007 – Multiple Hour Entries | The database schema permits multiple rows per project/date; frontend aggregation sums entries in the same cell. | `HourEntryApiIntegrationTests` and `DatabaseSchemaIntegrationTests` cover duplicate project/date entries. Frontend utility and timesheet specs cover their aggregation and display. | Required: AT-005, AT-006. | No gap identified. |
| FR-008 – Data Storage | [`application.yaml`](../backend/src/main/resources/application.yaml) configures the H2 in-memory database; Flyway initializes schema and projects. REST services persist and retrieve entries. | `DatabaseSchemaIntegrationTests`, `RepositoryIntegrationTests`, and `HourEntryApiIntegrationTests` cover schema and persistence/retrieval. | Required: AT-008, AT-011. | Browser-refresh persistence and loss on backend restart are runtime lifecycle behaviors, not verified by the automated frontend tests. |
| FR-009 – Error Handling | Backend [`RestExceptionHandler.java`](../backend/src/main/java/com/hourbooking/backend/exception/RestExceptionHandler.java), frontend API services, registration form, and timesheet expose request and loading errors with retry/feedback. | Backend API tests cover invalid requests and not-found responses. Frontend service specs cover propagated HTTP errors; `timesheet.spec.ts`, `hour-registration.spec.ts`, and `registered-hours.spec.ts` cover displayed errors and retry behavior. | Recommended: AT-009. | Error display is covered automatically, but a live browser check is useful for user-facing messages. |
| FR-010 – Date Formatting | [`timesheet.utils.ts`](../frontend/src/app/features/timesheet/timesheet.utils.ts), [`european-date-adapter.ts`](../frontend/src/app/features/timesheet/components/hour-registration/european-date-adapter.ts), and registration serialization provide European display dates, Monday-first calendars, and ISO API dates. | `timesheet.utils.spec.ts` covers European formatting, ISO dates, local-date serialization, and ISO week behavior. `hour-registration.spec.ts` covers calendar labels, Monday start, and selected dates. | Required: AT-001, AT-003. | Native date-picker display and accessibility labels should be confirmed in the target browser/OS. |
| FR-011 – Delete Hour Entries | [`registered-hours.ts`](../frontend/src/app/features/timesheet/components/registered-hours/registered-hours.ts) confirms and deletes a selected ID; `Timesheet` refreshes and recalculates totals. | `HourEntryApiIntegrationTests` covers successful/unknown deletion and preserving peer entries. `registered-hours.spec.ts` covers confirmation, duplicate prevention, failures, and stale entries. `timesheet.spec.ts` covers refresh and recalculation. | Required: AT-006. | No implementation gap identified; verify confirmation and visual feedback in the browser. |
| UI-001 – Main Screen | [`app.html`](../frontend/src/app/app.html), `Timesheet`, and [`timesheet.html`](../frontend/src/app/features/timesheet/timesheet.html) provide the title, week summary, navigation, grid, totals, and registration action. | `app.spec.ts` checks the main timesheet; `timesheet.spec.ts` covers its states and controls. | Required: AT-001, AT-002, AT-007. | Visual layout and desktop usability need browser confirmation. |
| UI-002 – Hour Registration Form | [`hour-registration.html`](../frontend/src/app/features/timesheet/components/hour-registration/hour-registration.html) provides the required date, project, hours, minutes, save, and cancel controls. | `hour-registration.spec.ts` covers fields, validation, calendar selection, and submission. | Required: AT-003, AT-004. | No known implementation gap. |
| UI-003 – Usability | Components use labeled controls, accessible names/live status, loading, empty, success, and error messages; SCSS provides the visual presentation. | Component specs cover key status, error, and interaction behavior. | Recommended: AT-010, plus the visual checks in AT-001–AT-009. | Automated tests do not establish overall visual consistency, keyboard accessibility, or usability on a desktop browser. |
| UI-004 – Individual Hour Entries | `Timesheet` opens the `RegisteredHours` dialog for a populated cell; the dialog displays individual durations, confirmation, and deletion progress. | `registered-hours.spec.ts` and `timesheet.spec.ts` cover entry display, confirmation, deletion, and refresh. | Required: AT-006, AT-007. | No known implementation gap. |
| NFR-001 – Maintainability | The repository separates Angular presentation/services, Spring controllers/services/repositories/entities/DTOs, and Flyway migrations. | `BackendApplicationTests`, service tests, repository tests, and frontend service/component specs exercise the layers. | Not required; verify by source review. | Architectural separation is reviewed structurally rather than enforced by a dedicated architecture test. |
| NFR-002 – Testability | Business logic and UI behavior have unit and integration test suites using the project’s existing tools. | Backend JUnit/Spring tests and frontend Vitest tests cover the principal layers and behaviors. | Not required. | Test results must be recorded for this acceptance run; see the execution record below. |
| NFR-003 – Local Development | [`README.md`](../README.md) documents Maven Wrapper and npm startup; the frontend proxy targets the local Spring Boot service. | Existing builds and tests validate compilation; no automated test starts both development servers. | Required: AT-011. | Runtime startup and proxy access need a local environment check. |
| NFR-004 – Database Lifecycle | H2 in-memory configuration, Flyway schema/data migrations, and Hibernate schema validation are configured in the backend. | `DatabaseSchemaIntegrationTests` verifies schema, index, constraints, and seeded projects; API/repository tests verify persistence. | Required: AT-008, AT-011. | Restart-clears-data behavior is documented and expected; do not restart an instance containing entries that need to be retained. |
| NFR-005 – Extensibility | Existing layering, DTOs, services, repositories, and versioned migrations provide extension points without implementing excluded MVP features. | Layer-level unit and integration tests provide regression support; there is no automated test for extensibility itself. | Not required. | This is an architectural quality goal; no future-scope feature is part of this acceptance task. |

### MVP acceptance criteria coverage

The acceptance criteria in section 6 of `requirements.md` are traced through the
FR/UI/NFR rows above. In particular, AT-001–AT-008 exercise the main user
workflows, `scripts/smoke-test.ps1` exercises the running REST API and Angular
proxy, and the automated suites cover backend and frontend behavior. Startup,
browser refresh, and the expected H2 restart lifecycle are covered by AT-008 and
AT-011. No additional requirement identifiers have been introduced.

## Automated REST API smoke test

Run the reusable smoke test from the repository root in Windows PowerShell while
the Spring Boot backend and Angular development server are already running:

```powershell
.\scripts\smoke-test.ps1
```

The default base URLs are `http://localhost:8080` and `http://localhost:4200`.
Override either URL when needed:

```powershell
.\scripts\smoke-test.ps1 -BackendBaseUrl 'http://localhost:8080' -FrontendBaseUrl 'http://localhost:4200'
```

The script selects an available project from the API, uses dynamically returned
entry IDs, records pre-existing entries for its test dates, and deletes only IDs
created by that run. It attempts cleanup in a `finally` block and exits
non-zero when a scenario or cleanup fails. It does not start/restart the
applications, reset the database, or change the PowerShell execution policy.

## Manual browser acceptance test cases

Run these cases in a desktop browser at `http://localhost:4200/` with the
backend available. Use a disposable local environment for cases that may need
backend interruption. Do not delete entries that were present before the test.
Record observed results and select exactly one status for each executed case.

### AT-001 – Main screen, current week, and date display

- **Related requirements:** FR-001, FR-002, FR-010, UI-001.
- **Preconditions:** Backend and frontend are running; the main page has loaded.
- **Test steps:**
  1. Open the application root page.
  2. Read the displayed week number, week-year, and date range.
  3. Check the weekday headers and any full dates displayed in the page.
- **Expected results:** The current ISO week is selected; the range runs Monday
  through Sunday; weekday names are English; full dates use `dd.MM.yyyy` and
  timesheet headers use `dd.MM.` where shown.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-002 – Navigate between weeks

- **Related requirements:** FR-001, FR-002, UI-001.
- **Preconditions:** The main page has loaded.
- **Test steps:**
  1. Note the displayed week number and date range.
  2. Select **Previous week**, then **Next week**.
  3. Select **Next week**, then **Current week**.
- **Expected results:** Each navigation action changes the selected week by
  exactly one week; the date range and ISO week label stay consistent; Current
  week returns to today's week.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-003 – Project selection, registration, and cancellation

- **Related requirements:** FR-003, FR-004, FR-010, UI-002.
- **Preconditions:** Projects loaded successfully; choose an entry/date reserved
  for this test.
- **Test steps:**
  1. Select **Add hours** and inspect the project options and date control.
  2. Confirm every predefined project is selectable, including projects with no
     hours in the selected week.
  3. Enter a test date and a valid duration, select a project, then choose
     **Cancel**; confirm no entry was added.
  4. Reopen the form, register a test entry, and close the success feedback.
- **Expected results:** The dialog shows all projects, uses an appropriate
  European date picker, and supports cancel without saving. A valid save closes
  the dialog, reports success, and refreshes the relevant week.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-004 – Registration validation

- **Related requirements:** FR-005, UI-002, UI-003.
- **Preconditions:** Projects are available and the registration dialog opens.
- **Test steps:**
  1. Submit with the project or date missing.
  2. Try zero duration, negative or fractional hours/minutes, minutes greater
     than 59, and a total greater than 24 hours.
  3. Correct the fields to a valid duration of 1 minute and save.
- **Expected results:** Invalid input is not saved and understandable field or
  form errors are shown. A valid boundary duration can be submitted. Backend
  validation is also covered by the automated API tests and smoke test.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-005 – Multiple entries and totals

- **Related requirements:** FR-003, FR-006, FR-007, UI-001.
- **Preconditions:** Use a test week/date and project; do not alter existing
  entries.
- **Test steps:**
  1. Register two distinct durations for the same project and date.
  2. Register a third entry for another project or date.
  3. Compare the cell, project, daily, and weekly totals with the sum of the
     entries registered in this case.
- **Expected results:** The same-project/day cell shows the sum; the project,
  daily, and weekly totals include each entry exactly once and display hours
  and minutes correctly.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-006 – Inspect, confirm, and delete an individual entry

- **Related requirements:** FR-006, FR-007, FR-011, UI-004.
- **Preconditions:** AT-005 has created at least two entries in the same cell.
- **Test steps:**
  1. Select the populated timesheet cell and inspect the listed entries and
     durations.
  2. Request removal of one entry, then cancel the confirmation.
  3. Request removal again and confirm it; while the request is pending, check
     that repeated removal is disabled.
  4. Recheck the remaining entry and the recalculated totals.
- **Expected results:** Each entry is individually identifiable; cancel leaves
  the data unchanged; confirmation deletes only the selected entry; the peer
  remains, totals recalculate, and success/progress feedback is understandable.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-007 – Empty week behavior

- **Related requirements:** FR-001, UI-001, UI-004.
- **Preconditions:** Navigate to a week with no registered entries. If needed,
  identify an empty week without deleting existing data.
- **Test steps:**
  1. Select the empty week and wait for loading to finish.
  2. Inspect the empty state, weekly total, navigation controls, and
     **Add hours** action.
- **Expected results:** An understandable empty message and zero weekly total
  appear; there are no empty project rows; week navigation and registration
  remain available.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-008 – Refresh persistence

- **Related requirements:** FR-008, NFR-004, MVP acceptance criteria.
- **Preconditions:** Backend remains running; a known test entry exists and is
  visible in the selected week.
- **Test steps:**
  1. Refresh the browser page.
  2. Return to the entry's week if the page opens to the current week.
  3. Verify the entry and relevant totals.
- **Expected results:** The entry remains available while the H2 database and
  backend process remain active; the page reloads without losing the entry.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-009 – User-facing request errors and retry

- **Related requirements:** FR-009, UI-003.
- **Preconditions:** Use a disposable local environment with no data that must
  survive a backend restart. Keep the frontend server running.
- **Test steps:**
  1. With the page loaded, make the backend temporarily unavailable using its
     normal development-session controls.
  2. Navigate to another week and observe the loading/error feedback; select
     **Retry** while the backend is unavailable.
  3. Restore the backend and retry again.
- **Expected results:** The app displays understandable failure feedback, does
  not present the failed request as successful, and recovers after retry when
  the backend is available. The backend restart may clear H2 data as documented.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-010 – Desktop usability and keyboard interaction

- **Related requirements:** UI-003, UI-004.
- **Preconditions:** Application loaded in a supported desktop browser.
- **Test steps:**
  1. Use Tab/Shift+Tab to reach week navigation and **Add hours**.
  2. Open the registration dialog; navigate its controls and calendar by
     keyboard, then cancel.
  3. Open a populated cell's entries, navigate confirmation controls, cancel,
     and close the dialog.
  4. Check that the page remains legible at a typical desktop viewport.
- **Expected results:** Controls have understandable focus order and accessible
  names, dialogs can be operated and dismissed using their controls, and the
  primary workflow is usable at desktop size.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

### AT-011 – Local startup and development proxy

- **Related requirements:** FR-004, NFR-003, NFR-004, MVP acceptance criteria.
- **Preconditions:** JDK 21, Node.js/npm, and repository dependencies are already
  available; no Docker or external database is used.
- **Test steps:**
  1. Start the backend with the Maven Wrapper and the frontend with its existing
     npm start command, following `README.md`.
  2. Open the frontend at port 4200 and load the projects/timesheet.
  3. Optionally query the API through the development proxy using the smoke
     test or `http://localhost:4200/api/projects`.
- **Expected results:** Both applications start locally without Docker or an
  external database; seeded projects load through the frontend proxy; the H2
  console remains disabled unless the documented local profile is selected.
- **Actual results:** ______________________________________________
- **Status:** [ ] PASS  [ ] FAIL

## Execution record

| Check | Result | Notes |
|---|---|---|
| Backend automated tests | PASS | `backend\mvnw.cmd test` — 39 tests, 0 failures, 0 errors, 0 skipped. |
| Frontend automated tests | PASS | `frontend\npm.cmd test -- --watch=false` — 58 tests passed across 7 files. |
| Angular production build | PASS with warning | `frontend\npm.cmd run build` succeeded. Initial bundle was 688.33 kB, exceeding the 500 kB budget by 188.33 kB. |
| REST API smoke test | PASS (2 consecutive runs on the corrected script) | All 12 scenarios passed in both runs. Each run deleted its selected entry and cleaned up the remaining four generated entries; the final cleanup check confirmed all IDs created by that run were absent. A temporary unrelated baseline entry was preserved during both runs, then deleted separately with HTTP 204; no original entries were present in its date range. Empty, one-item, and multi-item REST arrays were observed under Windows PowerShell 5.1. An intentional run with an unavailable backend returned non-zero and clearly failed/skipped baseline-dependent checks rather than reporting cleanup verification as PASS. |
| Manual browser cases | INCOMPLETE | The acceptance cases were not completed during this corrective run. Direct HTTP checks returned HTTP 200 for the frontend root and three projects through the Angular proxy. The shared browser page still showed its earlier error-state snapshot; no AT case is marked PASS. |
