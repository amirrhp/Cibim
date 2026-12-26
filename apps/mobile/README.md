# Cibim — mobile (Expo + React Native + TypeScript)

Personal/family expense tracking. Persian RTL, Jalali dates, offline-first,
light/dark/auto theme. Android, iOS and web from one codebase.

## Run

```bash
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL to the backend
npm run start          # then a = Android, i = iOS, w = web
npm run typecheck
```

## Structure

- `App.tsx` — RTL setup, auth gate, state-based tab navigation.
  The family tab is rendered **only** when `GET /families/me` returns a family
  (404 = no family = no tab; create/join lives in Settings).
- `src/theme/` — design tokens (black/white surfaces, one accent) + theme context.
- `src/api/` — typed API client; tokens in SecureStore (AsyncStorage on web),
  one automatic refresh-and-retry on 401.
- `src/store/` — offline repository interface, expo-sqlite implementation
  (in-memory fallback), sync push/pull (last-write-wins by `updated_at`).
  Transactions are created locally first with a client UUID.
- `src/lib/` — self-contained Jalali converter, Persian digits/money formatting.
- `src/screens/`, `src/components/` — login/register, home dashboard
  (this Jalali month's income/expense/balance), transactions, quick-add modal,
  family, settings (theme selector).

## Notes / TODO

- Font: Vazirmatn Regular/Medium/Bold bundled via the `@expo-google-fonts/vazirmatn` npm package (no CDN, no runtime download); formerly fetched from
  github.com/rastikerdar/vazirmatn (OFL). Loaded via expo-font; system font is
  the fallback if loading fails.
- Icons/splash are still the Expo template placeholders — replace before release.
- Local starter categories (`local-*` ids) are used until the server returns
  categories; reconcile ids with the backend when category sync is finalized.
- Sync payload shapes (`{transactions, categories}`) should be confirmed against
  the backend's `/sync/push` and `/sync/pull` contract.
- Not yet tested on a physical device.
