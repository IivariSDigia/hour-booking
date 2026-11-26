# Frontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Backend database

The backend uses an H2 in-memory database in MySQL compatibility mode. Flyway
manages schema migrations and Hibernate validates the schema at startup. The
H2 console is disabled by default; run the backend with the `local` profile to
enable it at <http://localhost:8080/h2-console>. Automated tests use a separate
in-memory database and do not require Docker.

See [backend/README.md](../backend/README.md) for backend startup, test, and
migration instructions.

## Development server

To start a local development server, run:

```bash
ng serve
```

The development server forwards requests under `/api` to the Spring Boot
backend at `http://localhost:8080`. Start the backend separately before using
the API. Once the server is running, open your browser and navigate to
`http://localhost:4200/`. The application will automatically reload whenever
you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
