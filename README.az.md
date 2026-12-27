<p align="center">
  <img src="docs/assets/logo.svg" alt="Cibim loqosu" width="112" height="112">
</p>

<h1 align="center">Cibim</h1>

<p align="center">
  <strong>Cibim — cibiniz aydın: oflayn-öncə şəxsi və ailə xərc-gəlir idarəçisi.</strong><br>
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

Hər kəsin şəxsi görünüşü var; ailə görünüşü yalnız ailə üzvü olduqda görünür.
Android, iOS və veb bir kod bazasından, backend və giriş öz kodumuzda, heç bir
CDN və xarici xidmət asılılığı olmadan.

> Qeyd: bu README Azərbaycan dilinin latın əlifbası ilədir. Tətbiqin özündə
> Azərbaycan dili hər iki əlifba ilə mövcuddur: latın (`az-Latn`) və ərəb
> əlifbası (`az-Arab`, Təbriz istifadəsi).

## Stack

| Qat | Texnologiya | Versiya |
|---|---|---|
| Tətbiq (Android / iOS / veb) | Expo + React Native + TypeScript | Expo SDK 58 · RN 0.88 · React 19 |
| Animasiya | React Native Reanimated | 4.7 |
| Cihazda oflayn saxlama | SQLite (`expo-sqlite`) | — |
| Backend | FastAPI (Python 3.12) | FastAPI ≥ 0.115 |
| Giriş (auth) | Argon2id + JWT (öz kodumuz) | access 30 dəq · refresh 30 gün |
| Verilənlər bazası | PostgreSQL (istehsal) / SQLite (dev və test) | Postgres 16 |
| ORM və miqrasiya | SQLAlchemy + Alembic | SQLAlchemy ≥ 2.0 |
| Yerləşdirmə | Docker Compose | — |

## Önizləmə

<p align="center">
  <img src="docs/assets/preview-light.svg" alt="Cibim açıq tema önizləməsi" width="220">
  <img src="docs/assets/preview-dark.svg" alt="Cibim tünd tema önizləməsi" width="220">
  <img src="docs/assets/preview-family.svg" alt="Cibim ailə görünüşü önizləməsi" width="220">
</p>

<p align="center"><em>İnterfeys maketləri (SVG) — açıq, tünd və ailə görünüşü.</em></p>

## İmkanlar

- **Oflayn-öncə:** internetsiz qeyd edin və baxın; onlayn olanda sinxronlaşır.
- **Şəxsi + ailə:** ailə görünüşü yalnız ailə üzvləri üçün var; dəvət kodu ilə qoşulun.
- **Sürətli əlavə:** xərc və gəlir üçün, hazır və şəxsi kateqoriyalarla.
- **8 dil:** fars, ingilis, Azərbaycan (latın və ərəb əlifbası), türk, alman,
  rus və ərəb — RTL/LTR, uyğun yerdə şəmsi və ya miladi tarix.
- **Valyuta dildən ayrıdır:** tümən, rial, EUR, USD, TRY, AZN, RUB, AED;
  cihazda əl ilə təyin olunan məzənnə ilə istəyə bağlı iki valyuta göstərimi.
- **Açıq, tünd və avtomatik tema**, minimal yay animasiyaları ilə
  (azaldılmış hərəkət ayarına hörmətlə).
- **Tətbiq kilidi:** istəyə bağlı PIN, barmaq izi / Face ID ilə açılma.
- **CDN yoxdur:** şriftlər və fayllar tətbiqin içindədir; yeganə şəbəkə
  çağırışı Cibim-in öz API-sidir.

## Sürətli başlanğıc

Tələblər: Node.js, Python 3.12 və (istəyə bağlı) Docker.

### 1) Backend

```bash
cd services/api
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env          # dev dəyərlərini yoxlayın
.venv/bin/uvicorn app.main:app --reload   # http://localhost:8000
```

Və ya repo kökündən Docker + Postgres ilə:

```bash
cp .env.example .env          # sirləri dəyişin
docker compose up --build
```

### 2) Tətbiq

```bash
cd apps/mobile
npm install
node scripts/generate-icons.mjs   # ikonlar (commit olunmur)
cp .env.example .env          # API ünvanını yazın
npm start                     # sonra: a Android, i iOS, w veb
```

Real telefonda `EXPO_PUBLIC_API_URL`-i kompüterinizin LAN IP-si edin
(məs. `http://192.168.1.10:8000`); Android emulyatorunda `http://10.0.2.2:8000`.

