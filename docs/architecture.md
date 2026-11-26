# Hour Booking System – Software Architecture

## 1. Purpose

This document defines the software architecture and technical design of the Hour Booking System MVP.

The architecture shall support the functional and non-functional requirements defined in `docs/requirements.md`.

The initial implementation shall prioritize simplicity, maintainability, testability and future extensibility.

## 2. Technology Stack

### Frontend

- Angular
- Angular Material, limited to the hour registration date picker and its required supporting components
- TypeScript
- Standalone components
- Angular Reactive Forms
- Angular HttpClient
- SCSS

### Backend

- Java 21
- Spring Boot
- Spring Web
- Spring Data JPA
- Hibernate
- Jakarta Bean Validation
- Maven

### Database

- H2 in-memory database
- MySQL compatibility mode
- Flyway database migrations

### Testing

- JUnit 5
- Mockito
- Spring Boot Test
- Spring MVC Test
- H2 in-memory test database
- Angular testing tools provided by the project

### Development Environment

- Visual Studio Code
- Git
- GitHub
- GitHub Copilot

Docker and external database servers are not required for the MVP.

## 3. Architectural Overview

The application shall follow a three-tier architecture consisting of:

1. Angular presentation layer.
2. Spring Boot application layer.
3. Relational database persistence layer.

The frontend shall communicate with the backend through a REST API using JSON.

The frontend shall not access the database directly.

## 4. Repository Structure

The application shall be maintained in a single Git repository.

- `frontend/` – Angular application.
- `backend/` – Spring Boot application.
- `docs/` – Functional requirements and architectural documentation.
- `.github/` – GitHub Copilot instructions and future GitHub configuration.

## 5. Backend Architecture

### 5.1 Layered Architecture

The backend shall follow a layered architecture consisting of:

- Controller layer.
- Service layer.
- Repository layer.
- Persistence entities.
- Data transfer objects.

Dependencies shall flow from controllers to services and from services to repositories.

### 5.2 Controller Layer

Controllers shall:

- Expose REST API endpoints.
- Receive and validate request DTOs.
- Delegate business operations to services.
- Return response DTOs and appropriate HTTP status codes.

Controllers shall not contain business logic or directly access repositories.

### 5.3 Service Layer

Services shall:

- Implement business logic.
- Validate business rules.
- Coordinate repository operations.
- Manage transaction boundaries.
- Convert persistence entities into response DTOs where appropriate.

### 5.4 Repository Layer

Repositories shall:

- Use Spring Data JPA.
- Provide database access.
- Implement required entity retrieval operations.
- Support querying hour entries by date range.

### 5.5 Persistence Entities

Persistence entities shall represent the relational database model.

JPA entities shall not be exposed directly through REST API endpoints.

### 5.6 Dependency Injection

Constructor injection shall be used for required dependencies.

Field injection shall not be used.

### 5.7 Package Structure

The backend shall use the existing application base package.

The following subpackages shall be introduced as required:

- `controller`
- `service`
- `repository`
- `entity`
- `dto`
- `exception`
- `config`

Additional packages may be introduced when justified by application requirements.

## 6. Database Architecture

### 6.1 Database Configuration

The MVP shall use an H2 in-memory database configured with MySQL compatibility mode.

Flyway shall manage database schema creation and initial data.

Hibernate shall validate the database schema using `ddl-auto: validate`.

Hibernate shall not automatically create or modify the database schema.

### 6.2 Project Table

Table name: `project`

Columns:

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | Primary key, generated |
| name | VARCHAR(100) | Not null, unique |

Predefined projects shall be initialized through Flyway migrations.

### 6.3 Hour Entry Table

Table name: `hour_entry`

Columns:

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT | Primary key, generated |
| project_id | BIGINT | Not null, foreign key |
| work_date | DATE | Not null |
| duration_minutes | INTEGER | Not null, greater than zero, maximum 1440 |

A project may have zero or more hour entries.

Each hour entry shall belong to exactly one project.

Multiple hour entries for the same project and date shall be permitted.

An index shall be created for `work_date` to support date range queries.

### 6.4 Working Time Representation

Working time shall be stored as integer minutes.

For example:

