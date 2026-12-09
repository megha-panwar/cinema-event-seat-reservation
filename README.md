# Biglietti — Real-Time Theatre & Cinema Seat Reservation

A full-stack theatre and cinema seat locking & booking application inspired by European box-office ticketing platforms (*Bilbaro / Biglietti*). Built with **Laravel 10**, **Sanctum**, **Redis atomic Lua seat locks**, **Stripe HMAC webhook verification**, **Pest**, **React + TypeScript + Tailwind CSS**, and **Docker Compose**.

---

## Architecture Overview

```mermaid
flowchart LR
    UI["React + TypeScript Box-Office UI"] -->|"REST JSON + Sanctum Bearer"| API["Laravel 10 API"]
    API -->|"Atomic Lua Seat Holds (NX / EX)"| Redis["Redis 7 (10m Hold TTL)"]
    API -->|"Events, Seats, Bookings (lockForUpdate)"| DB["MySQL 8.0"]
    Stripe["Stripe Webhook / Test Trigger"] -->|"POST /api/webhooks/stripe (HMAC-SHA256)"| API
```

### Two-Layer Concurrency & Idempotency Guarantee
1. **Temporary Hold Layer (Redis Lua Scripts):** `RedisSeatLockDriver` executes atomic Lua scripts on `POST /api/events/{event}/holds` so multi-seat holds are **all-or-nothing** — if any requested seat is locked by another user, zero seats are locked and the API returns `409 Conflict` with conflicting seat codes. Releases check lock ownership before `DEL`.
2. **Checkout Commit Layer (Database Transactions):** `BookingService::confirmByPaymentIntent()` runs inside `DB::transaction()` using `lockForUpdate()` on both the `Booking` and target `Seat` rows. Duplicate `payment_intent.succeeded` webhooks are handled **idempotently**.

---

## Quick Start (Docker Compose)

1. **Copy environment templates** (zero secrets are committed):
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

2. **Start all services** (`app`, `nginx`, `db`, `redis`, `frontend`):
   ```bash
   docker-compose up -d --build
   ```

3. **Install backend dependencies, migrate, and seed demo data:**
   ```bash
   docker-compose exec app composer install
   docker-compose exec app php artisan key:generate
   docker-compose exec app php artisan migrate --seed
   ```

4. **Open the app:**
   - **Frontend Box-Office UI:** `http://localhost:5173`
   - **Laravel REST API:** `http://localhost:8000/api/events`

5. **Demo Concurrency Walkthrough:**
   - Use the header switcher to sign in as **Alice R.** (`alice@example.com` / `password`) and lock seats `B07`, `B08`.
   - Open an incognito window (or switch to **Bob M.**, `bob@example.com` / `password`) and click `B07` — the API rejects with `409 Conflict` while displaying the active hold state.
   - Proceed through **Complete Reservation** and **Simulate Stripe Payment** (or send a signed webhook to `/api/webhooks/stripe`) to confirm the booking.

---

## Local Setup (Without Docker)

```bash
# Backend
cd backend
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000

# Frontend
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

---

## REST API Endpoints

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register account & issue Sanctum token | Public |
| `POST` | `/api/auth/login` | Authenticate & issue Sanctum token | Public |
| `POST` | `/api/auth/logout` | Revoke current access token | Sanctum |
| `GET` | `/api/auth/user` | Return authenticated user profile | Sanctum |
| `GET` | `/api/events` | List active performances & seat counts | Public |
| `GET` | `/api/events/{event}/seats` | Floorplan seats merged with live Redis holds | Optional |
| `POST` | `/api/events/{event}/holds` | Atomically lock 1–6 seats in Redis | Sanctum |
| `DELETE` | `/api/events/{event}/holds` | Release selected or all user seat holds | Sanctum |
| `GET` | `/api/bookings` | List authenticated user's bookings | Sanctum |
| `POST` | `/api/events/{event}/bookings` | Create `pending` booking from active holds | Sanctum |
| `GET` | `/api/bookings/{booking}` | Fetch single booking details | Sanctum |
| `POST` | `/api/bookings/{booking}/simulate-payment` | Local/testing demo trigger for checkout | Sanctum (`local`/`testing`) |
| `POST` | `/api/webhooks/stripe` | Verified Stripe webhook (`payment_intent.succeeded` / `failed`) | `Stripe-Signature` HMAC |

### Testing the Stripe Webhook Locally
```bash
PAYLOAD='{"type":"payment_intent.succeeded","data":{"object":{"id":"pi_test_123"}}}'
TS=$(date +%s)
SIG=$(printf "%s.%s" "$TS" "$PAYLOAD" | openssl dgst -sha256 -hmac "whsec_local_test_secret_change_me" | awk '{print $2}')

curl -X POST http://localhost:8000/api/webhooks/stripe \
  -H "Content-Type: application/json" \
  -H "Stripe-Signature: t=${TS},v1=${SIG}" \
  -d "$PAYLOAD"
```

---

## Automated Tests

The backend includes Pest feature tests covering Sanctum auth, event/seat state merging, Redis atomic batch locking, `409 Conflict` race conditions, TTL expiration, owner-only lock release, Stripe signature verification, and webhook idempotency.

```bash
# Run Pest feature tests (uses phpunit.xml sqlite/array defaults locally; CI runs against live MySQL + Redis)
cd backend
php artisan test

# Run code style checks
./vendor/bin/pint --test

# Frontend typecheck & production build
cd ../frontend
npm run typecheck
npm run build
```

---

## UI Captures

Once running locally via `docker-compose up`, add 2–3 screenshots or an animated GIF of the two-tab Alice/Bob seat-locking flow under `docs/` and embed them here:

- `docs/seat-map.png` — Auditorium floorplan & perforated ticket stub
- `docs/concurrency-409.gif` — Side-by-side concurrent booking conflict
- `docs/confirmed-ticket.png` — Confirmed admission pass after Stripe webhook
