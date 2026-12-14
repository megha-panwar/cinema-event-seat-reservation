# Biglietti — Cinema & Event Seat Reservation Platform

[![CI](https://github.com/megha-panwar/cinema-event-seat-reservation/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/megha-panwar/cinema-event-seat-reservation/actions/workflows/ci.yml)

**Repository:** [github.com/megha-panwar/cinema-event-seat-reservation](https://github.com/megha-panwar/cinema-event-seat-reservation) · **Main Branch:** [`main`](https://github.com/megha-panwar/cinema-event-seat-reservation/tree/main) · **CI Workflows:** [GitHub Actions](https://github.com/megha-panwar/cinema-event-seat-reservation/actions/workflows/ci.yml)

A full-stack **Cinema & Event Seat Locking and Booking** application built with **Laravel 10**, **Laravel Sanctum**, **Redis atomic Lua seat locks**, **Stripe PHP SDK webhook verification**, **React 18**, **TypeScript**, **Tailwind CSS**, **Pest**, **Vitest**, and **Docker Compose**.

---

## 1. Purpose & Problem It Solves

Real-world cinema and live-event ticket booking systems fail if two customers can select, hold, or pay for the same physical seat at the same time—or if a user abandons checkout and leaves seats permanently blocked.

**Biglietti** solves these problems with:
- **All-or-nothing atomic Redis seat holds** using Lua scripts so multi-seat selections either lock completely or fail cleanly with `409 Conflict`.
- **Finite TTL holds (10 minutes)** with owner-checked release, explicit logout cleanup, and automatic expiration.
- **Transactional database locking (`lockForUpdate()`)** and server-side price/fee calculation so browser requests can never double-book seats or tamper with prices.
- **Idempotent Stripe webhook verification** (`Stripe\Webhook::constructEvent()` + persisted `stripe_events` deduplication) so duplicate or out-of-order payment events never corrupt booking state.

---

## 2. Main Features

- **Showtimes Discovery & Filtering:** Browse upcoming cinema showtimes grouped by movie/language/format, filter by auditorium room (`Audi 1 · Dolby Atmos`, `Audi 2 · Luxe 4K`, `Audi 3 · IMAX Laser`) and date tab (`TOMORROW` / upcoming dates in `Asia/Kolkata`), and search by movie title, language, format, or screen.
- **Interactive Auditorium Seat Map:** Live color + text + `aria-label` seat states (`available`, `held_by_me`, `held_by_other`, `booked`) across Silver (₹180), Gold (₹260), and Platinum (₹380) tiers with conflict shake feedback and mobile horizontal-scroll guidance.
- **Atomic Temporary Seat Holds:** Lock 1–6 seats atomically with a live countdown timer, single-seat or bulk release, automatic cleanup on logout, and immediate UI refresh on expiry.
- **URL Routing & 404 Handling:** Shareable/reloadable `/shows/:id` URLs with browser Back/Forward support and a `404 · NOT FOUND` fallback screen.
- **Sanctum Authentication:** Customer registration, login (with password visibility toggle and quick demo sign-in buttons), token expiration (`1440` min default), and automatic `401` session cleanup.
- **Reservation Checkout & Booking Management:** Server-computed subtotals + ₹25 convenience fee, idempotent pending booking creation, reservation cancellation (`DELETE /api/bookings/{booking}`), local/testing Stripe webhook simulation, and **My Bookings & Tickets** history modal.

---

## 3. Technology Stack

| Layer | Technology & Version |
| :--- | :--- |
| **Backend API** | PHP `8.2+` (Docker `8.2-fpm-alpine`), Laravel `10.50.5`, Laravel Sanctum `3.3.3` |
| **Seat Locking** | Redis `7-alpine` + `predis/predis` `3.8.0` (atomic Lua scripts), plus `CacheSeatLockDriver` (file mutex fallback) & `ArraySeatLockDriver` (tests) |
| **Database** | MySQL `8.0` (Docker) / SQLite (local/CI tests) |
| **Payments / Webhooks** | `stripe/stripe-php` `v23.1.0` (`Stripe\Webhook::constructEvent()` + `stripe_events` deduplication) |
| **Frontend** | React `18.3.1`, TypeScript `5.9.3` (strict mode), Tailwind CSS `3.4.19`, Vite `5.4.21` |
| **Testing & Quality** | Pest `2.34.0`, PHPUnit `10.5.10`, Laravel Pint `1.20.0`, Vitest `2.1.8`, React Testing Library, Playwright (E2E verified) |
| **Infrastructure & CI** | Docker Compose (`app`, `nginx`, `db`, `redis`, `scheduler`, `frontend`), GitHub Actions |

---

## 4. System Architecture Overview

```mermaid
flowchart LR
    UI["React 18 + TypeScript SPA (Vite)"] -->|"REST JSON + Sanctum Bearer Token"| API["Nginx + Laravel 10 API"]
    API -->|"Atomic Lua Locks (ACQUIRE_LUA / RELEASE_LUA)"| Redis["Redis 7"]
    API -->|"Transactional Queries (lockForUpdate)"| DB["MySQL 8 / SQLite"]
    Scheduler["Laravel Scheduler (bookings:expire-stale)"] -->|"Expires stale pending bookings"| DB
    Stripe["Stripe CLI / Webhook"] -->|"POST /api/webhooks/stripe (Stripe-Signature)"| API
```

### Booking & Seat Hold Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Available
    Available --> Held: "POST /events/{event}/holds (TTL 600s)"
    Held --> Available: "DELETE /events/{event}/holds, Logout, or TTL expires"
    Held --> PendingBooking: "POST /events/{event}/bookings"
    PendingBooking --> Cancelled: "DELETE /bookings/{booking}"
    PendingBooking --> Expired: "Selection changed or bookings:expire-stale"
    PendingBooking --> Confirmed: "payment_intent.succeeded (seats marked booked)"
    PendingBooking --> Failed: "payment_intent.payment_failed or seat conflict"
    Expired --> Confirmed: "Delayed payment_intent.succeeded (if seats free)"
```

---

## 5. Folder Structure

```text
seatbooking/
├── .github/workflows/ci.yml          # GitHub Actions CI (Pint, Pest + Redis 7, Vitest, tsc, Vite build)
├── docker/
│   ├── nginx/default.conf            # Nginx FastCGI config for Laravel public/
│   └── php/Dockerfile                # PHP 8.2-FPM Alpine + pdo_mysql + redis + composer
├── docker-compose.yml                # app, nginx, db (MySQL 8), redis (7-alpine), scheduler, frontend
├── .env.example                      # Root Docker Compose env defaults
├── backend/
│   ├── app/
│   │   ├── Console/Commands/         # ExpireStaleBookings (bookings:expire-stale)
│   │   ├── Enums/                    # BookingStatus, SeatStatus, SeatTier
│   │   ├── Exceptions/               # Handler, SeatConflictException, SeatLockUnavailableException
│   │   ├── Http/
│   │   │   ├── Controllers/Api/      # Auth, Event, SeatHold, Booking, StripeWebhook controllers
│   │   │   ├── Requests/             # Form Requests (Register, Login, SeatSelection, ReleaseSeats)
│   │   │   └── Resources/            # UserResource, EventResource, BookingResource
│   │   ├── Models/                   # User, Event, Seat, Booking, BookingSeat, StripeEvent
│   │   ├── Policies/                 # BookingPolicy (view, simulatePayment, cancel)
│   │   └── Services/
│   │       ├── BookingService.php    # Transactional booking lifecycle & idempotency
│   │       └── SeatLock/             # SeatLockService + Redis/Cache/Array drivers
│   ├── database/
│   │   ├── factories/                # UserFactory, EventFactory
│   │   ├── migrations/               # 11 migrations (events, seats, bookings, booking_seats, stripe_events)
│   │   └── seeders/                  # DatabaseSeeder (2 demo users + 32 upcoming shows / 1,920 seats)
│   ├── routes/api.php                # Versionless REST endpoints + throttle groups
│   └── tests/Feature/                # Pest feature suites (AuthAndEvents, BookingAndStripeWebhook, SeatLockConcurrency)
└── frontend/
    └── src/
        ├── api/client.ts             # Typed fetch wrapper + ApiRequestError
        ├── components/               # AuditoriumMap, AuthModal, HeaderBar, MyTicketsModal, SeatButton, ShowtimesBrowser, TicketStub
        │   ├── ui/                   # Reusable Modal (focus trap), StatusBanner, EmptyState
        │   └── __tests__/            # Vitest + React Testing Library component tests
        ├── hooks/                    # useAuth, useBoxOffice (URL routing & polling), useCountdown
        ├── types/boxOffice.ts        # Strict TypeScript domain contracts
        └── utils/formatters.ts       # IST date/time & INR currency formatters
```

---

## 6. Database Design & Relationships

- **`users` (`1`) → `bookings` (`N`)**
- **`events` (`1`) → `seats` (`N`)**: Unique `(event_id, seat_code)`, indexed `(event_id, status)`. A physical seat is modeled per show/session (`6` rows × `10` seats per show).
- **`events` (`1`) → `bookings` (`N`)**
- **`bookings` (`1`) → `booking_seats` (`N`) ← `seats` (`1`)**: Pivot line items recording locked `price_cents` per seat with unique `(booking_id, seat_id)`.
- **`bookings`**: Tracks `reference` (`unique`), `status` (`pending`, `confirmed`, `failed`, `expired`, `cancelled`), `subtotal_cents`, `fee_cents`, `total_cents`, `payment_intent_id` (`unique`), `expires_at` (indexed `[status, expires_at]`), and `confirmed_at`.
- **`stripe_events`**: Stores processed Stripe `event_id` (`unique`), `type`, `payment_intent_id`, and `processed_at` for webhook idempotency.

---

## 7. Authentication, Redis Locking & Stripe Integration

### Laravel Sanctum Authentication
- Issues bearer tokens via `POST /api/auth/register` and `POST /api/auth/login` with configurable expiration (`SANCTUM_TOKEN_EXPIRATION=1440` minutes).
- Private routes require `auth:sanctum`; object-level access (`show`, `destroy`, `simulatePayment`) is enforced by `BookingPolicy`.
- Logging out (`POST /api/auth/logout`) revokes the current token and releases all active unconfirmed holds owned by that user.

### Redis Seat-Holding & Concurrency Strategy
- `RedisSeatLockDriver::acquireBatch()` runs `ACQUIRE_LUA` in a single atomic `Redis::eval()` call:
  1. Checks target seat keys (`KEYS[1..targetCount]`). If any seat is held by another user (`expiresAt > now`), aborts and returns all conflicting seat IDs (`409 Conflict`) without locking any seat.
  2. Inspects remaining event seat keys (`KEYS[targetCount+1..#KEYS]`) to preserve the user's earliest active hold expiration.
  3. Writes all target keys with `SET key "userId:expiresAt" EX effectiveTtl`.
- `releaseBatch()` uses owner-checked `RELEASE_LUA` so an expired lock re-acquired by another guest can never be deleted by the previous holder.
- Redis connection errors throw `SeatLockUnavailableException` (`503 Service Unavailable`) rather than permitting uncoordinated bookings.
- `BookingService::confirmByPaymentIntent()` re-checks `Seat.status` inside `DB::transaction()` with `lockForUpdate()`, commits seats as `booked`, and calls `forceClear()` to evict stale locks.

### Stripe Test-Mode Integration
- **Webhook Verification:** `POST /api/webhooks/stripe` verifies `Stripe-Signature` (`300s` replay window) via `\Stripe\Webhook::constructEvent()` and deduplicates by `stripe_events.event_id`.
- **Current Checkout Mode:** Pending bookings currently generate synthetic `pi_test_*` intent IDs and confirm via `POST /api/bookings/{booking}/simulate-payment` (restricted to `local`/`testing` environments) or via signed Stripe webhook payloads (`stripe listen --forward-to http://localhost:8000/api/webhooks/stripe`). Real Stripe `PaymentIntent` creation and Stripe Elements card UI are planned once live test API keys are configured.

---

## 8. REST API Overview

| Method | Endpoint | Description | Auth / Rate Limit |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register guest and issue Sanctum bearer token | Public (`10/min`) |
| `POST` | `/api/auth/login` | Authenticate guest and issue Sanctum token | Public (`10/min`) |
| `POST` | `/api/auth/logout` | Revoke token and release user seat holds | Sanctum |
| `GET` | `/api/auth/user` | Return authenticated guest profile | Sanctum |
| `GET` | `/api/events` | Paginated upcoming active shows (`?per_page=20`, max `50`) | Public |
| `GET` | `/api/events/{event}/seats` | Seat map with live hold overlays, TTL, max seats, and fee | Optional Sanctum |
| `POST` | `/api/events/{event}/holds` | Atomically lock 1–6 seats (`seat_ids: number[]`) | Sanctum (`30/min`) |
| `DELETE` | `/api/events/{event}/holds` | Release selected (or all) user seat holds | Sanctum (`30/min`) |
| `GET` | `/api/bookings` | Paginated reservations for authenticated user | Sanctum |
| `POST` | `/api/events/{event}/bookings` | Create pending booking from active holds | Sanctum (`30/min`) |
| `GET` | `/api/bookings/{booking}` | View a single booking (`BookingPolicy::view`) | Sanctum |
| `DELETE` | `/api/bookings/{booking}` | Cancel pending booking and release seat holds | Sanctum (`30/min`) |
| `POST` | `/api/bookings/{booking}/simulate-payment` | Local/testing convenience trigger for webhook confirmation | Sanctum (`local`/`testing`) |
| `POST` | `/api/webhooks/stripe` | Verified, idempotent Stripe webhook handler | `Stripe-Signature` (`120/min`) |

---

## 9. Installation & Setup

### Clone the Repository
```bash
git clone https://github.com/megha-panwar/cinema-event-seat-reservation.git
cd cinema-event-seat-reservation
```
*(GitHub hosts the source code and CI tests; running Option A or Option B below starts the app locally on your machine at `http://localhost:5173` and `http://localhost:8000`.)*

### Requirements
- **Docker setup:** Docker Engine + Docker Compose
- **Local non-Docker setup:** PHP `8.2+`, Composer `2.x`, Node.js `20+`, npm `10+`, MySQL `8.0` or SQLite, optional Redis `7+`

### Environment Configuration
Copy the example environment files before starting (never commit `.env` files):
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key environment variables:
- `SEAT_LOCK_DRIVER`: `redis` (Docker/CI/production) or `cache` (local Windows/XAMPP without Redis)
- `SEAT_LOCK_TTL_SECONDS`: `600` (10-minute hold window)
- `SEAT_LOCK_MAX_SEATS`: `6`
- `BOOKING_FEE_CENTS`: `2500` (₹25.00 in paise)
- `SANCTUM_TOKEN_EXPIRATION`: `1440` (minutes)
- `STRIPE_WEBHOOK_SECRET`: signing secret from `stripe listen` or local test secret
- `VITE_API_URL`: `http://localhost:8000/api` (or `http://127.0.0.1:8000/api`)

### Option A: Docker Compose Setup
1. Start services (`app`, `nginx`, `db`, `redis`, `scheduler`, `frontend`):
   ```bash
   docker compose up -d --build
   ```
   *(Override `APP_PORT`, `FORWARD_DB_PORT`, `FORWARD_REDIS_PORT`, or `FRONTEND_PORT` in root `.env` if any host port conflicts.)*
2. Install Composer packages, generate app key, migrate, and seed 32 upcoming shows:
   ```bash
   docker compose exec app composer install
   docker compose exec app php artisan key:generate
   docker compose exec app php artisan migrate --seed
   ```
3. Access the app:
   - **Frontend UI:** `http://localhost:5173`
   - **Laravel API:** `http://localhost:8000/api/events`

### Option B: Local Development (Without Docker)
1. **Backend:**
   ```bash
   cd backend
   composer install
   cp .env.example .env
   # For SQLite without Redis, set in backend/.env:
   #   DB_CONNECTION=sqlite
   #   SEAT_LOCK_DRIVER=cache
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve --host=127.0.0.1 --port=8000
   ```
2. **Frontend (separate terminal):**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev -- --port 5173
   ```

### Demo Accounts (Seeded)
| Guest | Email | Password |
| :--- | :--- | :--- |
| **Aarav Rawat** | `alice@example.com` | `password` |
| **Priya Bisht** | `bob@example.com` | `password` |

---

## 10. Running Tests & Quality Checks

### Backend (Pest / PHPUnit & Laravel Pint)
```bash
cd backend
./vendor/bin/pint --test
php artisan test
```
The backend suite includes **26 tests (`123` assertions)** covering Sanctum auth, logout hold release, rate limiting (`429`), past-show rejection (`422`), Redis/Cache/Array seat-lock atomicity, `409 Conflict` collisions, owner-checked release, Redis outage fail-safe (`503`), booking lifecycle, `BookingPolicy` (`403`), `bookings:expire-stale`, `Stripe\Webhook` signature verification, `stripe_events` deduplication, and delayed webhook competing-hold eviction.

### Frontend (Vitest, TypeScript & Production Build)
```bash
cd frontend
npm test
npm run typecheck
npm run build
```

---

## 11. Screenshots

### Showtimes Browser & Auditorium / Date Filters
![Showtimes Browser](docs/showtimes-browser.png)

### Interactive Auditorium Seat Grid & Admission Stub
![Seat Grid Overview](docs/seat-grid-overview.png)

### Real-Time Two-User Seat Lock Conflict (`409 Conflict`)
![Concurrent Hold Conflict](docs/concurrent-hold-conflict.png)

### Confirmed Admission Pass After Webhook Verification
![Confirmed Ticket Pass](docs/confirmed-ticket-pass.png)

---

## 12. Known Limitations & Future Improvements

- **Stripe PaymentIntent & Card UI:** Checkout currently issues synthetic `pi_test_*` IDs and uses `simulate-payment` (`local`/`testing` only). Real `\Stripe\PaymentIntent::create()` and Stripe Elements card checkout will be integrated once a Stripe test account is connected.
- **Polling vs WebSockets:** Seat availability polls every `2.5s`; upgrading to Laravel Reverb + Echo can provide instant push updates.
- **No Organizer / Admin Portal:** Shows and auditorium layouts are currently managed via database seeders/migrations rather than an organizer dashboard.
- **Local PHP 8.5 Notices:** Laravel `10.x` / PHPUnit `10.x` emit upstream PHP 8.5 deprecation notices (`PDO::MYSQL_ATTR_SSL_CA`); Docker and CI target PHP `8.2`.

---

## 13. Contribution Guidelines

1. Fork the repository and create a feature branch from `main`.
2. Follow PSR-12 / Laravel Pint (`./vendor/bin/pint`) on backend changes and strict TypeScript (`npm run typecheck`) on frontend changes.
3. Add or update Pest and Vitest tests for every behavior change.
4. Ensure `.env` files, secrets, `vendor/`, `node_modules/`, and database files remain untracked before opening a Pull Request.

---

## 14. License

No root `LICENSE` file has been selected for this repository yet (the Laravel backend manifest specifies `"license": "MIT"`).