- 7 hours and 30 minutes = 450 minutes.
- 1 hour and 15 minutes = 75 minutes.
- 45 minutes = 45 minutes.

Floating-point numbers shall not be used for working time calculations.

### 6.5 Database Migrations

Database migrations shall be maintained under:

`backend/src/main/resources/db/migration/`

Initial migrations shall create the required database tables and insert predefined project data.

Database migrations shall avoid unnecessary database-specific SQL to simplify a future migration to MySQL.

## 7. REST API Architecture

### 7.1 General Principles

- REST endpoints shall use the `/api` prefix.
- Request and response bodies shall use JSON.
- REST API dates shall use the ISO 8601 date format: `yyyy-MM-dd`.
- Working time shall be represented as integer minutes.
- API request and response DTOs shall be separate from persistence entities.

### 7.2 Retrieve Projects

Method: GET

Endpoint: `/api/projects`

Returns all predefined projects, ordered by name.

Each project response shall contain:

- id
- name

Successful response: HTTP 200.

### 7.3 Retrieve Hour Entries

Method: GET

Endpoint: `/api/hour-entries`

Required query parameters:

- `startDate`
- `endDate`

The date range shall be inclusive.

Each hour entry response shall contain:

- id
- projectId
- workDate
- durationMinutes

An empty result shall return an empty JSON array.

Successful response: HTTP 200.

Invalid date range: HTTP 400.

### 7.4 Register Working Hours

Method: POST

Endpoint: `/api/hour-entries`

Request fields:

- projectId
- workDate
- durationMinutes

The backend shall validate the request before persisting the hour entry.

The response shall contain the created hour entry, including its generated identifier.

Successful response: HTTP 201.

Invalid request: HTTP 400.

Unknown project: HTTP 404.

### 7.5 Delete an Hour Entry

Method: DELETE

Endpoint: `/api/hour-entries/{id}`

The controller shall delegate deletion to the service layer. The service shall delete only the specified hour entry.

Successful deletion: HTTP 204 No Content.

Unknown hour entry: HTTP 404 Not Found, using the centralized ProblemDetail error handling.

Deleting an entry shall not affect other entries for the same project and work date. No database schema changes are required.

### 7.6 Error Handling

Centralized REST exception handling shall be implemented using `@RestControllerAdvice`.

Error responses shall use a consistent structure, preferably Spring ProblemDetail.

Internal implementation details and stack traces shall not be exposed to the frontend.

The deletion endpoint shall use the same centralized error handling as the other REST endpoints.

## 8. Frontend Architecture

### 8.1 General Principles

The frontend shall use:

- Angular standalone components.
- Strict TypeScript typing.
- Angular Reactive Forms.
- Angular HttpClient.
- Angular dependency injection.
- SCSS stylesheets.

NgModules shall not be introduced unnecessarily.

All user-facing dates shall use European formatting: full dates as `dd.MM.yyyy` and timesheet column headers optionally as `dd.MM.`. The application language remains English, calendar weeks start on Monday, and ISO week numbering is unchanged. API dates remain ISO `yyyy-MM-dd`; database date storage is unchanged.

### 8.2 Timesheet Feature

The timesheet feature shall be responsible for:

- Displaying the selected calendar week.
- Navigating between weeks.
- Loading predefined projects.
- Loading registered hour entries.
- Displaying the weekly timesheet grid.
- Displaying only projects with registered hours during the selected week and an understandable empty state when there are none.
- Calculating daily, project and weekly totals.
- Showing the individual entries for a project and work date when the corresponding timesheet cell is selected.
- Refreshing the timesheet and recalculating totals after an entry is deleted.
- Opening or displaying the hour registration form.
- Refreshing the timesheet after successful registration.

Calendar weeks shall start on Monday and follow ISO week numbering.

### 8.3 Hour Entry Component

The hour entry component shall be responsible for:

- Selecting a project.
- Selecting a work date.
- Entering hours and minutes.
- Validating user input.
- Converting hours and minutes into total minutes.
- Submitting the hour entry.
- Displaying validation and submission errors.
- Confirming deletion and preventing duplicate deletion submissions while a request is in progress.

