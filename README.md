# Cibim — اپ مدیریت خرج و درآمد شخصی و خانوادگی

اپ آفلاین‌اول برای مدیریت خرج و مخارج شخصی و خانوادگی: هر نفر نمای شخصی خودش را دارد و
نمای خانواده فقط وقتی فعال می‌شود که عضو یک خانواده باشد. اندروید، آیفون و وب از یک کدبیس.

## ساختار
- `apps/mobile` — فرانت‌اند Expo + React Native + TypeScript (فارسی، راست‌به‌چپ، تاریخ شمسی)
- `services/api` — بک‌اند FastAPI با احراز هویت در کد خودمان (Argon2 + JWT)
- `docs/ARCHITECTURE.md` — معماری و قواعد سینک آفلاین

## اجرای بک‌اند
```bash
cd services/api
python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/uvicorn app.main:app --reload   # SQLite محلی، بدون نیاز به سرور
.venv/bin/python -m pytest -q             # تست‌ها
```
یا با Docker و Postgres: `docker compose up --build` از ریشه پروژه.

## اجرای اپ
```bash
cd apps/mobile
npm install
python3 scripts/generate-icons.py   # آیکون‌ها ساخته می‌شوند (در گیت نیستند)
EXPO_PUBLIC_API_URL=http://localhost:8000 npx expo start
```
فونت وزیرمتن از پکیج `@expo-google-fonts/vazirmatn` می‌آید و آیکون‌ها از `assets/icon.svg`
با اسکریپت بالا ساخته می‌شوند؛ هیچ فایل باینری در ریپو نیست.

---

# Cibim — Personal & Family Expense Tracker

Offline-first expense/income tracker: each person has a personal view, and a family view
exists only for family members. Android, iOS and web from one codebase.

## Structure
- `apps/mobile` — Expo + React Native + TypeScript frontend (Persian RTL, Jalali dates)
- `services/api` — FastAPI backend, auth in our own code (Argon2 + JWT)
- `docs/ARCHITECTURE.md` — architecture and offline-sync rules

## Run the backend
```bash
cd services/api
python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/uvicorn app.main:app --reload   # local SQLite, no server needed
.venv/bin/python -m pytest -q             # tests
```
Or with Docker + Postgres: `docker compose up --build` from the repo root.

## Run the app
```bash
cd apps/mobile
npm install
python3 scripts/generate-icons.py   # generate icons (not committed)
EXPO_PUBLIC_API_URL=http://localhost:8000 npx expo start
```
Vazirmatn comes from the `@expo-google-fonts/vazirmatn` package and icons are generated
from `assets/icon.svg` by the script above — the repo contains no binary files.
Currency is chosen in Settings independently of language; amounts are stored as integer
minor units (Rial for Iranian money, Toman = Rial/10 display-only).

## بدون CDN / No CDN
هیچ وابستگی CDN در زمان اجرا وجود ندارد: فونت فقط از پکیج npm باندل می‌شود، اسکریپت و
تصویر خارجی لود نمی‌شود و نرخ ارز هم دستی و محلی است. تنها اتصال شبکه، API خودمان است.

Zero CDN dependencies at runtime: fonts are bundled from the npm package only, no external
scripts or images are loaded, and exchange rates are manual/local. The only network
connection is to our own API.

## قفل برنامه / App lock
رمز اختیاری (فقط هش نمک‌دار در SecureStore) با باز شدن با اثر انگشت/چهره؛ پس از یک دقیقه
در پس‌زمینه دوباره قفل می‌شود. صادقانه: این قفل فقط صفحه حریم خصوصی است و داده‌ها را
رمزگذاری نمی‌کند.

Optional PIN (salted hash only, in SecureStore) with fingerprint/Face ID unlock; re-locks
after one minute in the background. Honestly: the PIN lock is a privacy screen only and
does not encrypt your data.
