# Hour Booking

Hour Booking is a proof-of-concept, local single-user timesheet application for
registering and viewing working hours by project and calendar week.

## Implemented MVP functionality

- Monday-to-Sunday weekly timesheet with ISO week numbering
- European display dates (`dd.MM.yyyy`)
- Project and weekly, project, and daily totals
- Multiple entries for the same project and date
- Registration of new working hours
- Viewing and deleting individual entries
- Empty-week and loading/error states
- H2 in-memory data storage with Flyway migrations

The application has no authentication or authorization. It is intended only for
local development and is not production-ready.

Registered working hours are stored in memory and are lost whenever the backend
restarts.

## Technology stack

- Angular 22.3.0
- Angular Material/CDK 22.3.0
- TypeScript 6.0.2
- RxJS 7.8.0
- Java 21
- Spring Boot 4.2.0
- Spring Web, Data JPA, Validation and Actuator
- H2 2.5.252 in MySQL compatibility mode
- Flyway
- Maven Wrapper
- JUnit 5, Spring Test and Vitest

## Repository structure

- `frontend/` - Angular standalone application
- `backend/` - Spring Boot REST API and H2 database configuration
- `docs/requirements.md` - functional requirements
- `docs/architecture.md` - implementation architecture
- `.github/` - workspace development instructions

## Prerequisites

- JDK 21
- Node.js and npm (the repository declares npm 11.19.1)
- Windows PowerShell

No Docker or external database server is required.

## Backend startup

From the repository root:

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

The backend listens on `http://localhost:8080`.

For local H2 console support:

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

The console is available at `http://localhost:8080/h2-console`. Use:

- JDBC URL: `jdbc:h2:mem:hourbooking`
- Username: `sa`
- Password: leave blank

The `application-local.yaml` profile file is local configuration only and is
ignored by Git.

## Frontend startup

In a separate PowerShell window:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd start
```

The frontend listens on `http://localhost:4200`. It proxies `/api` requests to
`http://localhost:8080/api`.

Open `http://localhost:4200/` after both applications are running.

## Automated tests

Backend:

```powershell
Set-Location backend
.\mvnw.cmd test
```

Frontend:

```powershell
Set-Location frontend
npm.cmd test -- --watch=false
```

Angular production build:

```powershell
Set-Location frontend
npm.cmd run build
```

Build output is written to `frontend/dist/frontend`.

## REST API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/projects` | Retrieve all predefined projects, ordered by name |
| GET | `/api/hour-entries?startDate=yyyy-MM-dd&endDate=yyyy-MM-dd` | Retrieve entries in an inclusive date range |
| POST | `/api/hour-entries` | Create an entry (`projectId`, `workDate`, `durationMinutes`) |
| DELETE | `/api/hour-entries/{id}` | Delete one entry |

Successful mutations return HTTP 201 for registration and HTTP 204 for deletion.
REST dates use ISO `yyyy-MM-dd`; JSON errors use Spring ProblemDetail.

## Initial predefined projects

- Project A
- Project B
- Internal

All predefined projects remain available in the registration form, including
projects with no registered hours in the selected week.

## Database lifecycle

Flyway recreates the schema and predefined projects when the backend starts.
The H2 database is in memory: refreshing the frontend and navigating weeks
keeps data while the backend process remains active, but restarting the backend
clears all registered hours.

The H2 console is disabled unless the `local` profile is active.

## Known limitations

- Local proof of concept with no authentication or authorization
- Single-user workflow
- No project administration
- No editing of existing entries
- No persistent database storage
- No Docker or production deployment configuration