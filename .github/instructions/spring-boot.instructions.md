---
applyTo: "backend/**"
---

# Java and Spring Boot Development Instructions

## General Principles

- Use Java 21.
- Respect the existing Spring Boot and Maven configuration.
- Follow the architecture defined in `docs/architecture.md`.
- Use the existing application base package.
- Prefer explicit, readable and maintainable Java code.
- Avoid unnecessary abstraction layers.
- Do not introduce Lombok without explicit approval.

## Layered Architecture

Maintain a clear separation between:

- Controllers.
- Services.
- Repositories.
- Persistence entities.
- Data transfer objects.

Controllers shall delegate business operations to services.

Services shall coordinate business logic and persistence operations.

Repositories shall be responsible for database access.

Do not bypass architectural layers.

## Dependency Injection

- Use constructor injection.
- Declare required dependencies as private final fields.
- Do not use field injection.
- Avoid circular dependencies.

## REST Controllers

- Use `@RestController`.
- Use the `/api` endpoint prefix.
- Use appropriate HTTP methods and response status codes.
- Validate request DTOs using Jakarta Bean Validation.
- Delegate business logic to services.
- Do not expose JPA entities directly through REST endpoints.

## Data Transfer Objects

- Use separate request and response DTOs.
- Prefer Java records for immutable DTOs where appropriate.
- Apply appropriate validation annotations to request DTOs.
- Use descriptive field names.
- Keep API models independent of persistence entities.

## Services

- Implement business logic in the service layer.
- Validate business rules before persisting data.
- Manage transaction boundaries in the service layer.
- Use `@Transactional` where appropriate.
- Use read-only transactions for read operations where appropriate.
- Avoid unnecessary database queries.

## Persistence

- Use Spring Data JPA and Hibernate.
- Use explicit entity and column mappings where appropriate.
- Use generated identifiers for persistence entities.
- Prefer lazy loading for entity relationships where appropriate.
- Avoid unnecessary bidirectional entity relationships.
- Do not use persistence entities as REST API response objects.

## Database

- Use H2 in-memory database for the MVP.
- Maintain MySQL compatibility where practical.
- Do not introduce Docker or external database dependencies.
- Use Flyway for schema creation and database migrations.
- Store migrations under `src/main/resources/db/migration/`.
- Do not modify previously committed migrations without explicit approval.
- Use new versioned migrations for schema changes.
- Configure Hibernate schema management using `ddl-auto: validate`.
- Do not use Hibernate automatic schema creation or updates.
- Initialize predefined projects using Flyway.

## Working Time

- Store working time as integer minutes.
- Do not use floating-point numbers for duration calculations.
- Use `LocalDate` for work dates.
- Validate that individual hour entries have a duration between 1 and 1440 minutes.
- Allow multiple hour entries for the same project and date.
- Ensure referenced projects exist before persisting hour entries.

## Error Handling

- Use centralized exception handling with `@RestControllerAdvice`.
- Prefer Spring ProblemDetail for REST error responses.
- Return appropriate HTTP status codes.
- Provide understandable error messages.
- Do not expose stack traces or sensitive implementation details.
- Do not silently swallow exceptions.

## Logging

- Use SLF4J with the existing logging configuration.
- Use appropriate logging levels.
- Prefer parameterized logging.
- Do not log credentials or sensitive information.
- Avoid unnecessary logging.

## Testing

- Use JUnit 5.
- Use Mockito for isolated unit tests where appropriate.
- Use Spring Boot Test for integration tests.
- Use Spring MVC Test for REST endpoint testing where appropriate.
- Use an isolated H2 in-memory database for integration tests.
- Do not introduce Testcontainers or Docker dependencies.
- Ensure tests are independent and repeatable.
- Test successful operations, validation failures and boundary conditions.
- Do not disable or weaken tests to make the build pass.

## Maven

- Use the existing Maven Wrapper.
- Do not introduce unnecessary Maven plugins.
- Respect Spring Boot dependency management.
- Do not explicitly specify dependency versions already managed by Spring Boot unless justified.

## Build Validation

After implementing backend changes:

- Execute relevant Maven tests.
- Verify that the application context initializes successfully.
- Verify that Flyway migrations execute successfully.
- Resolve compilation and test failures introduced by the implementation.
- Report the actual build and test results.