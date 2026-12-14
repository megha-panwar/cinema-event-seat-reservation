# User Acceptance Testing & End-to-End Evaluation Report — Biglietti

**Test Date:** 2026-12-14  
**Evaluators:** Senior Software Architect · Senior Laravel/PHP Developer · Senior React/TypeScript Developer · QA Automation Engineer · Real-World Application Tester  
**Standards Applied:** `AGENTS.md`, `USER_ACCEPTANCE_TESTING.md`  
**Mode:** Read-only evaluation (no application source files were modified; temporary UAT DB mutations were restored after testing).

---

## 1. Project Overview & Test Environment

**Biglietti** is a Cinema & Theatre Seat Locking and Reservation platform built with a decoupled Laravel REST API backend and a React + TypeScript single-page frontend.

### Environment & Versions Observed
* **Backend:** PHP `8.5.13`, Laravel `10.50.5`, Sanctum `3.3.3`, Predis `3.8.0`, `stripe/stripe-php` `v23.1.0`, Pest `2.34.0`, PHPUnit `10.5.10`, Laravel Pint `1.20.0` (`http://127.0.0.1:8000/api`)
* **Frontend:** Node `v26.15.0`, React `18.3.1`, TypeScript `5.9.3`, Vite `5.4.21`, Tailwind CSS `3.4.19`, Vitest `2.1.8` (`http://127.0.0.1:5173`)
* **Active Local Data Drivers:** SQLite (`backend/database/database.sqlite`, 11/11 migrations ran, 8 seeded events, 480 seats) + `SEAT_LOCK_DRIVER=cache` (`file` store)
* **Browser & Viewports Tested:** Headless Google Chrome (Playwright `1.66.0`) at Desktop (`1280×800`), Tablet (`768×1024`), and Mobile (`375×812`)
* **Unavailable Dependencies (Limitations):** `docker` and `redis-server` are not installed on this Windows host, and no Stripe test account/API keys are configured. Therefore, live Docker Compose orchestration, live Redis Lua execution, MySQL `8.0` row locking, and real Stripe Checkout/CLI webhook forwarding could not be executed locally and are marked **BLOCKED**.

---

## 2. Discovered Pages, Routes, APIs & User Roles

### User Roles Discovered
* **Visitor (Unauthenticated):** Can browse active events and view live seat maps.
* **Customer (Authenticated via Sanctum Bearer Token):** Can register, log in/out, acquire/release seat holds (max 6 per event), create pending bookings, trigger local simulated payment, and view their own bookings.
* **Organizer / Admin Roles:** **NOT IMPLEMENTED** (no role column, admin UI, or event-management endpoints).

### Frontend Views (`App.tsx` State-Driven SPA)
| View / Modal | Component | Purpose |
| :--- | :--- | :--- |
| Showtimes Browser (Default) | `ShowtimesBrowser.tsx` | Displays venue banner, auditorium filter, date tabs, and grouped movie showtimes. |
| Auditorium & Checkout View | `AuditoriumMap.tsx` + `TicketStub.tsx` | 6×10 seat floorplan (Silver/Gold/Platinum), live 10m hold countdown, fee summary, pending checkout, and confirmed pass. |
| Auth Modal | `AuthModal.tsx` | Sign In / Create Account dialog + 2 demo quick-login buttons (`Aarav Rawat`, `Priya Bisht`). |
| My Bookings & Tickets Modal | `MyTicketsModal.tsx` | Lists authenticated user's booking history with status badges and seat chips. |

### Backend API Endpoints (`routes/api.php`)
| Method | Endpoint | Auth / Rate Limit | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (`10/min`) | Register guest and return user + Sanctum token. |
| `POST` | `/api/auth/login` | Public (`10/min`) | Authenticate guest and return user + Sanctum token. |
| `POST` | `/api/auth/logout` | Sanctum | Revoke current access token. |
| `GET` | `/api/auth/user` | Sanctum | Return authenticated user profile. |
| `GET` | `/api/events` | Public | Paginated active shows with live available seat counts. |
| `GET` | `/api/events/{event}/seats` | Optional Sanctum | Event seat map overlaid with `available`, `held_by_me`, `held_by_other`, `booked`. |
| `POST` | `/api/events/{event}/holds` | Sanctum (`30/min`) | Atomically lock 1–6 seats. |
| `DELETE` | `/api/events/{event}/holds` | Sanctum (`30/min`) | Release specified or all user holds for event. |
| `GET` | `/api/bookings` | Sanctum | Paginated booking history for authenticated user. |
| `POST` | `/api/events/{event}/bookings` | Sanctum (`30/min`) | Create pending booking from active holds with server-computed totals. |
| `GET` | `/api/bookings/{booking}` | Sanctum (`BookingPolicy::view`) | View single booking (`403` for other users). |
| `POST` | `/api/bookings/{booking}/simulate-payment` | Sanctum (`local`/`testing` only) | Local demo trigger calling `BookingService::confirmByPaymentIntent()`. |
| `POST` | `/api/webhooks/stripe` | `Stripe-Signature` (`120/min`) | Verified (`Stripe\Webhook::constructEvent`), event-ID deduplicated webhook handler. |

