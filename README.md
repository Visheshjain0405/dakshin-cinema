# Dakshin Cinema V1

A clean, modular South Indian cinema news management platform (Tollywood, Kollywood, Sandalwood, Mollywood) with a secure Express/MongoDB backend, Next.js App Router editorial admin panel, and a compliant single-website scraper (`123Telugu`).

---

## Architecture

```text
dakshin-cinema/
├── backend/                # Node.js + Express + MongoDB Atlas REST API
│   ├── src/
│   │   ├── config/         # Environment validation & MongoDB connection
│   │   ├── controllers/    # Auth, News, Categories, Dashboard, Scraper, Settings
│   │   ├── middleware/     # HttpOnly JWT auth, Zod validation, error handler
│   │   ├── models/         # Admin, News, Category, ScrapeLog, Settings
│   │   ├── routes/         # REST API route definitions
│   │   ├── scrapers/       # BaseAdapter + adapters/123TeluguAdapter.js
│   │   ├── services/       # scraperService.js
│   │   ├── utils/          # apiResponse, slugify, seedAdmin, seedCategories
│   │   ├── validators/     # Zod request schemas
│   │   └── app.js          # Express app (Helmet, CORS, rate-limit, cookies)
│   ├── tests/              # Fixture-based unit & integration tests
│   └── server.js
│
├── admin/                  # Next.js 15 App Router + TypeScript + Tailwind CSS
│   ├── app/                # Authenticated CMS pages (Dashboard, News, Scraper, etc.)
│   ├── components/         # AdminLayout, NewsEditor, RichTextEditor, NewsListView
│   ├── contexts/           # AuthContext, ThemeContext (Light/Dark), ToastContext
│   ├── services/           # Centralized API client (credentials: 'include')
│   └── types/              # TypeScript interfaces
│
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 20`
- **MongoDB Atlas** cluster (or MongoDB `>= 6.0` connection string)

---

## Local Setup

### 1. Backend Setup

```bash
cd dakshin-cinema/backend
npm install
cp .env.example .env
```

Edit `dakshin-cinema/backend/.env`:
- `PORT=5050` *(avoids macOS ControlCenter AirPlay conflict on port 5000)*
- `MONGO_URI` — MongoDB Atlas URI (e.g., `dakshin_cinema_v1` database)
- `ADMIN_ORIGIN=http://localhost:3000`
- `JWT_SECRET` — strong random 64-char hex secret
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` — used only by the CLI seeder

Seed the initial super admin and default South Indian cinema categories:

```bash
npm run seed:admin
npm run seed:categories
```

Start the backend:

```bash
npm run dev
```

### 2. Admin Panel Setup

```bash
cd dakshin-cinema/admin
npm install
cp .env.example .env.local
```

Ensure `dakshin-cinema/admin/.env.local` points to your backend:

```env
NEXT_PUBLIC_API_URL=http://localhost:5050/api
```

Start the admin panel:

```bash
npm run dev
```

Open `http://localhost:3000/login` and sign in with your seeded admin credentials.

---

## API Reference

All `/api/*` routes (except `/api/health`, `/api/auth/login`, `/api/auth/logout`) require a valid HTTP-only JWT cookie (`dc_admin_token`).

- **Health**: `GET /api/health`
- **Auth**:
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
  - `PUT /api/auth/profile`
  - `PUT /api/auth/change-password`
- **Dashboard**: `GET /api/dashboard/stats`
- **News**:
  - `GET /api/news` (`page`, `limit`, `status`, `category`, `isScraped`, `trashed`, `search`, `dateFrom`, `dateTo`)
  - `GET /api/news/:id`
  - `POST /api/news`
  - `PUT /api/news/:id`
  - `PATCH /api/news/:id/status`
  - `PATCH /api/news/:id/trash`
  - `PATCH /api/news/:id/restore`
  - `DELETE /api/news/:id`
- **Categories**: `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- **Scraper (123Telugu V1)**: `GET /api/scraper/status`, `GET /api/scraper/logs`, `POST /api/scraper/run`
- **Settings**: `GET /api/settings`, `PUT /api/settings`

---

## Testing & Production Builds

```bash
# Backend unit & integration tests (saved HTML/XML fixtures + auth checks)
cd dakshin-cinema/backend && npm test

# Admin Next.js production build
cd dakshin-cinema/admin && npm run build
```

---

## Production Deployment Notes

1. **Backend**: Set `NODE_ENV=production`, `ADMIN_ORIGIN=https://your-admin-domain.com`, and a strong `JWT_SECRET`. Ensure HTTPS is enabled so `secure: true` HTTP-only cookies are transmitted.
2. **Admin**: Set `NEXT_PUBLIC_API_URL=https://your-api-domain.com/api`, then run `npm run build && npm run start`.
