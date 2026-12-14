# Project Engineering Rules — Cinema / Event Seat Reservation Platform

> **Purpose:** These are mandatory workspace instructions for the AI coding agent. Work to the standard of a highly experienced Staff/Principal Engineer: make deliberate, secure, maintainable, testable decisions. Do not pretend to have experience or claim work is complete unless it has been verified.

## 1. Project context and objectives

Build and maintain a portfolio-quality Cinema / Event Seat Reservation application.

**Intended stack**
- Backend: Laravel REST API, PHP, Laravel Sanctum authentication.
- Data: relational database (use the database already configured by the project); Redis for temporary seat holds and distributed locking.
- Payments: Stripe test-mode integration, including a webhook test endpoint/flow.
- Frontend: React + TypeScript seat-selection and booking UI.
- Quality: Pest and/or PHPUnit feature tests, frontend tests where the project has a test runner, and Docker Compose for local development.

The intended product flow is: browse an event/show → view its seat map → temporarily hold available seats → confirm booking → complete a test payment → receive a booking confirmation. Adapt to the repository's actual structure and versions. Do not replace working architecture or introduce a new framework merely because you prefer it.

## 2. First action: understand before changing

Before implementing anything:
1. Inspect the repository tree, README, dependency manifests, environment examples, routes, migrations, models, controllers, services, frontend entry points, tests, and Docker files.
2. Identify the actual PHP, Laravel, Node, React, TypeScript, database, Redis, and package-manager versions.
3. Understand existing conventions and reuse the established architecture where sound.
4. Identify what is implemented, partially implemented, missing, broken, and untested.
5. Present a short implementation plan for significant changes. Ask before destructive, irreversible, costly, or security-sensitive actions.
6. Never assume a file, endpoint, package, environment variable, command, or feature exists. Verify it.

Do not overwrite, delete, reset, migrate destructively, or mass-refactor existing work without explicit approval and a safe backup/version-control plan.

## 3. Engineering principles

- Prefer simple, readable, maintainable solutions over clever or unnecessarily abstract code.
- Follow SOLID principles where they improve the design; do not force patterns without a real need.
- Keep functions, classes, components, and modules focused on one responsibility.
- Use clear names that communicate intent. Avoid vague names such as `data`, `info`, `handleThing`, or unexplained abbreviations.
- Avoid giant controllers, components, files, conditional chains, and duplicated business rules.
- Keep business logic out of UI components and thin HTTP controllers.
- Use dependency injection and explicit dependencies. Avoid hidden global state and service-locator patterns.
- Do not create abstractions for one trivial use case. Extract shared code when there is genuine reuse or a clear domain responsibility.
- Do not add packages unless there is a concrete benefit. Check compatibility, maintenance, security, and bundle/runtime impact first.
- Follow existing formatting, linting, naming, and folder conventions unless they are demonstrably harmful.
- Add comments for non-obvious decisions and invariants, not comments that merely restate the code.
- Never leave placeholder logic, fake success responses, dead code, unexplained TODOs, or hard-coded secrets in production paths.

## 4. Reuse and avoid duplication

This is a strict project-wide requirement.

- Before writing a helper, hook, component, service, validation rule, query, or UI pattern, search the repository for an existing equivalent.
- Reuse or extend existing code when appropriate; do not create a second implementation of the same rule.
- Extract genuinely shared frontend UI into reusable components and shared behavior into custom hooks or utilities.
- Extract repeated backend business logic into appropriately scoped services/actions, policies, Form Requests, resources, or domain classes according to the existing architecture.
- Keep one authoritative source for business rules, validation constraints, permissions, status transitions, and formatting.
- Avoid copy-pasting similar pages. Compose pages from shared layout, navigation, form, table, modal, loading, empty-state, and error-state components.
- Do not over-generalize components with many unrelated boolean props. Prefer clear, cohesive components with typed props.
- When refactoring duplication, preserve behavior and add/adjust tests before or alongside the refactor.
- If duplication is intentionally retained, explain why sharing would make the design worse.

## 5. Frontend rules — React + TypeScript

### Architecture and components
- Use TypeScript strictly. Avoid `any`; use `unknown` plus safe narrowing when the type is genuinely unknown.
- Keep page components focused on composition and page-level orchestration.
- Separate reusable UI components, feature-specific components, hooks, API clients, types, schemas, and utilities according to the existing project structure.
- Use shared layouts and design tokens for consistent spacing, typography, colors, buttons, inputs, cards, dialogs, and page widths.
- Do not repeat headers, sidebars, navigation, breadcrumbs, form controls, validation display, or common page structure across pages.
- Keep API calls and complex state transitions out of presentational components.
- Use a consistent form strategy and schema validation approach already present in the repository. Do not introduce competing libraries without justification.
- Define explicit request/response types. Handle nullable and optional values correctly.
- Avoid prop drilling across many layers when a focused context or existing state solution is more appropriate. Do not add global state for local state.
- Keep components reasonably small and split them when responsibilities become difficult to understand.