---

## 3. User Journey Scorecard

| Journey | Status | Passed | Failed | Blocked / Not Implemented | Summary |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **A. Visitor / First-Time User** | **FAIL** | 1 | 2 | 0 | Landing page is clear, but no URL routing exists (reloading seat map returns to showtimes, Back button doesn't work, unknown URLs render home). |
| **B. Registration, Login & Account** | **PASS** | 7 | 0 | 0 | Duplicate email (`422`), invalid credentials (`422`), valid signup/login, reload persistence, corrupted-token cleanup, and `401` unauthenticated API protection all work. |
| **C. Browse Events & Shows** | **FAIL** | 1 | 1 | 1 (Search/Sort) | Filters work, but past showtimes (Dec 9–10 on Dec 14) remain bookable and UTC seeder times render shifted by +5:30 IST (`11:45 pm`, `03:00 am`). Search/sort not implemented. |
| **D. Seat Map & Selection** | **FAIL** | 3 | 1 | 0 | Booked seats disabled, 6-seat max enforced (`422`), reload hold persistence confirmed (`d2HoldRestored: true`). However, **signing out does not release active holds**. |
| **E. Seat Hold & Two-User Contention** | **PASS (Local Cache)** / **BLOCKED (Live Redis)** | 2 | 0 | 1 (Live Redis) | Two-user UI collision (`409` alert) and simultaneous `Promise.all` API race (`[201, 409]`) passed under `CacheSeatLockDriver`. Live Redis daemon blocked locally. |
| **F. Checkout & Booking** | **PASS** | 3 | 0 | 0 | Server-computed totals (`₹180 + ₹25 = ₹205`), pending booking idempotency, and `BookingPolicy` (`403`) verified via Playwright + Pest. No user-facing cancel button on pending booking. |
| **G. Payment & Stripe Test Mode** | **BLOCKED / PARTIAL** | 2 (API/Sim) | 0 | 4 (Real Stripe) | Signature verification (`400` invalid), `evt_*` deduplication, and `simulate-payment` pass. Real Stripe `PaymentIntent` creation, Stripe Elements card UI, declined card UI, and Stripe CLI forwarding are not implemented/blocked. |
| **H. Post-Booking Experience** | **PASS (Partial)** | 2 | 0 | 3 (Email/QR/Refund) | `CONFIRMED PASS` card and `My Bookings & Tickets` (`BGL-YNAINE`) work. Email confirmation, QR pass, and cancellation/refund are not implemented. |
| **I. Organizer / Admin Journeys** | **NOT IMPLEMENTED** | 0 | 0 | All | No organizer/admin role, dashboard, or CRUD exists. |
| **J. Responsive & Accessibility** | **PASS (With UX Gaps)** | 4 | 0 | 1 (Screen reader) | Zero page-level overflow at `1280px`, `768px`, `375px`; modals fit mobile and close on `Escape`; keyboard `Tab`/`Enter` seat selection works. Mobile seat map scrolls inside card (`309px` vs `473px`). |
| **K. Failure & Edge-Case Recovery** | **PASS** | 2 | 0 | 1 (Live Redis outage) | Backend-offline `/api/events` abort triggers `role="alert"` + working `Retry` button; Redis outage `503` verified via mocked Pest test. |

---

## 4. Passed & Failed Automated / Manual Test Cases

### Passed Automated Suites (Verified During Audit)
* **Backend Pest/PHPUnit (`php artisan test`):** `3 deprecated, 18 passed` (`91` assertions, `4.12s`) — covers Sanctum auth, seat overlay states, batch atomicity, `409` collisions, owner-checked release, Carbon TTL expiry, pending booking reuse/expiry, `Stripe\Webhook` signature rejection, `stripe_events` deduplication, `payment_intent.payment_failed` release, `BookingPolicy` `403`, `bookings:expire-stale`, mocked Redis `503`, and `CacheSeatLockDriver`. *(Note: 3 PHP 8.5 deprecation notices in Laravel 10/PHPUnit 10 vendor/config.)*
* **Frontend Vitest (`npm.cmd test`):** `5 passed (5)` in `BoxOffice.test.tsx` (`ShowtimesBrowser` loading/error/empty/select, `AuditoriumMap` dynamic tiers & accessible labels, `TicketStub` fee math, `AuthModal` dialog & error reset).
* **Playwright E2E Cases Passed:**
  * `UAT-A1`: Landing page clarity & showtimes loaded (`showButtonsCount: 4`).
  * `UAT-B1..B7`: Duplicate email validation, masked password input, registration, logout + `401` API check, invalid password feedback, reload session persistence, corrupt token auto-cleanup.
  * `UAT-D1`, `UAT-D2` (verified in `uat_extra.mjs` with async wait): Booked seat disabled, 6-seat max limit (`422` alert), server hold persisted across reload & re-entry.
  * `UAT-E1`: Two-user `409` conflict alert + simultaneous `Promise.all` race (`[201, 409]`).
  * `UAT-FGH` (verified in `uat_extra.mjs` with async wait): Pending checkout (`₹205`), simulated payment confirmation (`BGL-YNAINE`), `My Tickets` display, `Escape` modal close, `403` cross-user isolation.
  * `UAT-J`: Desktop (`1280×800`), Tablet (`768×1024`), Mobile (`375×812`) zero document overflow, modal mobile fit (`true`), keyboard `Tab`/`Enter` seat hold (`Seat A02` -> `Seat A03`).
  * `UAT-K1`: Aborted `/api/events` shows error banner + `Retry` button recovers showtimes list.

### Failed / Needs-Review UAT Cases
* `UAT-A2` (**FAIL**): Opening a showtime does not change URL (`http://127.0.0.1:5173/`); reload drops user back to Showtimes; browser Back does not return to Showtimes.
* `UAT-A3` (**FAIL**): Visiting `/nonexistent-route` silently renders the Showtimes list instead of a 404/helpful message.
* `UAT-C1` (**FAIL**): Past dates (`WED 09 Dec`, `THU 10 Dec` on `2026-12-14`) remain selectable, and UTC seeder times render shifted by +5:30 IST (`05:00 pm`, `11:45 pm`, `03:00 am`).
* `UAT-D3` (**NEEDS VERIFICATION / UX DEFECT**): Signing out while holding seat `A01` leaves `A01` locked (`held by other`) for up to 10 minutes.

---

## 5. Findings and Problems (Ordered by Severity)

### High Severity

* **ID:** `FLOW-001` — **Real Stripe Checkout (`PaymentIntent` Creation & Card UI) Not Implemented**
  * **Severity:** High | **Category:** Functional / Payment Integration
  * **Role & Journey:** Customer · G. Payment and Stripe test mode
  * **Preconditions:** Active pending booking (`BGL-*`)
  * **Steps to Reproduce:** Hold a seat -> click `Proceed to Pay →` -> inspect payment controls in `TicketStub`.
  * **Expected Result:** User can pay via Stripe test mode (Stripe Elements test card `4242...`) or cancel/handle declined payment, working in any environment.
  * **Actual Result:** UI only exposes `Pay ₹... (Test Stripe Webhook)` calling `POST /api/bookings/{booking}/simulate-payment`, which is hardcoded to abort with `403` outside `local`/`testing` and generates synthetic `pi_test_*` IDs without calling Stripe API.
  * **Status:** **NOT IMPLEMENTED** (checkout SDK) / **BLOCKED** (requires Stripe test account).
  * **Evidence:** Observed button text `Pay ₹205 (Test Stripe Webhook)` in Playwright `UAT-FGH`; `BookingService.php:123` (`'pi_test_'.strtolower(...)`); `BookingController.php:66` (`abort_unless(app()->environment(['local', 'testing']), 403, ...)`).
  * **Likely Cause:** Confirmed — deferred until Stripe test account setup.
  * **Recommended Fix:** Add `STRIPE_SECRET` + `VITE_STRIPE_PUBLISHABLE_KEY`, create real `PaymentIntent` via `\Stripe\PaymentIntent::create()` on checkout, integrate Stripe Elements `<PaymentElement>`, and test `4242...` success + declined test cards via `stripe listen`.
  * **Regression Test:** Feature test mocking/verifying PaymentIntent creation + Playwright test with Stripe test card.
  * **Related Files:** `backend/app/Services/BookingService.php`, `backend/app/Http/Controllers/Api/BookingController.php`, `frontend/src/components/TicketStub.tsx`.

* **ID:** `FLOW-002` — **Past Showtimes Remain Bookable & UTC Seeder Times Render Shifted to Late Night (`11:45 PM` / `03:00 AM`)**
  * **Severity:** High | **Category:** Functional / UX / Data Integrity
  * **Role & Journey:** Visitor / Customer · C. Browse events, movies, and shows
  * **Preconditions:** Seeded database from `2026-12-09` evaluated on `2026-12-14` in `Asia/Kolkata` (`+05:30`).
  * **Steps to Reproduce:** Open `http://127.0.0.1:5173`, inspect date tabs and showtime labels, click a showtime from `09 Dec`.
  * **Expected Result:** Past showtimes (`starts_at < now()`) are hidden or clearly marked `Show Ended` and non-bookable; showtimes seeded for `11:30`, `18:15`, `21:30` in Dehradun (`IST`) display `11:30 am`, `06:15 pm`, `09:30 pm`.
  * **Actual Result:** Date tabs show `WED 09 Dec` and `THU 10 Dec` (5 days old), showtimes render as `05:00 pm`, `11:45 pm`, `05:30 pm`, `08:15 pm` (plus `03:00 am` on Dec 10), and all seats are still selectable and bookable.
  * **Status:** **FAIL**
  * **Evidence:** Playwright `UAT-C1` output (`dateTabs: ["WED 09 Dec", "THU 10 Dec"]`, `firstDateShowtimes: ["05:00 pm Audi 1 · 54 seats", "11:45 pm Audi 1 · 51 seats", ...]`); `backend/config/app.php:72` (`'timezone' => 'UTC'`); `DatabaseSeeder.php:46,60,74`; `EventController.php:23` (only filters `where('status', 'active')`).
  * **Likely Cause:** Confirmed — `DatabaseSeeder` sets `setTime(11, 30)` in UTC (`config/app.php`), browser formats in IST (`+05:30`), and `EventController::index()` + `SeatHoldController`/`BookingService` do not guard `starts_at > now()`.
  * **Recommended Fix:** Seed `starts_at` explicitly in `Asia/Kolkata` converted to UTC (`->timezone('UTC')`), filter `where('starts_at', '>', now())` (or return `is_past` flag and disable booking past shows server-side).
  * **Regression Test:** Pest test asserting `POST /holds` / `POST /bookings` rejects past events (`422`/`409`) and `GET /events` excludes or marks past shows.
  * **Related Files:** `backend/database/seeders/DatabaseSeeder.php`, `backend/app/Http/Controllers/Api/EventController.php`, `backend/app/Services/SeatLock/SeatLockService.php`.

### Medium Severity

* **ID:** `FLOW-003` — **Missing URL Routing (Reload & Browser Back Lose Seat Map; Unknown URLs Silently Load Home)**
  * **Severity:** Medium | **Category:** UX / Navigation
  * **Role & Journey:** Visitor / Customer · A. Visitor
  * **Preconditions:** Browser open on Showtimes page.
  * **Steps to Reproduce:** Click any showtime -> observe URL -> reload page (`F5`) -> navigate to `/nonexistent-route`.
  * **Expected Result:** URL updates (e.g., `/events/1`), reload keeps user on the showtime seat map, browser Back returns to showtimes, and unknown paths display a clear `404 Not Found` view with a link back to Showtimes.
  * **Actual Result:** URL remains `http://127.0.0.1:5173/`, reload drops back to Showtimes, browser Back exits the app/previous history entry, and `/nonexistent-route` renders the Showtimes list.
  * **Status:** **FAIL**
  * **Evidence:** Playwright `UAT-A2` (`urlOnSeatMap: "http://127.0.0.1:5173/"`, `backOnShowtimesAfterReload: true`) and `UAT-A3` (`invalidRouteHeading: "Biglietti Cinema · Rajpur Road"`).
  * **Likely Cause:** Confirmed — `useBoxOffice` tracks `selectedEventId` in React state (`useState<number | null>(null)`) with no router (`react-router-dom` or `window.history` hash/path sync).
  * **Recommended Fix:** Sync `selectedEventId` with URL path/query (`/shows/:id` or `?show=:id`) via lightweight history listener or `react-router-dom` and render a dedicated 404 state for unmatched paths.
  * **Regression Test:** Vitest / Playwright test checking URL update, reload retention, Back navigation, and 404 fallback.
  * **Related Files:** `frontend/src/App.tsx`, `frontend/src/hooks/useBoxOffice.ts`.

* **ID:** `FLOW-004` — **Signing Out Leaves User's Seat Holds Locked & No Explicit Cancel Action on Pending Booking**
  * **Severity:** Medium | **Category:** Functional / UX
  * **Role & Journey:** Customer · D. Seat Map / F. Checkout
  * **Preconditions:** Signed-in user holds `A01` (or creates a `pending` booking).
  * **Steps to Reproduce:** Select `A01` -> click `Sign out` -> observe `A01` state. Also click `Proceed to Pay →` -> look for a "Cancel Pending Payment" action.
  * **Expected Result:** Signing out warns or releases active unconfirmed holds; pending checkout offers an explicit "Cancel / Modify Seats" button that marks the pending booking expired/cancelled and releases holds.
  * **Actual Result:** After `Sign out`, `A01` remains locked (`Seat A01, Silver, held by other`) for the full 10-minute TTL; during `Pending Payment`, there is no cancel button on the checkout card (only `Release all` above in the selection list).
  * **Status:** **FAIL**
  * **Evidence:** Playwright `UAT-D3` (`stateAfterLogout: "Seat A01, Silver, held by other"`).
  * **Likely Cause:** Confirmed — `AuthController::logout()` only deletes the Sanctum token without releasing user holds, and `TicketStub.tsx` has no cancel handler for `pendingBooking`.
  * **Recommended Fix:** On explicit logout, optionally release active non-confirmed holds (or prompt user), and add a "Cancel Reservation" button during `Pending Payment` calling a `DELETE /api/bookings/{booking}` endpoint.
  * **Regression Test:** Pest test for cancelling a pending booking + Playwright test verifying seat becomes `available` on cancel/logout.
  * **Related Files:** `backend/app/Http/Controllers/Api/AuthController.php`, `frontend/src/components/TicketStub.tsx`, `frontend/src/hooks/useAuth.ts`.

* **ID:** `DATA-001` — **Delayed Webhook After Hold Expiry Can Confirm a Seat Currently Held by Another Guest + Scheduler Not Running in Docker**
  * **Severity:** Medium | **Category:** Reliability / Data Integrity
  * **Role & Journey:** System / Two-User · E. Seat hold / G. Webhook
  * **Preconditions:** User A creates pending booking, lets 10m hold expire, User B holds the same seat (before booking), then User A's `payment_intent.succeeded` webhook arrives.
  * **Steps to Reproduce:** Code & architecture trace of `BookingService::confirmByPaymentIntent()`, `EventController::index()`, and `docker-compose.yml`.
  * **Expected Result:** `bookings:expire-stale` runs continuously in Docker; if a late webhook confirms a seat, any competing user hold on that seat is cleared; DB has durable protection against duplicate confirmed `booking_seats`.
  * **Actual Result:** `docker-compose.yml` has no scheduler container executing `php artisan schedule:run`, so `bookings:expire-stale` never runs automatically in Docker. In `confirmByPaymentIntent()`, `safeReleaseBookingSeats()` only releases `$booking->user_id`'s holds—if User B held the seat after expiry, User B's stale cache/Redis key remains until TTL (though `EventController::seats` masks it behind `booked`). Additionally, `booking_seats` only enforces `unique(['booking_id', 'seat_id'])`, relying on `Seat.status` + `lockForUpdate()`.
  * **Status:** **NEEDS VERIFICATION**
  * **Evidence:** `backend/app/Services/BookingService.php:154-230`, `docker-compose.yml`, `2026_01_01_000004_create_booking_seats_table.php:18`.
  * **Likely Cause:** Confirmed by code inspection.
  * **Recommended Fix:** Add a lightweight scheduler service (or `supervisord`/cron) in `docker-compose.yml`, clear holds for all owners on newly confirmed seats (or reject `Expired -> Confirmed` when another user actively holds the seat), and evaluate a DB-level confirmed-seat uniqueness table/column.
  * **Regression Test:** Pest test where User B acquires a hold after User A's hold expires and a delayed webhook arrives.
  * **Related Files:** `backend/app/Services/BookingService.php`, `docker-compose.yml`, `backend/database/migrations/2026_01_01_000004_create_booking_seats_table.php`.

* **ID:** `INFRA-001` — **Live Redis Lua Locking & MySQL Concurrency Blocked From Local Verification**
  * **Severity:** Medium | **Category:** Reliability / QA Coverage
  * **Role & Journey:** System · E. Concurrency / K. Infrastructure
  * **Preconditions:** Local Windows host without Docker or `redis-server`.
  * **Steps to Reproduce:** Check `docker --version`, `where.exe redis-server`, and `phpunit.xml`.
  * **Expected Result:** `RedisSeatLockDriver` Lua scripts (`ACQUIRE_LUA`, `RELEASE_LUA`) and MySQL `lockForUpdate()` tested under live concurrent requests.
  * **Actual Result:** Local `php artisan test` runs `ArraySeatLockDriver` + `:memory:` SQLite, and local UAT ran `CacheSeatLockDriver` + file SQLite. Live Redis Lua execution and MySQL transactions could not be executed locally.
  * **Status:** **BLOCKED**
  * **Evidence:** `phpunit.xml:24-29`; command output `docker` / `redis-server` not found.
  * **Likely Cause:** Missing local Docker/Redis services.
  * **Recommended Fix:** Run `.github/workflows/ci.yml` on GitHub Actions (which spins up `redis:7-alpine`) or run `docker compose up` in an environment with Docker Desktop to verify `RedisSeatLockDriver` + MySQL `8.0`.
  * **Regression Test:** Multi-process concurrent hold/booking stress test against live Redis + MySQL.
  * **Related Files:** `backend/app/Services/SeatLock/RedisSeatLockDriver.php`, `.github/workflows/ci.yml`, `docker-compose.yml`.

### Low Severity

* **ID:** `UX-001` — **Mobile Seat Map Scrolls Internally Without Hint (`309px` Container vs `473px` Grid)**
  * **Severity:** Low | **Category:** Responsive / UX
  * **Role & Journey:** Mobile Customer (`375×812`) · J. Responsive
  * **Preconditions:** Viewport set to `375×812`, showtime open.
  * **Steps to Reproduce:** Open any showtime on mobile and inspect seat grid width.
  * **Expected Result:** Entire auditorium or clear horizontal scroll cue ("Swipe to view seats 07–10") is immediately obvious.
  * **Actual Result:** Page has no document overflow (`375 === 375`), but `.overflow-x-auto` wrapper clips seats `07–10` (`clientWidth: 309`, `scrollWidth: 473`) with no visible scroll cue on iOS/mobile where scrollbars auto-hide.
  * **Status:** **PASS (UX Improvement)**
  * **Evidence:** Playwright `uat_extra.mjs` (`mobileSeatGridMetrics: { clientWidth: 309, scrollWidth: 473 }`).
  * **Recommended Fix:** Add a subtle mobile-only `"← Swipe auditorium →"` hint and/or reduce seat button size slightly on `<480px` (`w-7 h-7`) so more of the row fits at once.
  * **Related Files:** `frontend/src/components/AuditoriumMap.tsx`, `frontend/src/components/SeatButton.tsx`.

* **ID:** `A11Y-001` — **Modal Lacks Focus Trap & Trigger Focus Restoration; Hardcoded 10-Minute Copy in TicketStub**
  * **Severity:** Low | **Category:** Accessibility / UX
  * **Role & Journey:** Keyboard-Only User · J. Accessibility
  * **Preconditions:** Modal open (`AuthModal` or `MyTicketsModal`).
  * **Steps to Reproduce:** Press `Tab` repeatedly inside an open modal, then press `Escape`.
  * **Expected Result:** Focus stays trapped inside the dialog while open and returns to the button that opened it on close; countdown description reflects `holdTtlSeconds`.
  * **Actual Result:** `Escape`, `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` work, but `Tab` can move behind the backdrop, focus is not restored on close, and `TicketStub.tsx` hardcodes `"lock them for 10 minutes"` instead of using `holdTtlSeconds`.
  * **Status:** **NEEDS VERIFICATION** (no screen reader tool used; observed via code inspection).
  * **Recommended Fix:** Add focus-trap + previous-`activeElement` restoration to `Modal.tsx` and format `holdTtlSeconds / 60` dynamically in `TicketStub.tsx`.
  * **Related Files:** `frontend/src/components/ui/Modal.tsx`, `frontend/src/components/TicketStub.tsx`.

* **ID:** `UX-002` — **Missing Password Visibility Toggle & Showtimes Search/Sort Controls**
  * **Severity:** Low | **Category:** UX
  * **Role & Journey:** Visitor / Customer · B. Auth / C. Browse
  * **Evidence:** Playwright `UAT-B2` (`hasPasswordVisibilityToggle: false`), `UAT-C1` (`hasSearchInput: false`).
  * **Recommended Fix:** Add a `Show`/`Hide` password toggle button with `aria-label` in `AuthModal.tsx` and a movie title/language search input in `ShowtimesBrowser.tsx`.

---

## 6. Pending & Missing Functionality

| Feature | Classification | Notes |
| :--- | :--- | :--- |
| Real Stripe `PaymentIntent` creation + Stripe Elements UI + test card flow | **Not Implemented** (Pending Stripe account) | Required by `AGENTS.md` §1, §9 for real test-mode payment flow. |
| Booking cancellation / refund flow | **Not Implemented** | Optional enhancement unless cancellations are required. |
| Email ticket confirmation & QR code admission pass | **Not Implemented** | Optional portfolio enhancement. |
| Organizer / Admin show & seat-layout management | **Not Implemented** | Optional unless organizer role is added. |
| Live Redis Lua & MySQL concurrency execution | **Implemented, Blocked Locally** | Code exists in `RedisSeatLockDriver` + MySQL migrations; needs Docker/Redis host or CI run. |
| WebSocket real-time seat updates | **Not Implemented** | Uses `2.5s` polling (`useBoxOffice.ts`); acceptable for demo, upgradeable to Reverb/Echo. |
| Automated hold-expiry browser countdown test | **Implemented, Not Tested in Browser** | Tested via Carbon in Pest (`SeatLockConcurrencyTest`), not waited 10m in browser UAT. |

---

## 7. Backend, API, Security & Data-Integrity Summary

* **Strengths:**
  * Server computes all seat prices and fees; client totals are never trusted.
  * `BookingPolicy` enforces `403` across users (`UAT-FGH` confirmed).
  * Sanctum token expiration is configured (`1440` min), auth/seat-write routes have rate limits, `StripeWebhookController` uses official `Stripe\Webhook::constructEvent()` + `stripe_events` deduplication, and `RedisSeatLockDriver` catches outages cleanly (`503`).
* **Remaining Gaps:**
  * `EventController::index()` and seat-hold/booking flows do not reject past `starts_at` events (`FLOW-002`).
  * `DatabaseSeeder` creates showtimes using UTC instead of `Asia/Kolkata` (`FLOW-002`).
  * `docker-compose.yml` has no scheduler process running `bookings:expire-stale` (`DATA-001`).
  * `Logout` does not release active holds (`FLOW-004`).
  * `booking_seats` has no DB-level uniqueness guard preventing two confirmed bookings on one physical seat independent of `Seat.status` (`DATA-001`).

---

## 8. Missing Automated Tests

1. **Live Redis concurrency test (stress test):** Simultaneous parallel HTTP/worker requests against `SEAT_LOCK_DRIVER=redis` + MySQL `8.0` (beyond single-process `ArraySeatLockDriver` / `CacheSeatLockDriver` tests).
2. **Delayed Stripe webhook vs competing hold test:** Scenario where User A's hold expires, User B acquires hold, and User A's `payment_intent.succeeded` arrives late.
3. **Past-show rejection test:** Verifying `GET /api/events` and `POST /api/events/{event}/holds` behavior for past `starts_at` timestamps.
4. **Auth rate-limiting (`429`) test:** Feature test verifying `throttle:auth` and `throttle:seat-writes`.
5. **Frontend hook & expiry tests:** Unit tests for `useCountdown` expiry callback (`onExpire`), `useAuth` `401` reset, and `MyTicketsModal` status badges (`confirmed`, `pending`, `failed`, `expired`).
6. **Persistent Playwright E2E suite in repo:** Currently Playwright verification scripts only exist in agent scratch, not committed under `frontend/e2e/` or CI.

---

## 9. Prioritized Fix Roadmap (P0 → P3)

### P0 — Payment Integrity, Data Correctness & Concurrency
1. **`FLOW-001` — Real Stripe Test-Mode `PaymentIntent` + Stripe Elements:** Wire `STRIPE_SECRET`, `\Stripe\PaymentIntent::create()`, and Stripe Elements test-card flow once Stripe test account is ready. *Dependency:* Stripe test account. *Regression test:* Feature test + Playwright test with `4242...` and declined card.
2. **`DATA-001` — Delayed Webhook / Competing Hold Reconciliation & Docker Scheduler:** Clear competing holds or guard `Expired -> Confirmed` when another user holds the seat; add scheduler container in `docker-compose.yml` for `bookings:expire-stale`. *Regression test:* Pest test for expired-hold + competing-hold + late-webhook race.
3. **`INFRA-001` — Live Redis + MySQL Concurrency Verification:** Execute CI (`redis:7-alpine`) or local Docker Compose + concurrent hold stress test.

### P1 — Broken / Confusing Core Customer Journeys
4. **`FLOW-002` — Fix UTC Seeder Timezone Offset & Past-Show Guard:** Seed Dehradun shows in `Asia/Kolkata` -> UTC, hide/disable past `starts_at` shows in API and UI. *Regression test:* Pest + Vitest tests for timezone & past-show rejection.
5. **`FLOW-003` — Add URL Routing & 404 Handling:** Sync selected showtime with URL path/query (`/shows/:id`) so refresh & browser Back/Forward work, and show a 404 screen for unknown paths. *Regression test:* Playwright reload & Back/Forward test.
6. **`FLOW-004` — Cancel Pending Reservation & Release Holds on Sign-Out:** Add `DELETE /api/bookings/{booking}` for pending reservations and release unconfirmed holds on explicit logout. *Regression test:* Pest + Playwright tests.

### P2 — UX, Accessibility & Test Coverage
7. **`A11Y-001` — Modal Focus Trap & Dynamic Hold Copy:** Trap `Tab` focus inside `Modal.tsx`, restore focus on close, and format `holdTtlSeconds` dynamically in `TicketStub.tsx`.
8. **`UX-001` — Mobile Seat-Grid Scroll Cue / Compact Sizing:** Add swipe hint or tighter mobile seat sizing on `<480px`.
9. **Add Missing Automated Tests:** Commit Playwright E2E suite, Vitest tests for `useCountdown`/`MyTicketsModal`, and Pest rate-limit/past-show tests.

### P3 — Polish & Portfolio Enhancements
10. **`UX-002` — Search Bar, Password Toggle & Post-Booking Extras:** Add movie search input in `ShowtimesBrowser`, password visibility toggle in `AuthModal`, and optional QR ticket pass / email preview via Mailpit.

---

## 10. Final Project Readiness Assessment

1. **Can a first-time user understand the application?** **Yes.** The cinema branding, showtime cards, floorplan legend, and admission stub are clean and intuitive—except for the shifted UTC showtimes (`11:45 pm` / `03:00 am`) and past-date tabs (`FLOW-002`).
2. **Can a customer complete the main booking journey?** **Yes (in local demo mode).** Registration, login, multi-seat locking, collision handling, pending booking, simulated payment confirmation, and viewing tickets in `My Tickets` all work end-to-end. Real Stripe card checkout is **Not Implemented** (`FLOW-001`).
3. **Can the customer trust seat availability and payment status?** **Mostly Yes, with two caveats:** Two-user contention and server-side pricing work cleanly under local cache and Pest `array` tests, and `Stripe\Webhook` + `stripe_events` deduplication are in place; however, live Redis Lua execution is **Blocked** locally (`INFRA-001`), past shows remain bookable (`FLOW-002`), and signing out leaves holds locked (`FLOW-004`).
4. **Does the application work on mobile?** **Yes, with minor UX friction.** Zero horizontal document overflow at `375×812` and modals fit cleanly, though the seat map relies on inner horizontal scrolling without a swipe cue (`UX-001`).
5. **Is it ready for a portfolio demo?** **Ready for a controlled local demo, NOT yet production/Stripe-ready.** Fixing `FLOW-002` (timezone/past shows), `FLOW-003` (URL routing), `FLOW-004` (cancel pending/logout release), and wiring real Stripe test mode (`FLOW-001`) will bring it to full portfolio-grade polish.
6. **Top Five Things to Fix Next:**
   1. Fix UTC seeder timezone (`Asia/Kolkata` -> UTC) and prevent booking past showtimes (`FLOW-002`).
   2. Add URL routing (`/shows/:id`) + 404 handling (`FLOW-003`).
   3. Wire real Stripe test-mode `PaymentIntent` + Stripe Elements (`FLOW-001`).
   4. Add pending-booking cancellation & hold release on sign-out (`FLOW-004`).
   5. Run & verify full stack under Docker Compose with live Redis `7` + MySQL `8` (`INFRA-001`, `DATA-001`).

---

## 11. Resolution & Re-Verification Log (2026-12-14)

Following approval of this report, all non-Stripe defects and missing UX/data-integrity items were implemented and re-verified:

| Finding ID | New Status | Implemented Fix & Verification Evidence |
| :--- | :--- | :--- |
| **`FLOW-002`** | **RESOLVED & VERIFIED** | `DatabaseSeeder` now seeds upcoming shows in `Asia/Kolkata` converted to UTC; `EventController::index` filters `starts_at > now()`; `SeatLockService::acquire` & `BookingService::createPending` reject past shows (`422`); frontend `formatters.ts` pins `timeZone: 'Asia/Kolkata'`. Verified via Pest (`23 passed`) and Playwright (`11:30 am`, `06:15 pm`, `09:30 pm` on `TOMORROW` tab). |
| **`FLOW-003`** | **RESOLVED & VERIFIED** | `useBoxOffice` syncs URL routes (`/`, `/shows/:id`) with `history.pushState` / `popstate`, and `App.tsx` renders a `404 · NOT FOUND` view for unknown routes. Verified in Playwright across reload, `goBack()`, and `/unknown-page`. |
| **`FLOW-004`** | **RESOLVED & VERIFIED** | Added `DELETE /api/bookings/{booking}` (`BookingStatus::Cancelled`, `BookingPolicy::cancel`), `"Cancel Reservation"` in `TicketStub` & `MyTicketsModal`, and `SeatLockService::releaseAllForUser()` in `AuthController::logout()`. Verified via Pest (`403` + cancel + logout release) and Playwright E2E. |
| **`DATA-001`** | **RESOLVED & VERIFIED (App Logic)** | Added `SeatLockDriver::forceClearBatch()` / `SeatLockService::forceClear()` so delayed webhook confirmations evict competing expired-hold keys, and added a `scheduler` service in `docker-compose.yml` running `php artisan schedule:run`. Delayed-webhook eviction verified in Pest (`BookingAndStripeWebhookTest`); Docker `scheduler` container awaits a Docker host. |
| **`A11Y-001`** | **RESOLVED & VERIFIED** | Added `Tab`/`Shift+Tab` focus trap and focus restoration in `Modal.tsx`, plus dynamic `holdTtlSeconds` copy in `TicketStub.tsx`. Verified via Playwright (`12` consecutive `Tab` presses trapped inside dialog). |
| **`UX-001` & `UX-002`** | **RESOLVED & VERIFIED** | Added movie search + `"Clear filters"` in `ShowtimesBrowser.tsx`, `"Show password"` / `"Hide password"` toggle in `AuthModal.tsx`, and mobile `"← Swipe auditorium to view all seats →"` cue in `AuditoriumMap.tsx`. Verified via Vitest (`6/6`) and Playwright E2E (`375×812` & `1280×800`). |
| **`FLOW-001`** | **PENDING (Deferred by User)** | Real Stripe `PaymentIntent` creation + Stripe Elements test-card flow remains deferred until Stripe test account setup. |
| **`INFRA-001`** | **BLOCKED Locally** | Docker and `redis-server` are not installed on this Windows machine; live Redis Lua + MySQL `8.0` verification runs in GitHub Actions CI or Docker Desktop. |

### Post-Fix Verification Totals
* **Laravel Pint:** `92 files` passed (`exit 0`)
* **Backend Pest Suite:** `3 deprecated, 23 passed` (`123 assertions`, `exit 0`)
* **Frontend Vitest:** `6/6` passed (`exit 0`)
* **TypeScript & Vite Build:** `tsc --noEmit` & `vite build` passed (`46 modules`, `exit 0`)
* **Playwright E2E Regression:** Passed (`{"ok":true,"confirmedRef":"BGL-HCMFQO","showUrl":"http://127.0.0.1:5173/shows/1"}`, zero console/page/5xx errors)
