# Hour Booking System – Functional Requirements

## 1. Introduction

### 1.1 Purpose

The purpose of the Hour Booking System is to provide a simple web-based application for registering and viewing working hours.

The initial implementation is a Minimum Viable Product (MVP) and serves as a proof of concept for AI-assisted software development using GitHub Copilot.

### 1.2 Scope

The MVP provides a single-user application with a weekly timesheet view and functionality for registering working hours against predefined projects.

The application does not require authentication or user management.

### 1.3 Application language

The application user interface shall be implemented in English.

## 2. Functional Requirements

### FR-001 – Weekly Timesheet View

The application shall provide a weekly timesheet grid.

- The week shall start on Monday and end on Sunday.
- The week shall use ISO week numbering.
- Each day shall be represented by a separate column.
- Only projects with registered working hours during the selected week shall be represented by rows.
- Projects without registered working hours during the selected week shall not appear as empty rows.
- Each cell shall display the total registered working time for the corresponding project and day.
- The current calendar week shall be displayed by default.
- Days without registered working hours shall display an empty value or zero.
- If the selected week contains no registered working hours, the timesheet shall display an understandable empty state, such as "No hours booked yet".
- Week navigation and hour registration shall remain available when the timesheet is empty.
- The weekly total shall be zero when no hours are registered.

### FR-002 – Week Navigation

The user shall be able to navigate between calendar weeks.

- Navigate to the previous week.
- Navigate to the next week.
- Return to the current week.
- Display the selected calendar week number and date range.

### FR-003 – Register Working Hours

The user shall be able to register new working hours.

Each hour entry shall contain:

- Work date.
- Project.
- Hours worked.
- Minutes worked.

The user shall be able to save the entry or cancel the registration.

After successfully saving an entry, the weekly timesheet shall be refreshed to reflect the registered working hours.

A project shall appear in the selected week's timesheet when its first hour entry is registered for that week. It shall disappear from the timesheet when its last hour entry for that week is removed.

### FR-004 – Project Selection

The application shall provide predefined projects stored in the database.

- Available projects shall be retrieved from the backend.
- The user shall select a project when registering working hours.
- All predefined projects shall remain available in the hour registration form, including projects with no hours registered during the selected week.
- Project data shall be initialized through database migrations.
- Project creation, modification and deletion are outside the scope of the MVP.

### FR-005 – Working Time Validation

The application shall validate registered working hours.

- A valid work date is required.
- A valid project is required.
- Hours and minutes shall be non-negative integers.
- Minutes shall be between 0 and 59.
- The total duration of an individual entry shall be greater than zero.
- The total duration of an individual entry shall not exceed 24 hours.
- Invalid entries shall not be saved.
- Validation shall be performed on both the frontend and backend.
- Validation errors shall be displayed to the user.

### FR-006 – Working Time Totals

The weekly timesheet shall display:

- Total working time per project and day.
- Total working time per day across all projects.
- Total working time per project for the selected week.
- Total working time for the selected week across all projects.

Working time shall be displayed in hours and minutes.

### FR-007 – Multiple Hour Entries

The application shall support multiple hour entries for the same project and date.

The weekly timesheet shall display the sum of these entries in the corresponding cell.

### FR-008 – Data Storage

The application shall store projects and registered working hours in a relational database.

Registered working hours shall be available when refreshing the frontend or navigating between calendar weeks while the database remains active.

### FR-009 – Error Handling

The application shall provide understandable error messages when:

- Loading projects fails.
- Loading registered working hours fails.
- Saving working hours fails.
- Deleting a working hour entry fails.
- Input validation fails.

### FR-010 – Date Formatting

- The application language shall remain English.
- All user-facing dates shall use European date formatting.
- Full dates shall be displayed in `dd.MM.yyyy` format.
- Timesheet column headers may use the shorter `dd.MM.` format.
- Date input controls shall use European date formatting where technically supported.
- Native HTML date inputs may display dates according to the browser or operating system locale. Their displayed format cannot be reliably controlled by the application across browsers; the application shall retain the native control where appropriate and shall not treat its localized display as the REST date format.
- Weeks shall start on Monday and use ISO week numbering.
- REST API date values shall continue to use ISO `yyyy-MM-dd` format.
- Database date storage shall remain unchanged.

