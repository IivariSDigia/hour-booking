---
applyTo: "frontend/**"
---

# Angular Development Instructions

## General Principles

- Follow the Angular version and conventions already established in the project.
- Use standalone components.
- Do not introduce NgModules unnecessarily.
- Enable and respect strict TypeScript typing.
- Avoid the use of `any`.
- Prefer simple and maintainable implementations.

## Components

- Keep components focused on a single responsibility.
- Separate presentation logic from backend communication.
- Use separate TypeScript, HTML and SCSS files for non-trivial components.
- Avoid complex business logic in templates.
- Use modern Angular template control flow, including `@if`, `@for` and `@switch`.
- Provide appropriate tracking expressions when rendering collections.
- Prefer `ChangeDetectionStrategy.OnPush` where appropriate.

## Dependency Injection

- Prefer Angular's `inject()` function for dependency injection.
- Use dedicated services for reusable functionality.
- Do not instantiate injectable services manually.

## State Management

- Prefer Angular signals for local reactive state.
- Use computed signals for derived state where appropriate.
- Use RxJS for asynchronous operations where appropriate.
- Avoid unnecessary subscriptions.
- Ensure subscriptions are properly managed and cleaned up.
- Do not introduce external state management libraries.

## Forms

- Use typed Angular Reactive Forms.
- Do not use template-driven forms for hour registration.
- Implement appropriate field-level and form-level validation.
- Display understandable validation messages.
- Prevent duplicate submissions while a save operation is in progress.

## Backend Communication

- Use Angular HttpClient.
- Implement HTTP communication in dedicated API services.
- Do not make HTTP requests directly from components.
- Use strongly typed request and response interfaces.
- Use relative API URLs beginning with `/api`.
- Use the Angular development proxy for local backend communication.
- Handle loading states and HTTP errors appropriately.
- Extend `HourEntryService` to support deleting an individual hour entry. Reuse the existing hour-entry retrieval API to obtain entry details; do not add a separate retrieval endpoint unless technically necessary and approved.
- Require confirmation before deletion and prevent duplicate deletion submissions while a request is in progress.

## Working Time

- Represent working time internally as integer minutes.
- Do not use floating-point arithmetic for working time calculations.
- Convert hours and minutes into total minutes before submitting an hour entry.
- Calculate timesheet totals using integer minutes.
- Format durations as hours and minutes for display.
- Support displaying durations greater than 24 hours when presenting totals.

## Date Handling

- Calendar weeks start on Monday and end on Sunday.
- Use ISO week numbering.
- Display user-facing dates in European format: `dd.MM.yyyy` for full dates and optionally `dd.MM.` for timesheet column headers.
- Use European date formatting in date input controls where technically supported. Native HTML date inputs may render according to browser or operating system locale and cannot be reliably forced to a particular display format across browsers.
- Represent API work dates using ISO `yyyy-MM-dd`.
- Avoid unintended timezone conversions when handling date-only values.
- Ensure week navigation works across month and year boundaries.

## User Interface

- Follow the functional requirements defined in `docs/requirements.md`.
- Use SCSS for styling.
- Provide a consistent and accessible user interface.
- Use semantic HTML elements.
- Associate form labels with their input fields.
- Support keyboard navigation.
- Display understandable loading, empty and error states.
- Use English for all user-facing text.

## Testing

- Use the testing framework already configured in the Angular project.
- Do not introduce a different testing framework without approval.
- Write tests for working time calculations.
- Write tests for week navigation and date handling.
- Write tests for form validation.
- Test API service functionality where appropriate.
- Include boundary cases in automated tests.
- Do not disable tests to resolve failures.

## Build Validation

After implementing frontend changes:

- Execute the relevant automated tests.
- Execute the Angular production build.
- Resolve compilation and TypeScript errors.
- Report test and build results.