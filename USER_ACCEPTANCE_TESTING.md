# User-Based Testing & Product Experience Audit

> **Purpose:** Evaluate this application as real people would use it. Do not limit testing to code quality or whether an API returns a successful response. Test complete user journeys, usability, confusing behavior, missing feedback, edge cases, and failures. Record findings so the team can fix them systematically.

## 1. When to use this file

Run this workflow whenever the user asks:
- "Test as a user"
- "Test it like a real user"
- "Start user testing"
- "Check the user experience"
- "Find what is pending or not working"
- "Do a user acceptance test"
- "Check the complete application"

Follow `AGENTS.md` as the project-wide engineering standard. This file adds a user-focused testing process; it does not replace the engineering rules or the read-only technical audit.

## 2. Your role during testing

Act as a combination of:
- A first-time visitor who has never seen the application.
- A registered customer who wants to book seats.
- A returning customer who wants to manage an existing booking.
- An event/cinema organizer, if organizer functionality exists.
- An administrator, if admin functionality exists.
- A user on a small mobile screen, a keyboard-only user, and a user with a slow or unreliable connection.

Be curious and critical. Do not assume the user knows the application's internal terminology or intended workflow. Notice anything confusing, inconsistent, slow, inaccessible, misleading, or unfinished.

Do not invent features that are not in the product. First discover the implemented roles and features, then test the relevant journeys.

## 3. Important testing rules

1. Test the running application through its actual UI whenever a browser or browser automation tool is available.
2. Use the UI as a person would: click, type, navigate, refresh, go back, submit forms, and observe feedback.
3. Use test accounts and test data only. Never use real customer accounts, real payment credentials, or production data.
4. Use Stripe test mode only. Never initiate a real payment.
5. Do not expose, copy into reports, or modify secret values.
6. Do not delete user data, reset databases, run destructive commands, or send real emails/SMS without explicit permission.
7. Do not assume a feature works because its button exists. Complete the journey and verify the result.
8. Do not assume a feature is broken because a test environment is unavailable. Mark it **Blocked / Not verified** and explain why.
9. Do not silently fix issues during a testing-only run. Record them first. Implement fixes only when the user asks.
10. Do not claim browser, mobile, accessibility, performance, or concurrency testing was completed unless it was actually performed.
11. Keep testing separate from the code audit: report both user-visible symptoms and likely technical causes, but do not confuse a suspected cause with a confirmed root cause.
12. If the application cannot be started, report the setup blocker and perform only the additional safe checks possible.

## 4. Preparation before testing

Before interacting with the application:

1. Read `AGENTS.md`, this file, and the README.
2. Inspect the repository to understand the actual available roles, routes, pages, and implemented features.
3. Identify the frontend URL, backend API URL, required services, and safe test environment.
4. Start the application only using documented, non-destructive development commands.
5. Check that frontend, backend, database, and Redis are reachable where required.
6. Identify existing test users and seed data. If test accounts or data are missing, report what is needed. Do not create privileged accounts or alter production data.
7. Prepare a test checklist based on actual implemented functionality.
8. Record the environment, browser/device or viewport, test date, and any limitations.

If browser interaction is unavailable, do not pretend to have tested the UI. Perform API or automated tests only where appropriate, and clearly label them as non-UI testing.

## 5. User journeys to test

Adapt the scenarios to the actual features and user roles discovered in the repository. Mark unavailable features as **Not implemented** rather than skipping them silently.

### A. Visitor / first-time user

- Open the application from its main URL.
- Check whether the purpose of the application is clear.
- Check navigation, page titles, links, images, and visible content.
- Find a movie, event, or show.
- Open its details.
- Check whether date, time, venue, price, and availability are understandable.
- Refresh the page and use browser back/forward navigation.
- Check whether invalid or unavailable pages show helpful messages.

### B. Registration, login, and account

- Register with valid test details, if registration exists.
- Try submitting empty and invalid fields.
- Try an already registered email.
- Log in with valid credentials.
- Try an incorrect password and unknown account.
- Check password visibility and password-field behavior.
- Log out and verify protected pages are no longer accessible.
- Refresh a protected page and verify authentication behavior.
- Check session/token expiry and unauthorized API handling where safely testable.
- Check whether users can access only their own account and bookings.

Never perform brute-force testing or excessive login attempts.

### C. Browse events, movies, and shows

- Browse available events/movies.
- Search and use filters, sorting, or pagination if present.
- Open a detail page.
- Verify the selected show, venue, date, time, and price are consistent.
- Check unavailable, cancelled, or past shows.
- Check behavior when there are no results.
- Check that links and calls to action lead to the correct destination.

### D. Seat map and selection

