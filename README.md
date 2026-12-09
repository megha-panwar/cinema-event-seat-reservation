# Biglietti — Real-Time Theatre Seat Reservation

A full-stack Cinema & Theatre Seat Locking and Booking application inspired by **Bilbaro / Biglietti**. Built with **Laravel 10**, **Sanctum**, **Redis atomic Lua seat locks**, **verified Stripe webhooks**, **React + TypeScript**, **Pest**, and **Docker Compose**.

---

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript Box Office UI"] -->|"REST JSON + Sanctum Token"| API["Laravel 10 API"]
    API -->|"Atomic Multi-Seat Lua Locks (TTL 600s)"| Redis["Redis 7"]
    API -->|"Events, Seats, Bookings (lockForUpdate)"| DB["MySQL 8"]
    Stripe["Stripe Webhook / CLI"] -->|"POST /api/webhooks/stripe (HMAC-SHA256)"| API
```

### Concurrency & Reliability Guarantees
1. **All-or-Nothing Redis Seat Holds (`RedisSeatLockDriver`):**
   - Uses an atomic Redis Lua script (`EVAL`) to verify every requested seat in a selection before locking any of them (`SET key owner:expiresAt EX ttl`).
   - If User A locks `B07` and User B requests `[B06, B07]`, the entire batch fails with `409 Conflict` without leaving `B06` partially locked.
   - Lock release uses an owner-checked Lua script so an expired lock re-acquired by another user can never be deleted by the previous holder.
2. **Two-Layer Booking Confirmation (`BookingService`):**
   - Creating a pending booking validates active seat holds and computes ticket + box-office fee totals exclusively on the server.
   - Confirming payment (`payment_intent.succeeded`) executes inside a database transaction with `lockForUpdate()` row locks and is **idempotent** across duplicate webhook deliveries.
3. **Verified Stripe Webhook Endpoint:**
   - Validates `Stripe-Signature` (`t=...,v1=...`) HMAC-SHA256 signatures with a 300-second replay window using `hash_equals()`.

---

## Quick Start (Docker Compose)

1. Copy environment templates (never commit `.env` files):
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

2. Start all services (`app`, `nginx`, `db`, `redis`, `frontend`):
   ```bash
   docker-compose up -d --build
   ```

3. Initialize Laravel key, run migrations, and seed sample shows + demo accounts:
   ```bash
   docker-compose exec app php artisan key:generate
   docker-compose exec app php artisan migrate --seed
   ```

4. Open the application:
   - **Frontend UI:** `http://localhost:5173`
   - **Laravel API:** `http://localhost:8000/api/events`

### Demo Accounts (Seeded)
| Guest | Email | Password |
| :--- | :--- | :--- |
| **Alice Rossi** | `alice@example.com` | `password` |
| **Bob Moretti** | `bob@example.com` | `password` |

Use the **Alice R. / Bob M.** header toggle (or two side-by-side browser windows) to test real-time Redis seat-lock contention.

---

## Local Development (Without Docker)

### Backend
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## API Endpoints

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register guest and issue Sanctum bearer token | Public |
| `POST` | `/api/auth/login` | Authenticate guest and issue Sanctum token | Public |
| `POST` | `/api/auth/logout` | Revoke current Sanctum token | Sanctum |
| `GET` | `/api/auth/user` | Return authenticated guest profile | Sanctum |
| `GET` | `/api/events` | List active performances with seat availability | Public |
| `GET` | `/api/events/{event}/seats` | Seat map merged with live Redis hold overlays | Optional |
| `POST` | `/api/events/{event}/holds` | Atomically lock 1–6 seats in Redis (10 min TTL) | Sanctum |
| `DELETE` | `/api/events/{event}/holds` | Release selected (or all) user seat holds | Sanctum |
| `GET` | `/api/bookings` | List authenticated user's reservations | Sanctum |
| `POST` | `/api/events/{event}/bookings` | Create pending booking from active holds | Sanctum |
| `POST` | `/api/bookings/{booking}/simulate-payment` | Local/demo trigger for webhook confirmation | Sanctum (`local`) |
| `POST` | `/api/webhooks/stripe` | Verified idempotent Stripe webhook handler | `Stripe-Signature` |

---

## Automated Tests

The backend ships with **14 Pest tests (56 assertions)** covering Sanctum auth, event & seat state overlays, Redis multi-seat atomicity, `409 Conflict` lock collisions, owner-checked release, TTL expiry, booking validation, Stripe HMAC signature verification, and webhook idempotency.

```bash
cd backend
php artisan test
```

GitHub Actions CI (`.github/workflows/ci.yml`) runs Laravel Pint, the full Pest suite against a live `redis:7-alpine` service container (`SEAT_LOCK_DRIVER=redis`), TypeScript `tsc --noEmit`, and `vite build`.

---

## UI Preview & Screenshots

Add 2–3 screenshots or a short GIF in `docs/` once running locally via Docker:
- `docs/seat-grid-overview.png` — Auditorium floorplan & perforated ticket stub
- `docs/concurrent-hold-conflict.gif` — Side-by-side Alice & Bob `409 Conflict` demo
- `docs/confirmed-ticket-pass.png` — Confirmed admission pass after Stripe webhook
