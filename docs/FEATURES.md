# Cibim — فهرست کامل قابلیت‌ها / Complete Feature Inventory

> این سند برای طراحی UI (از جمله Google Stitch) نوشته شده: همهٔ صفحه‌ها، حالت‌ها و
> قابلیت‌های موجود و لازم اپ در آن آمده است.
> This document is the design brief: every screen, state and feature that exists
> or must exist in the app.

## برند / Brand

- لوگو: جیب سرمه‌ای با نوار زرشکی و سکهٔ طلایی (طرح امیر، ۲۰۲۶-۱۲-۲۷) — در همه‌جا:
  آیکون اپ، اسپلش، فاوآیکون، آیکون تطبیقی اندروید، داخل اپ (ورود/قفل)، README و مستندات.
- Logo: navy pocket, crimson band, gold coin (Emir's design, 2026-12-27) — everywhere:
  app icon, splash, favicon, Android adaptive icon, in-app (auth/lock), README, docs.
- رنگ‌ها / Colors: Navy `#12275A` · Crimson `#A6192E` · Gold `#E3B341`
- فایل منبع لوگو محلی نگه داشته می‌شود (`logo-source.jpg`، در گیت نیست چون ریپو متنی است)؛
  آیکون‌ها از روی طرح با `node scripts/generate-icons.mjs` ساخته می‌شوند.
- سبک طراحی خواسته‌شده: گلس‌مورفیزم به سبک iOS 27 (Liquid Glass) — شیشهٔ مات،
  عمق لایه‌ای، مینیمال و لوکس.
- Desired design language: iOS 27-style glassmorphism (Liquid Glass) — frosted glass,
  layered depth, minimal, luxurious.

## موجود / Implemented

### حساب و ورود / Account & auth
- ثبت‌نام و ورود با ایمیل و رمز (Argon2id، JWT دسترسی ۳۰ دقیقه + رفرش ۳۰ روز)
- حالت محلی بدون حساب: استفادهٔ کامل آفلاین بدون ثبت‌نام؛ ورود/ثبت‌نام بعداً از تنظیمات
- خروج از حساب با بازگشت به حالت محلی؛ خروج از حالت محلی
- Register/login (Argon2id, JWT 30 min access + 30 day refresh); local no-account mode
  fully usable offline; optional login later from Settings; logout / exit local mode

### داشبورد / Dashboard (Home)
- موجودی ماه جاری، مجموع درآمد و هزینهٔ ماه، تراکنش‌های اخیر
- Current-month balance, income/expense totals, recent transactions

### تراکنش‌ها / Transactions
- ثبت سریع (FAB): مبلغ، نوع (درآمد/هزینه)، دسته‌بندی، یادداشت، شخصی/خانوادگی
- فهرست تراکنش‌ها، حذف تراکنش، نشان «در انتظار سینک»
- Quick add (FAB): amount, kind, category, note, personal/family scope;
  list, delete, pending-sync indicator

### دسته‌بندی‌ها / Categories
- ۱۲ دستهٔ پیش‌فرض فارسی هنگام ثبت‌نام؛ ساخت و حذف دسته (API)
- 12 Persian default categories on register; create/delete via API

### خانواده / Family
- ساخت خانواده با کد دعوت ۸ کاراکتری، پیوستن با کد، فهرست اعضا
- تب خانواده فقط وقتی کاربر عضو خانواده است دیده می‌شود؛ بدون خانواده هیچ نمای خانوادگی نیست
- تراکنش‌های شخصی هرگز به خانواده نشت نمی‌کنند؛ فقط سازنده ویرایش/حذف می‌کند
- Create family (8-char invite code), join by code, members; family tab only for
  members; personal transactions never leak; creator-only edit/delete

### آفلاین و سینک / Offline & sync
- آفلاین‌اول: SQLite محلی، نوشتن محلی با UUID و پرچم dirty، صف سینک
- Push/pull با last-write-wins و tombstone؛ بدون CDN؛ فقط API خود Cibim
- Offline-first local SQLite, client UUIDs, dirty flag, push/pull sync,
  last-write-wins, tombstones, no CDN

### زبان و جهت / i18n & direction
- ۸ زبان: فارسی، انگلیسی، آذربایجانی (لاتین و عربی)، ترکی استانبولی، آلمانی، روسی، عربی
- راست‌چین برای fa/ar/az-Arab و چپ‌چین برای بقیه، اعمال فوری بدون ری‌استارت
- تاریخ جلالی با اعداد فارسی برای fa/az-Arab؛ میلادی برای بقیه
- 8 locales; RTL/LTR applied immediately; Jalali dates for fa/az-Arab

### ارز / Currency
- ارز مستقل از زبان: تومان، ریال، یورو، دلار، لیر، منات، روبل، درهم
- ارز دوم اختیاری با نرخ دستی محلی؛ نمایش هم‌زمان «≈» در داشبورد، فهرست و ثبت سریع
- پول ایران به ریال ذخیره می‌شود، تومان فقط نمایش/ورود است؛ مبالغ عدد صحیح (minor units)
- Currency independent of language; optional secondary currency with manual rate;
  Rial storage, Toman display-only; integer minor units

### امنیت و قفل / App lock
- پین ۴ تا ۸ رقمی (هش نمک‌دار)، قفل هنگام شروع و بعد از ۶۰ ثانیه پس‌زمینه
- باز کردن با اثر انگشت / Face ID با جایگزین پین
- PIN 4–8 digits (salted hash), lock on start + 60s background, biometric unlock

### ظاهر / Appearance
- تم روشن/تیره/خودکار، فونت وزیرمتن (باندل‌شده، بدون CDN)، انیمیشن‌های امن و مینیمال
- Light/dark/auto theme, bundled Vazirmatn, safe minimal animations

### بک‌اند / Backend
- FastAPI لایه‌ای (api → services → repositories → models)، Postgres در تولید،
  SQLite برای توسعه/تست، Docker Compose، تست pytest
- Layered FastAPI, Postgres in production, SQLite dev/tests, Docker Compose

### پلتفرم‌ها / Platforms
- اندروید و iOS و وب از یک کدبیس Expo/React Native/TypeScript؛ بیلد EAS
- Android, iOS and web from one Expo codebase; EAS builds

## باید باشد / Planned (should-have)

- استقرار بک‌اند رایگان و سینک واقعی بین گوشی‌ها؛ آدرس API در بیلد
- ویرایش تراکنش در UI (API آماده است)؛ مدیریت دسته‌بندی در UI
- آمار و نمودار: هزینه بر اساس دسته، روند ماهانه، مقایسهٔ ماه‌ها
- بودجه‌بندی ماهانه و هشدار نزدیک شدن به سقف
- تراکنش‌های تکرارشونده (اجاره، حقوق، اشتراک‌ها) و یادآوری
- جستجو و فیلتر تراکنش‌ها (تاریخ، دسته، مبلغ، متن)
- خروجی CSV/Excel و پشتیبان‌گیری/بازیابی
- تأیید ایمیل، بازیابی رمز، محدودیت نرخ درخواست، ابطال رفرش‌توکن
- مهاجرت‌های Alembic؛ تطبیق دسته‌های محلی با سرور
- اسکرین‌شات واقعی در README به جای ماکاپ؛ بازخوانی ترجمهٔ آذربایجانی عربی
- بیلد iOS برای نیلوفر (TestFlight)؛ انتشار در Google Play / بازار / مایکت
- Deploy backend + real cross-device sync; edit-transaction & category UI;
  stats/charts; budgets; recurring transactions; search/filter; CSV export &
  backup; email verification, password reset, rate limiting, token revocation;
  Alembic migrations; real screenshots; iOS/TestFlight; store publishing

## صفحه‌ها برای طراحی / Screens to design

1. ورود/ثبت‌نام + ادامه بدون حساب + انتخاب زبان / Auth + continue without account + language
2. داشبورد / Dashboard
3. فهرست تراکنش‌ها / Transactions
4. ثبت سریع (شیت) / Quick-add sheet
5. خانواده (فقط اعضا) / Family (members only)
6. تنظیمات: حساب/محلی، زبان، ارز و ارز دوم، قفل، ظاهر، خانواده، سینک
   Settings: account/local, language, currency + secondary, lock, appearance, family, sync
7. صفحهٔ قفل (پین/بیومتریک) / Lock screen
8. حالت‌های خالی، لودینگ، خطا، آفلاین/در انتظار سینک
   Empty, loading, error, offline/pending-sync states
