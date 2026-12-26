# Cibim — Architecture

Offline-first personal/family expense tracker. One codebase for Android, iOS and web;
the backend and auth are our own code; no Redis; movable to a self-hosted server later.

## Stack
- **Frontend:** Expo + React Native + TypeScript (`apps/mobile`) — Android/iOS/web from one codebase.
- **Backend:** FastAPI (`services/api`), layered: `api/` (HTTP) → `services.py` (business rules)
  → `repositories.py` (all SQL) → `models.py` (SQLAlchemy). Auth in our code:
  Argon2id password hashing + JWT access (30 min) / refresh (30 days) tokens.
- **Database:** Postgres in production, SQLite for local dev/tests.
- **Money:** amounts are integer minor units everywhere (no floats). For Iranian money the
  stored unit is the **Rial**; Toman is a display/entry unit only (1 toman = 10 rials,
  display Toman = stored Rial / 10). Other currencies (EUR/USD/TRY/AZN/RUB/AED) store
  1/100 units. Currency is a settings choice independent of UI language (Turkish UI with
  Rial/Toman/Euro all work) and persisted separately. No FX conversion: switching currency
  family reinterprets existing amounts, so it is the account's unit of account. See
  `apps/mobile/src/lib/currency.ts`.
- **Deploy:** `docker-compose.yml` runs API + Postgres anywhere (free host now, own server later).

## Domain rules
- Every user has a **personal view** (own transactions only).
- A **family view exists only if the user belongs to a family** (create → invite code → partner joins).
  Non-members get `404` on every family endpoint; the app renders no family tab without a family.
  One family per user (stage 1). Family transactions are visible to all members;
  only the creator can edit/delete them. Personal transactions never leak into the family view.

## Offline-first sync
- Client generates UUIDs; every syncable row carries `updated_at` and `deleted_at` (tombstone).
- `POST /sync/push`: last-write-wins by `updated_at`; a user can never overwrite another user's row.
- `GET /sync/pull?since=`: own rows + family rows changed since the cursor, tombstones included.
- The app writes locally first (SQLite), then pushes/pulls when online. Server downtime only
  delays sync; the app keeps working offline.

## Stage 1 limits / next
- Schema via `create_all` in dev; Alembic migrations before first production deploy.
- No email verification/password reset yet; no rate limiting yet; refresh tokens are not
  rotated/revoked server-side yet. Budgets, recurring transactions, reports: later stages.

## No CDN policy
The app has zero CDN dependencies: no Google Fonts (or any font/script/image) is fetched
at runtime. Vazirmatn ships inside the bundle via the `@expo-google-fonts/vazirmatn` npm
package; icons are generated locally from `assets/icon.svg`; exchange rates for the
optional secondary currency are entered by the user and stored on-device (no FX API).
The only network traffic is to Cibim's own FastAPI backend for auth/sync.