## Konfiqurasiya

| Fayl | Dəyişənlər |
|---|---|
| `.env` (kök, Docker) | `POSTGRES_PASSWORD`, `JWT_SECRET` |
| `services/api/.env` | `DATABASE_URL`, `JWT_SECRET`, `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS` |
| `apps/mobile/.env` | `EXPO_PUBLIC_API_URL` |

Hər biri yanındakı `.env.example`-dən yaradılır. Real sirləri heç vaxt commit etməyin.

## Arxitektura

```mermaid
flowchart LR
    subgraph Device["Telefon / veb — oflayn-öncə"]
        UI["Expo UI"] --> Repo["Yerli SQLite"]
        Repo --> Sync["Sinxron növbəsi"]
    end
    Sync -- "onlayn olanda push / pull" --> API["FastAPI"]
    API --> DB[("PostgreSQL")]
```

- Yazılar həmişə əvvəl cihazda saxlanır; hər sətrin client UUID-si,
  `updated_at`-i və `deleted_at` silinmə nişanı var.
- `POST /sync/push` son-yazan-qazanır prinsipi ilədir; `GET /sync/pull?since=`
  sizin və ailənizin dəyişikliklərini qaytarır.
- Backend qatlıdır: `api → services → repositories → models`.
- Ətraflı: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Tam funksiya siyahısı: [docs/FEATURES.md](docs/FEATURES.md)

## Ailə modeli

1. Bir nəfər ailə yaradır və dəvət kodu alır.
2. İkinci nəfər həmin kodla qoşulur.
3. Ailə əməliyyatları bütün üzvlərə görünür; yalnız yaradan redaktə/silə bilər.
4. Şəxsi əməliyyatlar ailə görünüşünə heç vaxt düşmür və üzv olmayanlar hər
   ailə endpoint-indən `404` alır.

## Pul və valyutalar

Məbləğlər həmişə tam ədəd kiçik vahidlərlə saxlanır (float yoxdur). İran pulu
**rial** ilə saxlanır; tümən yalnız göstərmə/daxiletmə vahididir (1 tümən = 10
rial). Digər valyutalar 1/100 vahidlə saxlanır. Dil və valyuta ayrı ayarlardır;
istəyə bağlı ikinci valyuta və məzənnəsi cihazda qalır — FX API yoxdur.

## Təhlükəsizlik

- Şifrələr Argon2id ilə həşlənir; tokenlər JWT-dir; giriş tam öz kodumuzdur.
- Tətbiq kilidi PIN-i yalnız duzlu həş kimi SecureStore-da saxlanır. Düzünü
  desək: bu, məxfilik ekranıdır, məlumat şifrələməsi deyil.
- İş vaxtında heç bir CDN, şrift, skript və ya şəkil yüklənmir.

## Test

```bash
cd services/api && .venv/bin/python -m pytest -q   # backend testləri
cd apps/mobile && npm run typecheck                # frontend tip yoxlaması
```

## Layihə strukturu

```text
Cibim/
├── apps/mobile/        # Expo tətbiqi (Android / iOS / veb)
│   ├── src/            # ekranlar, i18n, sinxron, tema, kilid
│   ├── assets/         # ikon mənbəyi (icon.svg)
│   └── scripts/        # PNG ikon generasiyası
├── services/api/       # FastAPI backend + testlər
├── docs/               # arxitektura və README faylları
└── docker-compose.yml  # API + Postgres
```

## Yol xəritəsi

- [ ] İlk istehsal yerləşdirməsindən əvvəl Alembic miqrasiyaları
- [ ] E-poçt təsdiqi, şifrə sıfırlama, rate limiting
- [ ] Aylıq büdcələr, təkrarlanan əməliyyatlar, analitika hesabatları
- [ ] EAS ilə mağaza build-ləri (Google Play, Bazaar, Myket, App Store)

## Töhfə

Issue və pull request-lər xoş qarşılanır. Dəyişikliklərlə birlikdə test yazın,
aydın commit mesajları qoyun və sirləri və ya `.env` fayllarını heç vaxt commit etməyin.

## Lisenziya

[MIT](LICENSE) © 2026 Amirreza Hassanpour

## Təşəkkür

[Vazirmatn](https://github.com/rastikerdar/vazirmatn) şrifti və Expo,
React Native və FastAPI icmaları.
