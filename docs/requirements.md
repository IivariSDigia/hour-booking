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
- Each day shall be represented by a separate column.
- Projects shall be represented by rows.
- Each cell shall display the total registered working time for the corresponding project and day.
- The current calendar week shall be displayed by default.
- Days without registered working hours shall display an empty value or zero.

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

### FR-004 – Project Selection

The application shall provide predefined projects stored in the database.

- Available projects shall be retrieved from the backend.
- The user shall select a project when registering working hours.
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
- Input validation fails.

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

- Date picker.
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
- Editing and deleting hour entries.
- Migration to a persistent MySQL database.

## 5. Out of Scope

The following functionality is explicitly excluded from the MVP:

- User authentication.
- User authorization.
- User management.
- Multiple users.
- Project administration.
- Editing existing hour entries.
- Deleting existing hour entries.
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
- Multiple entries for the same project and date are aggregated correctly.
- Daily, project and weekly totals are calculated correctly.
- Registered hours remain available when refreshing the browser while the backend remains running.
- Automated backend tests pass.