The hour registration form shall be hosted in Angular Material `MatDialog`, which uses the CDK overlay system. Do not combine this dialog with a native modal `<dialog>` element; datepicker overlays must remain interactive and dialog focus management shall be provided by `MatDialog`.

The work date control shall use Angular Material Datepicker and its required supporting form-field and input components. A scoped `NativeDateAdapter` subclass shall strictly parse and display `dd.MM.yyyy`, use the explicit `en-US` locale for English month, weekday and accessibility labels, and override the first day of week to Monday independently of locale data. The form shall retain local `Date` values and serialize them to ISO `yyyy-MM-dd` using local calendar fields before API submission. Angular Material shall not be used for unrelated UI components.

### 8.4 API Services

Dedicated Angular services shall be used for backend communication.

The following services shall be introduced:

- ProjectService
- HourEntryService

`HourEntryService` shall use the existing hour-entry retrieval endpoint to obtain individual entries and shall support deleting an individual entry through `DELETE /api/hour-entries/{id}`. No separate retrieval endpoint shall be added for this purpose.

Components shall not directly implement HTTP requests.

### 8.5 Data Models

TypeScript interfaces shall represent REST API requests and responses.

The use of `any` shall be avoided.

### 8.6 Working Time Aggregation

The frontend shall calculate:

- Working time per project and day.
- Total working time per day.
- Total working time per project.
- Total working time for the selected week.

All calculations shall use integer minutes.

Working time shall be formatted as hours and minutes for display.

The backend shall return individual hour entries.

A separate backend aggregation API is not required for the MVP.

### 8.7 State Management

Application state shall be managed using Angular component and service state.

Angular signals may be used for reactive state and derived values.

An external state management library is not required.

### 8.8 Suggested Frontend Structure

Under `frontend/src/app/`:

- `features/timesheet/`
- `features/timesheet/components/`
- `core/services/`
- `core/models/`
- `shared/`

Directories shall be introduced only when they are needed.

## 9. Frontend and Backend Integration

During local development:

- Angular shall run on port 4200.
- Spring Boot shall run on port 8080.
- Angular shall use a development proxy to forward `/api` requests to Spring Boot.
- API URLs shall not contain hardcoded environment-specific hostnames.

The frontend and backend shall be independently executable.

## 10. Testing Architecture

### 10.1 Backend Unit Tests

Unit tests shall cover business logic and validation.

Mockito may be used to mock dependencies.

### 10.2 Backend Integration Tests

Integration tests shall verify:

- Spring application context initialization.
- Flyway database initialization.
- Repository functionality.
- REST API functionality.
- Hour entry persistence and retrieval.
- Hour entry deletion, including HTTP 204 for successful deletion, HTTP 404 for an unknown identifier, and verification that other entries for the same project and date remain unchanged.
- Invalid request handling.

Integration tests shall use an isolated H2 in-memory database.

Tests shall not depend on Docker or external services.

### 10.3 Frontend Tests

Frontend tests shall cover:

- Working time calculations.
- Week navigation and date calculations.
- European date formatting, while preserving ISO API date values.
- Hour entry validation.
- Timesheet project visibility and empty-week behavior.
- Individual entry display, deletion confirmation, prevention of duplicate deletion submissions, and total recalculation.
- API service functionality where appropriate.

### 10.4 Test Execution

All relevant automated tests shall pass before an implementation task is considered complete.

## 11. Security

Authentication and authorization are outside the scope of the MVP.

The application is intended for local development and demonstration only.

The H2 console shall only be enabled for local development.

The application shall not be exposed publicly without appropriate security measures.

## 12. Architectural Constraints

The following constraints apply to the MVP:

- No microservice architecture.
- No Docker requirement.
- No external database server requirement.
- No external state management framework.
- Angular Material usage is limited to the hour registration date picker and its required supporting components.
- No unnecessary abstraction layers.
- No authentication implementation.
- No functionality outside the defined MVP requirements.

Additional dependencies shall only be introduced when justified.

## 13. Future Extensions

The architecture shall allow future implementation of:

- Authentication and authorization.
- Multiple users.
- Project administration.
- Editing existing hour entries.
- Approval workflows.
- Reporting.
- Persistent MySQL database storage.

These extensions shall not be implemented as part of the MVP.