# SecondChance — Household Item Recycling Platform

SecondChance is a full-stack web application that connects people giving away unused household items with community members looking for free, recycled goods.

Built as a structured capstone project featuring:
- **Backend (`secondChance-backend/`)**: Node.js, Express, native MongoDB driver (`mongodb`), JWT + `bcryptjs` authentication, `multer` image uploads, optimistic concurrency control & atomic item claiming, Pino structured logging.
- **Sentiment Microservice (`sentiment/`)**: Node.js, Express, and `natural` NLP library for analyzing item review sentiment.
- **Frontend (`secondChance-frontend/`)**: React 19, Vite, Tailwind CSS v4, React Router, and React Context session management persisted in `localStorage`.
- **Containerization & CI/CD**: Dockerfiles for all services, `docker-compose.yml` with Nginx reverse proxy, and GitHub Actions (`.github/workflows/main.yml`).

---

## Folder Structure

```text
.
├── .github/workflows/main.yml          # CI/CD pipeline (lint, test, build, docker)
├── docker-compose.yml                  # Full-stack local container orchestration
├── .env.example                        # Environment variable template (no secrets)
├── user-story.md                       # Agile user story template (Task 1)
├── secondChance-backend/               # Express + MongoDB REST API
│   ├── app.js                          # Express app & route mounting (Task 7)
│   ├── models/db.js                    # MongoDB connection singleton (Task 4)
│   ├── routes/
│   │   ├── secondChanceItemsRoutes.js  # Items CRUD, upload, claim, reviews (Task 5)
│   │   ├── searchRoutes.js             # Category & compound filters (Task 6)
│   │   └── authRoutes.js               # Register, login, update, me (Task 9)
│   ├── services/                       # Focused business-logic service classes
│   ├── middleware/                     # Auth, upload validation, error handler
│   ├── util/import-mongo/              # Idempotent seed script for 16 items (Task 3)
│   ├── public/images/                  # Curated SVG artwork for the 16 seed items
│   └── tests/                          # Unit & integration tests (Jest + Supertest)
├── sentiment/                          # Express + natural sentiment microservice
│   ├── index.js                        # Sentiment API using natural (Task 8)
│   └── tests/                          # Sentiment service tests
├── secondChance-frontend/              # Vite + React + Tailwind CSS SPA
│   ├── vercel.json                     # SPA rewrite config for Vercel deployment
│   ├── nginx.conf                      # Reverse proxy config for Docker Compose
│   └── src/
│       ├── context/AuthContext.jsx     # Session Context + localStorage persistence
│       ├── services/apiClient.js       # Fetch wrapper with Bearer token handling
│       ├── components/                 # Reusable UI components
│       ├── pages/                      # Landing, Browse, Search, Details, Auth, Profile
│       └── __tests__/                  # Vitest + React Testing Library tests
└── submissions/                        # Saved Coursera submission artifacts
```

---

## Quick Start (Docker Compose)

1. Copy `.env.example` to `.env` and populate `MONGO_URL` and `JWT_SECRET` (never commit `.env`).
2. Seed the 16 sample household items into MongoDB:
   ```bash
   cd secondChance-backend
   npm ci
   MONGO_URL="your-uri" MONGO_DB="secondChance" npm run seed
   ```
3. Build and run all containers:
   ```bash
   docker compose up --build -d
   ```
4. Open [http://localhost:8080](http://localhost:8080).

### Local Development (without Docker)

```bash
# Terminal 1 — Sentiment microservice (:3000)
cd sentiment && npm ci && npm start

# Terminal 2 — Backend API (:3060)
cd secondChance-backend && npm ci && MONGO_URL="your-uri" JWT_SECRET="dev-secret" npm start

# Terminal 3 — Vite frontend (:5173, proxies /api and /images to :3060)
cd secondChance-frontend && npm ci && npm run dev
```

### Deploying to Vercel (Frontend)

Nginx is **only** used by Docker Compose. To deploy the frontend on Vercel:
1. Import this repository into Vercel and set **Root Directory** to `secondChance-frontend`.
2. Vercel auto-detects Vite and uses `secondChance-frontend/vercel.json` for SPA route rewrites.
3. Add environment variable `VITE_API_BASE_URL` pointing to your hosted `secondChance-backend` URL (e.g., on Render, Railway, or Fly.io, where disk uploads and the `sentiment` service run as persistent containers).

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | No | Backend health check |
| `GET` | `/api/secondchance/items` | No | List all household items |
| `GET` | `/api/secondchance/items/:id` | No | Fetch details for a single item |
| `POST` | `/api/secondchance/items` | Optional/Recommended | Create item with optional multipart `file` upload |
| `PUT` | `/api/secondchance/items/:id` | Yes | Update item with optimistic concurrency check (`version`) |
| `POST` | `/api/secondchance/items/:id/claim` | Yes | Atomically claim an available item |
| `POST` | `/api/secondchance/items/:id/reviews` | Yes | Add a sentiment-analyzed review |
| `DELETE` | `/api/secondchance/items/:id` | Yes | Delete an item by `id` |
| `GET` | `/api/secondchance/search` | No | Filter items by `category`, `condition`, `age_years`, `name` |
| `POST` | `/api/secondchance/auth/register` *(alias: `/api/auth/register`)* | No | Register a new user and return JWT |
| `POST` | `/api/secondchance/auth/login` *(alias: `/api/auth/login`)* | No | Authenticate user and return JWT |
| `PUT` | `/api/secondchance/auth/update` *(alias: `/api/auth/update`)* | Yes | Update logged-in user's profile |
| `GET` | `/api/secondchance/auth/me` *(alias: `/api/auth/me`)* | Yes | Verify and return current session user |

---

## Coursera Task Index

| Task | Artifact / File |
|---|---|
| Task 1 (2 pts) | [`user-story.md`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/user-story.md) |
| Task 2 (4 pts) | [GitHub Issues](https://github.com/kiranpimpalkar/backend-nodejs-capstone/issues) & `submissions/userstories.png` |
| Task 3 (2 pts) | `submissions/inserted_items` |
| Task 4 (2 pts) | [`secondChance-backend/models/db.js`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/secondChance-backend/models/db.js) |
| Task 5 (8 pts) | [`secondChance-backend/routes/secondChanceItemsRoutes.js`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/secondChance-backend/routes/secondChanceItemsRoutes.js) |
| Task 6 (2 pts) | [`secondChance-backend/routes/searchRoutes.js`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/secondChance-backend/routes/searchRoutes.js) |
| Task 7 (2 pts) | [`secondChance-backend/app.js`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/secondChance-backend/app.js) |
| Task 8 (2 pts) | [`sentiment/index.js`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/sentiment/index.js) |
| Task 9 (2 pts) | [`secondChance-backend/routes/authRoutes.js`](https://github.com/kiranpimpalkar/backend-nodejs-capstone/blob/main/secondChance-backend/routes/authRoutes.js) |
| Task 10 (2 pts) | `submissions/deployed_landingpage.png` |
| Task 11 (2 pts) | `submissions/mainpage` |
| Task 12 (2 pts) | `submissions/register` |
| Task 13 (2 pts) | `submissions/login` |
| Task 14 (2 pts) | `submissions/item_detail` |
| Task 15 (2 pts) | `submissions/search_item` |
| Task 16 (2 pts) | `submissions/CICD` |
