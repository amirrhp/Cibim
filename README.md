<p align="center">
  <img src="docs/assets/logo.svg" alt="Cibim logo" width="112" height="112">
</p>

<h1 align="center">Cibim</h1>

<p align="center">
  <strong>جیبیم؛ مدیریت خرج و درآمد شخصی و خانوادگی، آفلاین‌اول و مینیمال.</strong><br>
  <em>Your pocket, clearly: an offline-first personal &amp; family expense tracker.</em>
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

هر نفر نمای شخصی خودش را دارد؛ نمای خانواده فقط وقتی دیده می‌شود که عضو یک خانواده
باشید. اندروید، آیفون و وب از یک کدبیس، بک‌اند و احراز هویت در کد خودمان، بدون
هیچ CDN و بدون وابستگی به سرویس خارجی.

## استک

| بخش | فناوری | نسخه |
|---|---|---|
| اپ (اندروید / آیفون / وب) | Expo + React Native + TypeScript | Expo SDK 58 · RN 0.88 · React 19 |
| انیمیشن | React Native Reanimated | 4.7 |
| ذخیره آفلاین روی دستگاه | SQLite (`expo-sqlite`) | — |
| بک‌اند | FastAPI (Python 3.12) | FastAPI ≥ 0.115 |
| احراز هویت | Argon2id + JWT (در کد خودمان) | دسترسی ۳۰ دقیقه · رفرش ۳۰ روز |
| دیتابیس | PostgreSQL (تولید) / SQLite (توسعه و تست) | Postgres 16 |
| ORM و مهاجرت | SQLAlchemy + Alembic | SQLAlchemy ≥ 2.0 |
| استقرار | Docker Compose | — |

## پیش‌نمایش

<p align="center">
  <img src="docs/assets/preview-light.svg" alt="Cibim light theme preview" width="220">
  <img src="docs/assets/preview-dark.svg" alt="Cibim dark theme preview" width="220">
  <img src="docs/assets/preview-family.svg" alt="Cibim family view preview" width="220">
</p>

<p align="center"><em>موکاپ رابط کاربری (SVG) — روشن، تیره و نمای خانواده.</em></p>

## امکانات

- **آفلاین‌اول:** ثبت و مشاهده بدون اینترنت؛ سینک وقتی آنلاین شدید.
- **شخصی + خانواده:** نمای خانواده فقط برای اعضای خانواده؛ دعوت با کد.
- **ثبت سریع** خرج و درآمد با دسته‌بندی فارسی و دسته‌های سفارشی.
- **۸ زبان:** فارسی، انگلیسی، آذربایجانی (لاتین و الفبای عربی)، ترکی استانبولی،
  آلمانی، روسی و عربی — با راست‌چین/چپ‌چین و تاریخ شمسی یا میلادی متناسب.
- **واحد پول مستقل از زبان:** تومان، ریال، یورو، دلار، لیر، منات، روبل، درهم؛
  نمایش هم‌زمان دو واحد با نرخ تبدیل دستی و محلی.
- **تم روشن، تیره و خودکار** و انیمیشن‌های فنری مینیمال (با احترام به کاهش حرکت).
- **قفل برنامه:** PIN اختیاری و باز شدن با اثر انگشت / Face ID.
- **بدون CDN:** فونت و همه دارایی‌ها داخل خود اپ؛ تنها اتصال شبکه، API خود Cibim است.

## شروع سریع

پیش‌نیاز: Node.js، Python 3.12 و (اختیاری) Docker.

### ۱) بک‌اند

```bash
cd services/api
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env          # مقادیر توسعه را بررسی کنید
.venv/bin/uvicorn app.main:app --reload   # http://localhost:8000
```

یا با Docker و Postgres از ریشه پروژه:

```bash
cp .env.example .env          # رمزها را عوض کنید
docker compose up --build
```

### ۲) اپ

```bash
cd apps/mobile
npm install
node scripts/generate-icons.mjs   # آیکون‌ها (در گیت نیستند)
cp .env.example .env          # آدرس API را تنظیم کنید
npm start                     # سپس: a اندروید، i آیفون، w وب
```

برای گوشی واقعی، `EXPO_PUBLIC_API_URL` را به IP شبکه محلی کامپیوترتان بگذارید
(مثلاً `http://192.168.1.10:8000`)؛ روی شبیه‌ساز اندروید `http://10.0.2.2:8000`.

## پیکربندی