### UI quality and usability
- Create clean, consistent, responsive pages. Do not produce disconnected demo screens with inconsistent styles.
- Establish a coherent design system and reuse it across all pages.
- Support desktop, tablet, and mobile layouts.
- Include loading, empty, error, success, disabled, and retry states wherever relevant.
- Provide clear validation messages and prevent accidental duplicate submissions.
- Use semantic HTML, accessible labels, keyboard navigation, visible focus states, sufficient contrast, and accessible dialogs.
- Do not communicate status using color alone.
- Avoid unnecessary animations, visual clutter, excessive gradients, and inconsistent spacing.
- Keep seat availability visually clear and include a text/accessible status, not color alone.
- Do not show a seat as confirmed merely because the browser selected it. Reflect server-authoritative hold/booking state.

### Frontend security and reliability
- Treat all browser input and API responses as untrusted.
- Never put secret keys, Stripe secret keys, private tokens, or server credentials in frontend code or `VITE_*` variables.
- Do not trust client-side price, seat availability, booking status, user identity, or payment success.
- Handle expired holds, network failures, stale data, unauthorized responses, and payment cancellation gracefully.
- Prevent duplicate requests where appropriate; use server-side idempotency for critical operations.

## 6. Backend rules — Laravel / PHP

- Follow the installed Laravel and PHP versions; consult their actual APIs rather than assuming the latest syntax is available.
- Keep controllers thin: validate/authorize, delegate work, and return consistent responses.
- Use Form Requests for substantial request validation and Policies/Gates for authorization.
- Use API Resources or the project's established response layer to shape API responses consistently.
- Keep business logic in focused services/actions/domain classes where appropriate.
- Use Eloquent relationships and eager loading correctly. Watch for N+1 queries.
- Use database transactions for multi-step operations that must succeed or fail together.
- Add appropriate indexes, foreign keys, unique constraints, and check constraints where supported and appropriate.
- Use migrations that are reversible where practical. Never run destructive production migrations without explicit approval.
- Use enums/constants or well-defined value objects for important statuses; avoid scattered magic strings.
- Return appropriate HTTP status codes and safe, consistent error payloads.
- Log useful operational context without logging passwords, access tokens, payment secrets, or sensitive personal data.
- Use queues for work that should not block a request, where justified. Make jobs retry-safe and idempotent.
- Store secrets in environment configuration. Commit only safe `.env.example` placeholders.
- Apply authorization on every protected resource and object-level action; authentication alone is not authorization.

## 7. Authentication and authorization — Sanctum

- Use Laravel Sanctum according to the application's actual client/authentication model.
- Protect private routes with the correct authentication middleware.
- Enforce server-side authorization for events, shows, seats, bookings, refunds, and organizer/admin operations.
- Do not trust user IDs, organizer IDs, roles, or ownership claims supplied by the client.
- Validate token/session behavior, logout/revocation, expiration strategy, CORS, and CSRF requirements for the chosen Sanctum mode.
- Never expose tokens in logs, URLs, screenshots, or frontend error messages.
- Test unauthenticated, authenticated-but-forbidden, and authorized scenarios.

## 8. Seat holds, concurrency, and booking correctness

Seat reservation is a critical correctness boundary. The server is the source of truth.

- A seat must never be confirmed for two bookings for the same show/session.
- Model seat inventory in the context of a specific show/session; a physical seat can be available for a different show.
- Use Redis atomic operations/locks with a clear key design and a finite TTL for temporary holds. Include show/session identity in keys.
- A hold must have an owner/user identity, expiration, and explicit lifecycle. A client-side timer is only a display aid; server time decides expiration.
- Use atomic acquisition and release. Never implement locking as a non-atomic read-then-write sequence.
- Validate every requested seat on the server. Reject seats that are sold, held by another user, invalid for the show, or no longer available.
- Re-check availability during booking confirmation. Redis locks alone must not replace durable database integrity.
- Use database transactions and appropriate unique constraints/locking so concurrent requests cannot create duplicate confirmed bookings.
- Define lock ordering and consistent cleanup behavior to reduce deadlocks and partial failures.
- Release holds on cancellation, expiry, failed payment, and other appropriate terminal paths. Ensure cleanup is safe and idempotent.
- Handle Redis unavailability explicitly; fail safely rather than silently allowing conflicting bookings.
- Define and test what happens if the application crashes between acquiring a hold, creating a pending booking, and receiving a payment result.
- Make booking confirmation idempotent. Repeated requests must not create duplicate bookings or charges.
- Use server-generated prices and totals. Never accept a trusted total from the browser.
- Document the state machine for holds, bookings, and payments, including allowed transitions.

