# Backend

## Database

The backend uses an H2 in-memory database in MySQL compatibility mode. Flyway
manages schema migrations, and Hibernate validates the migrated schema at
startup (`ddl-auto: validate`). Add portable SQL migrations under
`src/main/resources/db/migration` to keep a future move to MySQL straightforward.

The H2 console is disabled by default. From the `backend` directory, enable it
for local development by starting the app with the `local` profile:

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

The console is available at <http://localhost:8080/h2-console>. Connect using
JDBC URL `jdbc:h2:mem:hourbooking`, username `sa`, and a blank password. The
database is recreated when the application process stops.

## Tests

Run the backend tests with:

```powershell
.\mvnw.cmd test
```

The smoke test activates the `test` profile, which uses its own in-memory
database. Docker is not required.