### FR-011 – Delete Hour Entries

- The user shall be able to view individual hour entries for a project and work date by selecting the corresponding timesheet cell.
- Individual entries shall display their registered duration.
- The user shall be able to delete an individual hour entry after confirming the deletion.
- Deleting an entry shall not affect other entries associated with the same project and work date.
- The timesheet shall refresh after successful deletion, and daily, project and weekly totals shall be recalculated.
- A failed deletion shall display an understandable error message.
- Duplicate deletion submissions shall be prevented while a deletion is in progress.
- Editing existing hour entries remains outside the scope of the MVP.

## 3. User Interface Requirements

### UI-001 – Main Screen

The application shall provide a single main screen containing:

- Application title.
- Selected calendar week and date range.
- Week navigation controls.
- Weekly timesheet grid.
- Daily and weekly working time totals.
- An action for registering working hours.

### UI-002 – Hour Registration Form

The hour registration form shall contain:

- Date picker using European date formatting where technically supported.
- Project selection.
- Hours input.
- Minutes input.
- Save button.
- Cancel button.

### UI-003 – Usability

- The application shall provide a clear and consistent user interface.
- The application shall provide feedback after successful and unsuccessful operations.
- Required fields shall be clearly indicated.
- The application shall primarily support desktop browsers.

### UI-004 – Individual Hour Entries

- Selecting a timesheet cell shall allow the user to view its individual hour entries and their durations.
- The user shall be able to request deletion of an individual entry and shall be asked to confirm before it is deleted.
- The interface shall prevent repeated deletion submissions while the request is in progress.
- An understandable empty state shall be displayed when the selected week has no registered hours.

## 4. Non-Functional Requirements

### NFR-001 – Maintainability

The application shall have a clear separation between frontend, backend and database responsibilities.

### NFR-002 – Testability

Business logic and application functionality shall be designed to support automated testing.

### NFR-003 – Local Development

The application shall be executable in a local development environment without Docker or an external database server.

### NFR-004 – Database Lifecycle

The MVP shall use an H2 in-memory database.

Data may be lost when the backend application is restarted.

Predefined project data shall be recreated automatically when the database is initialized.

### NFR-005 – Extensibility

The application shall be designed to allow future extensions, including:

- Authentication and authorization.
- Multiple users.
- Project management.
- Editing existing hour entries.
- Migration to a persistent MySQL database.

## 5. Out of Scope

The following functionality is explicitly excluded from the MVP:

- User authentication.
- User authorization.
- User management.
- Multiple users.
- Project administration.
- Editing existing hour entries.
- Approval workflows.
- Reporting and data exports.
- External system integrations.
- Production deployment.
- Persistent storage across backend restarts.

## 6. MVP Acceptance Criteria

The MVP shall be considered complete when:

- The backend and frontend can be started locally.
- The application starts without Docker or an external database server.
- Predefined projects are available for selection.
- The current weekly timesheet is displayed when opening the application.
- The user can navigate between calendar weeks.
- The user can register working hours against a project and date.
- Invalid hour entries are rejected.
- Successfully registered working hours appear in the weekly timesheet.
- Only projects with registered hours in the selected week appear in the timesheet; projects without hours remain available in the registration form.
- A project appears in the timesheet after its first entry for the selected week and disappears after its last entry for that week is removed.
- An empty week displays an understandable empty state, keeps week navigation and hour registration available, and has a zero weekly total.
- Multiple entries for the same project and date are aggregated correctly.
- Daily, project and weekly totals are calculated correctly.
- User-facing dates use `dd.MM.yyyy` or, for timesheet column headers, `dd.MM.`; native date input display may follow the browser or operating system locale.
- API work dates remain ISO `yyyy-MM-dd`, and database date storage is unchanged.
- Selecting a timesheet cell displays its individual entries and registered durations.
- The user can confirm and delete an individual entry without affecting other entries in the same cell.
- Successful deletion refreshes the timesheet and recalculates daily, project and weekly totals.
- Failed deletion displays an understandable error, and duplicate deletion submissions are prevented.
- Registered hours remain available when refreshing the browser while the backend remains running.
- Automated backend tests pass.