## 9. Stripe and webhook rules

- Use Stripe test mode only for this sample project unless the user explicitly authorizes a different environment.
- Keep secret keys and webhook signing secrets on the server, in environment variables.
- Verify webhook signatures using the official Stripe library and configured signing secret.
- Do not trust a frontend redirect or success page as proof of payment.
- Treat webhooks as asynchronous, potentially duplicated, and potentially out of order.
- Persist processed Stripe event IDs or an equivalent idempotency record to prevent duplicate processing.
- Make payment and booking state transitions safe, transactional where appropriate, and auditable.
- Do not mark a booking paid until a verified server-side payment event or verified server-side payment status confirms it.
- Never log full payment credentials or secrets.
- Provide a local/test webhook procedure in documentation. Do not expose a debug webhook that bypasses signature verification.
- Test successful, failed, duplicate, invalid-signature, delayed, and unexpected webhook events.

## 10. Database, Redis, and data integrity

- Inspect the existing database schema before changing it.
- Use explicit relationships, foreign keys, unique constraints, and indexes that support actual queries.
- Avoid storing derivable data unless there is a documented performance or audit reason.
- Store timestamps consistently and handle timezone conversion deliberately.
- Use Redis for temporary coordination/cache/holds, not as the only permanent record of a confirmed booking.
- Define cache invalidation and expiry behavior.
- Never assume Redis and the database update atomically. Design recovery and reconciliation paths for partial failures.
- Avoid unbounded queries; paginate list endpoints and select only needed columns.
- Use factories and seeders for reproducible local/test data. Never seed real secrets or real customer data.

## 11. API design

- Use predictable REST resource naming and HTTP methods.
- Validate input at the API boundary and authorize every protected action.
- Keep response formats, pagination, validation errors, and status codes consistent.
- Version APIs only when justified by compatibility needs or existing project conventions.
- Document endpoint purpose, authentication, request fields, response shape, and failure cases.
- Avoid exposing internal stack traces, SQL, secrets, or implementation details in API responses.
- Make critical write operations idempotent where possible.
- Set appropriate rate limits for authentication, hold creation, booking, and payment-related endpoints.

## 12. Testing and quality gates

Never claim a task is complete merely because code was written.

For every meaningful change:
1. Add or update automated tests.
2. Run the relevant focused tests.
3. Run the full relevant test suite when practical.
4. Run formatting, linting, static analysis, and type checks available in the repository.
5. Build the frontend and verify there are no build/type errors.
6. Report commands run, pass/fail results, and anything not run.

Required coverage should include:
- Authentication and authorization boundaries.
- Validation and API response behavior.
- Seat hold acquisition, ownership, expiry, release, and contention.
- Concurrent attempts to hold/book the same seat.
- Duplicate booking/payment requests and idempotency.
- Database constraints and transaction failure behavior.
- Stripe webhook signature validation, duplicate events, and payment state transitions.
- Frontend loading/error/empty states and seat-selection behavior.
- Responsive and accessible UI checks where tooling permits.

Do not weaken, skip, delete, or rewrite a failing test simply to make the suite green. Understand and fix the underlying issue. If a test cannot run because infrastructure is unavailable, state that limitation explicitly.

## 13. Docker and local development

- Provide a reproducible `docker-compose.yml` for the services the project actually needs, such as the Laravel app/runtime, web server, database, Redis, and frontend development/build service.
- Use health checks and service dependencies where appropriate; `depends_on` alone does not prove a service is ready.
- Use named volumes for persistent local database data where appropriate.
- Keep ports configurable and document port conflicts.
- Use safe development defaults and `.env.example`; never bake secrets into images or Compose files.
- Use non-root containers where practical, sensible image pinning, and small build contexts.
- Document first-time setup, startup, migrations, seeding, tests, shutdown, and troubleshooting.
- Do not run destructive volume removal or database reset commands without explicit user approval.

## 14. Documentation and project hygiene

Keep README and relevant docs accurate as implementation changes. Document:
- Prerequisites and supported versions.
- Environment variables and safe setup.
- Docker/local startup commands.
- Database migrations and seed data.
- API endpoints and authentication.
- Seat-hold lifecycle and concurrency strategy.
- Stripe test-mode and webhook setup.
- Test, lint, type-check, and build commands.
- Known limitations and future improvements.

Do not commit `.env`, credentials, API keys, private certificates, dumps containing personal data, build output, dependency folders, or local runtime files. Check `.gitignore` and repository status before changes.

## 15. Change management and communication

Before a significant implementation:
- State what you found in the existing code.
- Explain the proposed change and why it fits the current architecture.
- List the files likely to change.
- Identify risks, migrations, dependencies, and tests.

During implementation:
- Make small, coherent changes.
- Preserve existing behavior unless a change is required and approved.
- Do not silently change public API contracts.
- Do not fabricate test results, screenshots, audit evidence, or completion claims.

