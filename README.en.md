<p align="center">
  <img src="docs/assets/logo.svg" alt="Cibim logo" width="112" height="112">
</p>

<h1 align="center">Cibim</h1>

<p align="center">
  <strong>Your pocket, clearly: an offline-first personal &amp; family expense tracker.</strong><br>
  <em>جیبیم؛ مدیریت خرج و درآمد شخصی و خانوادگی، آفلاین‌اول و مینیمال.</em>
</p>

<p align="center">
  <a href="README.md">فارسی</a> · <a href="README.az.md">Azərbaycanca</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://expo.dev"><img src="docs/assets/stack/expo.svg" alt="Expo" height="28"></a>
  <a href="https://reactnative.dev"><img src="docs/assets/stack/react-native.svg" alt="React Native" height="28"></a>
  <a href="https://www.typescriptlang.org"><img src="docs/assets/stack/typescript.svg" alt="TypeScript" height="28"></a>
  <a href="https://fastapi.tiangolo.com"><img src="docs/assets/stack/fastapi.svg" alt="FastAPI" height="28"></a>
  <a href="https://www.python.org"><img src="docs/assets/stack/python.svg" alt="Python" height="28"></a>
  <a href="https://www.postgresql.org"><img src="docs/assets/stack/postgresql.svg" alt="PostgreSQL" height="28"></a>
  <a href="https://www.sqlite.org"><img src="docs/assets/stack/sqlite.svg" alt="SQLite" height="28"></a>
  <a href="https://docs.swmansion.com/react-native-reanimated"><img src="docs/assets/stack/reanimated.svg" alt="Reanimated" height="28"></a>
</p>

Everyone gets a personal view; the family view appears only if you belong to a
family. Android, iOS and web from one codebase, backend and auth in our own code,
zero CDN and no external service dependency.

## Stack

| Layer | Technology | Version |
|---|---|---|
| App (Android / iOS / web) | Expo + React Native + TypeScript | Expo SDK 58 · RN 0.88 · React 19 |
| Animation | React Native Reanimated | 4.7 |
| On-device offline store | SQLite (`expo-sqlite`) | — |
| Backend | FastAPI (Python 3.12) | FastAPI ≥ 0.115 |
| Auth | Argon2id + JWT (our own code) | access 30 min · refresh 30 days |
| Database | PostgreSQL (production) / SQLite (dev & tests) | Postgres 16 |
| ORM & migrations | SQLAlchemy + Alembic | SQLAlchemy ≥ 2.0 |
| Deployment | Docker Compose | — |

## Preview

<p align="center">
  <img src="docs/assets/preview-light.svg" alt="Cibim light theme preview" width="220">
  <img src="docs/assets/preview-dark.svg" alt="Cibim dark theme preview" width="220">
  <img src="docs/assets/preview-family.svg" alt="Cibim family view preview" width="220">
</p>

<p align="center"><em>UI mockups (SVG) — light, dark and family view.</em></p>

## Features

- **Offline-first:** record and review without internet; sync when online.
- **Personal + family:** the family view exists only for family members; join by invite code.
- **Quick add** for expenses and income, with default and custom categories.
- **8 languages:** Persian, English, Azerbaijani (Latin & Arabic script), Turkish,
  German, Russian and Arabic — RTL/LTR with Jalali or Gregorian dates as appropriate.
- **Currency independent of language:** Toman, Rial, EUR, USD, TRY, AZN, RUB, AED;
  optional dual-currency display with a manual, on-device exchange rate.
- **Light, dark and automatic themes** with minimal spring animations (reduced-motion aware).
- **App lock:** optional PIN with fingerprint / Face ID unlock.
- **No CDN:** fonts and assets ship inside the app; the only network call is Cibim's own API.

## Quick start

Prerequisites: Node.js, Python 3.12 and (optionally) Docker.

### 1) Backend

```bash
cd services/api
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env          # review the dev values
.venv/bin/uvicorn app.main:app --reload   # http://localhost:8000
```

Or with Docker + Postgres, from the repo root:

```bash
cp .env.example .env          # change the secrets
docker compose up --build
```

### 2) App

```bash
cd apps/mobile
npm install
node scripts/generate-icons.mjs   # icons (not committed)
cp .env.example .env          # set the API address
npm start                     # then: a Android, i iOS, w web
```

On a physical phone set `EXPO_PUBLIC_API_URL` to your computer's LAN IP
(e.g. `http://192.168.1.10:8000`); on the Android emulator use `http://10.0.2.2:8000`.

## Configuration

| File | Variables |
|---|---|
| `.env` (root, Docker) | `POSTGRES_PASSWORD`, `JWT_SECRET` |
| `services/api/.env` | `DATABASE_URL`, `JWT_SECRET`, `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS` |
| `apps/mobile/.env` | `EXPO_PUBLIC_API_URL` |

Each is created from the `.env.example` next to it. Never commit real secrets.

## Architecture

```mermaid
flowchart LR
    subgraph Device["Phone / web — offline-first"]
        UI["Expo UI"] --> Repo["Local SQLite"]
        Repo --> Sync["Sync queue"]
    end
    Sync -- "push / pull when online" --> API["FastAPI"]
    API --> DB[("PostgreSQL")]
```

- Writes always land on-device first; every row carries a client UUID,
  `updated_at` and a `deleted_at` tombstone.
- `POST /sync/push` is last-write-wins; `GET /sync/pull?since=` returns your own
  and your family's changes.
- The backend is layered: `api → services → repositories → models`.
- Full details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Complete feature inventory: [docs/FEATURES.md](docs/FEATURES.md)

## Family model

1. One person creates a family and gets an invite code.
2. The second person joins with that code.
3. Family transactions are visible to all members; only the creator edits/deletes them.
4. Personal transactions never enter the family view, and non-members get `404`
   from every family endpoint.

## Money & currencies

Amounts are always integer minor units (no floats). Iranian money is stored in
**Rial**; Toman is a display/entry unit only (1 toman = 10 rials). Other
currencies store 1/100 units. Language and currency are separate settings; the
optional secondary currency and its rate live on-device — no FX API.

## Security

- Passwords are hashed with Argon2id; tokens are JWTs; auth is fully our own code.
- The app-lock PIN is stored only as a salted hash in SecureStore. Honestly: it is
  a privacy screen, not data encryption.
- No CDN, font, script or image is loaded at runtime.

## Testing

```bash
cd services/api && .venv/bin/python -m pytest -q   # backend tests
cd apps/mobile && npm run typecheck                # frontend typecheck
```

## Project structure

```text
Cibim/
├── apps/mobile/        # Expo app (Android / iOS / web)
│   ├── src/            # screens, i18n, sync, theme, app lock
│   ├── assets/         # icon source (icon.svg)
│   └── scripts/        # PNG icon generation
├── services/api/       # FastAPI backend + tests
├── docs/               # architecture & README assets
└── docker-compose.yml  # API + Postgres
```

## Roadmap

- [ ] Alembic migrations before the first production deploy
- [ ] Email verification, password reset, rate limiting
- [ ] Monthly budgets, recurring transactions, analytics reports
- [ ] Store builds with EAS (Google Play, Bazaar, Myket, App Store)

## Contributing

Issues and pull requests are welcome. Please include tests with changes, write
clear commit messages, and never commit secrets or `.env` files.

## License

[MIT](LICENSE) © 2026 Amirreza Hassanpour

## Acknowledgements

[Vazirmatn](https://github.com/rastikerdar/vazirmatn) font and the Expo,
React Native and FastAPI communities.