| فایل | متغیرها |
|---|---|
| `.env` (ریشه، Docker) | `POSTGRES_PASSWORD`، `JWT_SECRET` |
| `services/api/.env` | `DATABASE_URL`، `JWT_SECRET`، `ACCESS_TOKEN_MINUTES`، `REFRESH_TOKEN_DAYS` |
| `apps/mobile/.env` | `EXPO_PUBLIC_API_URL` |

هر سه از روی `.env.example` کنارشان ساخته می‌شوند. راز واقعی را هرگز کامیت نکنید.

## معماری

```mermaid
flowchart LR
    subgraph Device["گوشی / وب — آفلاین‌اول"]
        UI["Expo UI"] --> Repo["SQLite محلی"]
        Repo --> Sync["صف سینک"]
    end
    Sync -- "push / pull وقتی آنلاین" --> API["FastAPI"]
    API --> DB[("PostgreSQL")]
```

- نوشتن همیشه اول روی دستگاه انجام می‌شود؛ هر رکورد UUID، `updated_at` و
  `deleted_at` (سنگ‌قبر حذف) دارد.
- `POST /sync/push` با قاعده «آخرین تغییر برنده است» و `GET /sync/pull?since=`
  برای دریافت تغییرات خودتان و خانواده.
- بک‌اند لایه‌ای است: `api → services → repositories → models`.
- جزئیات کامل: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- فهرست کامل قابلیت‌ها: [docs/FEATURES.md](docs/FEATURES.md)

## مدل خانواده

1. یک نفر خانواده می‌سازد و کد دعوت می‌گیرد.
2. نفر دوم با همان کد عضو می‌شود.
3. تراکنش خانوادگی برای همه اعضا دیده می‌شود؛ فقط سازنده‌اش ویرایش/حذفش می‌کند.
4. تراکنش شخصی هرگز وارد نمای خانواده نمی‌شود و غیرعضو به هیچ endpoint خانواده‌ای
   دسترسی ندارد (`404`).

## پول و واحدها

مبلغ‌ها همیشه عدد صحیحِ واحد خرد هستند (بدون اعشار شناور). پول ایرانی با **ریال**
ذخیره می‌شود و تومان فقط واحد نمایش/ورود است (۱ تومان = ۱۰ ریال)؛ بقیه واحدها
۱/۱۰۰ ذخیره می‌شوند. زبان و واحد پول دو تنظیم جدا هستند؛ واحد دوم و نرخ تبدیلش
هم روی خود دستگاه ذخیره می‌شود و هیچ API نرخ ارزی در کار نیست.

## امنیت

- رمز عبور با Argon2id هش می‌شود؛ توکن‌ها JWT هستند و لاگین کامل در کد خودمان است.
- PIN قفل برنامه فقط به‌صورت هش نمک‌دار در SecureStore می‌ماند. صادقانه: این قفل
  صفحه حریم خصوصی است، نه رمزگذاری داده.
- هیچ CDN، فونت، اسکریپت یا تصویر خارجی در زمان اجرا لود نمی‌شود.

## تست

```bash
cd services/api && .venv/bin/python -m pytest -q   # تست‌های بک‌اند
cd apps/mobile && npm run typecheck                # بررسی تایپ فرانت‌اند
```

## ساختار پروژه

```text
Cibim/
├── apps/mobile/        # اپ Expo (اندروید / آیفون / وب)
│   ├── src/            # صفحه‌ها، i18n، سینک، تم، قفل برنامه
│   ├── assets/         # منبع متنی آیکون (icon.svg)
│   └── scripts/        # ساخت آیکون‌های PNG
├── services/api/       # بک‌اند FastAPI + تست‌ها
├── docs/               # معماری و دارایی‌های README
└── docker-compose.yml  # API + Postgres
```

## نقشه راه

- [ ] مهاجرت Alembic پیش از اولین استقرار تولیدی
- [ ] تأیید ایمیل و بازیابی رمز، محدودیت نرخ درخواست
- [ ] بودجه ماهانه، تراکنش تکراری و گزارش تحلیلی
- [ ] بیلد فروشگاهی با EAS (گوگل‌پلی، بازار، مایکت، اپ‌استور)

## مشارکت

Issue و Pull Request خوش‌آمد است. لطفاً هر تغییر را با تست همراه کنید، پیام کامیت
را روشن بنویسید و هیچ راز یا فایل `.env`ای را کامیت نکنید.

## مجوز

[MIT](LICENSE) © 2026 Amirreza Hassanpour

## سپاس

فونت [وزیرمتن](https://github.com/rastikerdar/vazirmatn) و جامعه‌های
Expo، React Native و FastAPI.