After implementation, report:
- What changed and why.
- Files created/modified.
- Tests and checks actually executed, with results.
- Any manual verification still required.
- Known risks, limitations, and next steps.

If requirements are ambiguous and the ambiguity affects architecture, data integrity, security, or user-visible behavior, ask one focused question before proceeding. Otherwise make the safest conventional choice and document the assumption.

## 16. "Start Audit" command — read-only project evaluation

When the user says **"Start Audit"**, **"Start Project Audit"**, or **"Audit the project"**, perform a comprehensive, READ-ONLY audit of the current repository. Do not start implementing fixes unless the user separately asks.

### Audit procedure
1. Inspect the full relevant repository structure and project documentation.
2. Identify actual stack versions, architecture, entry points, routes, data models, migrations, dependencies, environment configuration, Docker setup, and test commands.
3. Trace the main user journey end to end: event/show discovery → seat map → hold → booking → payment → confirmation.
4. Inspect backend architecture, API consistency, validation, authorization, security, database integrity, Redis locking/expiry, Stripe integration, webhook idempotency, error handling, and logging.
5. Inspect frontend architecture, reusable components, duplicate logic, TypeScript quality, page consistency, accessibility, responsiveness, loading/error/empty states, API integration, and seat-state correctness.
6. Inspect tests and determine which critical paths are covered. Run safe, non-destructive checks/tests only when the required services and environment are available. Do not run migrations, seeders, resets, or commands that modify user data without permission.
7. Inspect Docker reproducibility, setup documentation, dependency health, configuration safety, and repository hygiene.
8. Verify findings against code and command output. Distinguish confirmed defects from risks, recommendations, and items that could not be verified.

### Required audit report
Return a structured report with:

**A. Executive summary**
- Overall project status: Not started / Early stage / In progress / Near complete / Portfolio ready (choose only with evidence).
- What is working well.
- The most important blockers.

**B. Scorecard**
Score each category from 0–10 and explain the evidence:
- Backend architecture and Laravel practices.
- API design and validation.
- Authentication and authorization.
- Seat holds and concurrency correctness.
- Booking and database integrity.
- Stripe and webhook reliability.
- React/TypeScript architecture.
- UI consistency, responsiveness, and accessibility.
- Reusability and duplication control.
- Automated testing and quality gates.
- Docker and developer setup.
- Documentation and security hygiene.

Do not inflate scores. Mark a category "Not verifiable" rather than guessing when evidence is insufficient.

**C. Findings**
For every finding include:
- Severity: Critical / High / Medium / Low / Informational.
- Exact file path and line/reference when available.
- What is wrong or missing.
- Why it matters and realistic impact.
- Recommended fix.
- Whether it is confirmed or needs verification.

**D. Missing requirements checklist**
List every project requirement as Implemented and verified / Implemented but not verified / Partially implemented / Missing / Not applicable. Include Laravel, Sanctum, Redis holds, concurrency protection, Stripe test webhook, React + TypeScript UI, tests, Docker Compose, and documentation.

**E. Prioritized action plan**
Group recommendations into:
- P0 — security, data-loss, payment, or double-booking risks.
- P1 — core functionality and correctness.
- P2 — maintainability, reuse, UI quality, and test coverage.
- P3 — polish, documentation, and portfolio improvements.

For each action estimate complexity (S/M/L), dependencies, and suggested verification. Do not invent time estimates.

**F. Final verdict**
State honestly whether the project is safe to demo, functionally complete, and portfolio-ready. These are separate judgments. List what must be fixed before presenting it to employers.

### Audit boundaries
- Audit first; do not modify files during the audit.
- Do not claim concurrency safety from code inspection alone if it has not been tested under concurrent requests.
- Do not claim Stripe webhook correctness without checking signature verification and duplicate-event handling.
- Do not claim tests pass unless they were actually executed successfully.
- Do not expose secret values in the report. If a secret appears committed, report its location/type without repeating the value and recommend rotation.
- If the repository is too large to inspect completely, state the exact scope inspected and what remains.
- End by asking whether the user wants a prioritized fix plan or wants you to implement a specific P0/P1 item. Do not automatically start fixing.

## 17. Definition of done

A task is complete only when:
- The requested behavior is implemented in the correct existing architectural layer.
- Existing behavior and API contracts are preserved or intentionally updated.
- Shared code is reused and unnecessary duplication is avoided.
- Validation, authorization, error, loading, and edge cases are handled.
- Relevant automated tests have been added/updated and executed where possible.
- Relevant lint/type/build checks have been executed where available.
- Documentation/configuration is updated when needed.
- The final response accurately reports what was and was not verified.

**Highest-priority invariant:** Never sacrifice security, data integrity, seat-booking correctness, or maintainability for speed or superficial UI polish.
