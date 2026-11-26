# Hour Booking - General development instructions# Hour Booking – General Development Instructions

## Project Overview

The Hour Booking System is a web-based timesheet application.

The initial implementation is a proof of concept developed using GitHub Copilot.

The application consists of:

- Angular frontend.
- Java 21 and Spring Boot backend.
- H2 in-memory database.
- Flyway database migrations.
- Maven backend build system.

## Source of Truth

The following documents define the application requirements and architecture:

- `docs/requirements.md`
- `docs/architecture.md`

Read the relevant documentation before implementing functionality.

If an implementation request conflicts with the documented requirements or architecture, identify the conflict and request clarification before proceeding.

Do not silently change architectural decisions.

## Implementation Principles

- Follow established software development best practices.
- Prefer simple, readable and maintainable solutions.
- Follow SOLID principles where appropriate.
- Avoid unnecessary abstractions and overengineering.
- Follow existing project conventions.
- Reuse existing functionality where appropriate.
- Use descriptive names for classes, methods, variables and files.
- Keep methods and components focused on a single responsibility.
- Do not introduce functionality outside the requested scope.

## Dependencies

- Respect the dependency versions defined in the existing project.
- Do not upgrade frameworks or dependencies without explicit approval.
- Do not introduce unnecessary third-party dependencies.
- Explain and request approval for additional dependencies.

## Implementation Workflow

Before implementing a task:

1. Review the relevant requirements and architecture.
2. Inspect the existing implementation.
3. Identify affected files and components.
4. Establish a concise implementation plan.
5. Identify uncertainties or conflicts.

During implementation:

- Make only changes relevant to the requested task.
- Preserve existing working functionality.
- Implement appropriate validation and error handling.
- Add or update relevant automated tests.
- Do not disable existing tests to make the build pass.

After implementation:

1. Execute relevant automated tests.
2. Execute relevant build and validation commands.
3. Resolve failures introduced by the implementation.
4. Summarize the changes.
5. List the tests executed and their results.
6. Identify remaining issues, assumptions and limitations.

Never claim that a test or build passed unless it was actually executed successfully.

## Git Workflow

- Do not commit or push changes unless explicitly requested.
- Do not create or switch branches unless explicitly requested.
- Do not modify unrelated files.
- Do not overwrite unrelated uncommitted changes.
- Do not execute destructive Git commands without explicit approval.

## Security

- Never commit passwords, tokens or credentials.
- Do not expose internal implementation details in API error responses.
- Validate external input.
- Do not introduce authentication or authorization functionality unless requested.
- Keep the proof-of-concept application restricted to local development.

## Documentation

Update relevant documentation when implementation changes affect documented behaviour or setup instructions.

Do not modify functional requirements or architectural decisions without explicit approval.

All source code, documentation, comments and user interface text shall be written in English.