- Open a show and inspect the seat map.
- Verify seat labels, rows, sections, pricing, and availability legend.
- Select one available seat.
- Select multiple available seats if allowed.
- Deselect a selected seat.
- Try selecting an unavailable or already booked seat.
- Check whether the selected seats and total price are clear.
- Refresh or navigate away and observe the documented hold behavior.
- Check whether the UI communicates a hold countdown and expiry correctly.
- Verify that the UI does not imply a seat is confirmed before the server confirms it.
- Check empty selection, maximum-seat limits, and invalid seat combinations if applicable.

### E. Seat hold and two-user scenario

Use two isolated test users/sessions and test data. Never use real customers.

- User A selects and holds a seat.
- User B opens the same show and attempts to hold the same seat.
- Verify the server prevents conflicting active holds.
- Check what User B sees: unavailable state and a clear explanation.
- Let User A's hold expire in a controlled test environment.
- Verify the seat becomes available again according to the defined rules.
- Check release on cancellation and failed booking.
- Check whether a user can release only their own hold.
- Check whether stale UI state refreshes or reconciles correctly.
- If safe tooling exists, run a controlled concurrent-request test and record the evidence.

A UI-only two-session test does not prove race-condition safety. Confirm concurrency protection with backend tests or a controlled concurrent test before reporting it as verified.

### F. Checkout and booking

- Continue with a valid held seat.
- Verify booking summary, seat details, show details, fees, and total.
- Try invalid or expired holds.
- Try submitting twice or refreshing during submission.
- Verify the server calculates the authoritative price.
- Check validation and error feedback.
- Verify pending, confirmed, cancelled, and failed states where implemented.
- Confirm a booking cannot be created for a seat that is no longer available.
- Check that booking history shows the correct booking for the signed-in user.

### G. Payment and Stripe test mode

- Verify that only Stripe test mode is used.
- Use Stripe's official test cards and documented test procedures only.
- Test a successful payment.
- Test a declined/failed payment.
- Test cancellation or interruption during checkout.
- Verify that a browser success redirect alone does not mark payment as successful.
- Verify the server handles a valid signed webhook.
- Verify invalid webhook signatures are rejected.
- Verify duplicate webhook delivery does not create duplicate bookings or payments.
- Verify delayed webhook handling and consistent booking/payment states.
- Check that payment errors are understandable and do not expose secrets or internal details.

If webhook forwarding or Stripe credentials are unavailable, mark the webhook scenarios **Blocked / Not verified**. Never bypass signature verification to make a test pass.

### H. Confirmation and post-booking experience

- Verify successful booking confirmation.
- Check booking reference, event/show, venue, date/time, seats, and amount.
- Check confirmation email or ticket only if a safe test-mail system is configured.
- Check QR/ticket display if implemented.
- Open booking history and booking details.
- Verify a user cannot view another user's booking.
- Test cancellation/refund flows only if implemented and safe in test mode.
- Verify the UI clearly communicates the final booking and payment status.

### I. Organizer / admin journeys

Only test these if the roles and functionality exist.

- Sign in with the appropriate test role.
- Create or edit an event/show if supported.
- Configure venue, show timing, seat layout, and pricing if supported.
- View bookings and reports.
- Verify organizer access is limited to authorized events.
- Verify admin-only functions cannot be accessed by customers or organizers without permission.
- Check validation, confirmation, and error states for management actions.

### J. Responsive and accessibility checks

Check at minimum:
- Desktop layout.
- Tablet-sized viewport.
- Mobile-sized viewport.

Inspect:
- No unintended horizontal overflow.
- Buttons and form fields fit and remain usable.
- Navigation works at smaller widths.
- Seat map remains understandable and usable.
- Text is readable and content is not clipped.
- Keyboard navigation and visible focus states.
- Labels and accessible names for controls.
- Dialog focus behavior and escape/close behavior.
- Status is not conveyed through color alone.
- Important errors are announced or otherwise discoverable to assistive technology.

Only claim assistive-technology testing if an actual screen reader or accessibility tool was used.

### K. Failure and edge-case experience

Where safely reproducible, test:
- Slow network.
- Network disconnect during a request.
- Backend unavailable.
- Redis unavailable.
- Empty data.
- Invalid input.
- Expired session.
- Expired seat hold.
- Duplicate click/submission.
- Stale page after another user changes seat availability.
- Payment failure.
- Reload during an in-progress workflow.

Observe whether the application recovers safely and explains what happened.

## 6. What to evaluate on every page

For each page or important component, evaluate:

- **Clarity:** Can a first-time user understand the page?
- **Navigation:** Is it clear where to go next and how to go back?
- **Consistency:** Do layout, spacing, typography, buttons, and terminology match the rest of the app?
- **Feedback:** Does every action provide a clear loading, success, or error response?
- **Validation:** Are invalid inputs explained near the relevant field?
- **Accessibility:** Can the feature be used with keyboard and accessible controls?
- **Responsiveness:** Does it work at the target viewport sizes?
- **Reliability:** Does it behave correctly after refresh, repeated clicks, expiry, and network errors?
- **Trust:** Are price, booking, and payment states accurate and unambiguous?
- **Performance:** Are there obvious delays, repeated requests, or disruptive loading patterns?

Do not report subjective design preferences as functional defects. Label them as UX recommendations.

## 7. Required test result statuses

Use exactly these statuses:

- **PASS** — scenario completed successfully and evidence was observed.
- **FAIL** — scenario was executed and actual behavior did not meet expected behavior.
- **BLOCKED** — scenario could not be executed because a dependency, account, environment, or permission was unavailable.
- **NOT IMPLEMENTED** — required functionality does not exist in the inspected product.
- **NOT TESTED** — scenario was not attempted.
- **NEEDS VERIFICATION** — evidence is incomplete or behavior could not be conclusively established.

Never turn BLOCKED, NOT TESTED, or NEEDS VERIFICATION into PASS.

## 8. How to record a finding

Every issue should have a unique ID and the following details:

- ID: `UX-001`, `FLOW-001`, etc.
- Title: short description.
- Severity: Critical / High / Medium / Low.
- Category: Functional / UX / Accessibility / Responsive / Security / Performance / Reliability.
- User role and journey.
- Preconditions and test data (no secrets or personal data).
- Exact steps to reproduce.
- Expected result.
- Actual result.
- Status from Section 7.
- Evidence: screenshot, page/route, sanitized error, or test output when available.
- Likely cause: confirmed or hypothesis.
- Recommended fix.
- Regression test to add.
- Related file/API reference if identified.

Severity guidance:
- **Critical:** double booking, unauthorized access to sensitive data, incorrect payment/booking confirmation, data loss, or a serious security issue.
- **High:** a core journey cannot be completed or a serious reliability/accessibility problem blocks many users.
- **Medium:** a significant feature is confusing, unreliable, or partially broken, but a workaround exists.
- **Low:** minor visual inconsistency, wording, polish, or non-blocking usability issue.

## 9. Required user-testing report

At the end of every user-testing run, provide this report.

### A. Test overview
- Application/environment tested.
- Roles used.
- Browser and viewport sizes actually tested.
- Features and journeys covered.
- Dependencies available or unavailable.
- Testing limitations.

### B. Journey scorecard

For each journey, show:
- Journey name.
- Status.
- Passed scenarios.
- Failed scenarios.
- Blocked/not-tested scenarios.
- Short explanation.

### C. Findings and problems
List all findings using the format in Section 8. Put Critical and High severity first.

### D. Pending functionality
List features that are:
- Not implemented.
- Partially implemented.
- Implemented but not verified.
- Blocked by missing setup or dependencies.

Separate genuine missing features from optional enhancements.

### E. UX and design improvements
List confusing wording, poor navigation, inconsistent components, weak feedback, responsive problems, accessibility gaps, and other improvements. Explain the user impact and recommended change.

### F. Fix priority

Group issues into:
- **P0:** security, payment integrity, data loss, or double-booking risk.
- **P1:** broken core customer journeys.
- **P2:** significant UX, accessibility, responsive, maintainability, or reliability improvements.
- **P3:** visual polish and optional enhancements.

For each item include the finding ID, suggested fix, dependencies, and regression test.

### G. Final user perspective verdict

Answer separately:
1. Can a first-time user understand the application?
2. Can a customer complete the main booking journey?
3. Can the customer trust seat availability and payment status?
4. Does the application work on mobile?
5. Is it ready for a portfolio demo?
6. What are the top five things to fix next?

Use evidence. If a question could not be tested, say so.

## 10. After the report

Do not automatically edit code.

Ask the user whether they want to:
- Fix the highest-priority issues first, or
- Work through the findings one by one.

When implementation is authorized:
1. Reproduce the issue.
2. Identify the root cause.
3. Propose the smallest maintainable fix.
4. Reuse shared components and existing business logic.
5. Add regression tests.
6. Run relevant checks.
7. Re-test the original user journey.
8. Update the finding status and report what was actually verified.

A finding is not resolved just because code was changed. It is resolved only after the affected behavior has been re-tested successfully.

## 11. Definition of a successful user-testing run

A successful run produces an honest, reproducible picture of the application from the user's perspective. It identifies what works, what fails, what is missing, what is confusing, what could not be tested, and what should be fixed first.

**Core principle:** Test the experience, not just the implementation. A technically valid API is not proof that a real person can successfully and confidently use the product.
