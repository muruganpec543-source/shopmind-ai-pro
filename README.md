# ShopMind AI (v2, production-style)

Multi-store e-commerce platform with five tool-using AI agents.

**Stack:** FastAPI · PostgreSQL · SQLAlchemy 2 · Alembic · LangGraph · Google Gemini · Next.js 14 · TypeScript · Tailwind

## Look & feel
Colourful gradient theme, hero banner, category chips, product cards with illustrated SVG images in `frontend/public/images` (swap them for real photos by editing a product's image URL; products without an image get a gradient + emoji).

## What's new vs v1
| Area | v2 |
|---|---|
| Architecture | Layered: api → services → models; versioned `/api/v1` |
| Auth | Short-lived access JWT (memory) + rotating refresh token in httpOnly cookie, replay detection, roles (`customer`, `store_owner`, `admin`) |
| Multi-store | Real `Store` / `Category` models; cart checkout splits into one order per store |
| Cart | Server-side, per user, stock-validated |
| Orders | Row-locked stock decrement, status workflow (pending → confirmed → shipped → delivered / cancelled), cancel restores stock |
| AI agents | Gemini **function calling**: agents query live DB tools (catalog, stock, *your* orders, store policies). Cancelling an order needs explicit customer confirmation. Conversation history is stored and used as context |
| Admin | Dashboard: stats, low-stock, product CRUD, order status management (store owners are scoped to their store) |
| Ops | JSON logs + request IDs, rate limiting, security headers, `/health` + `/ready`, CI, pytest suite |

## Run frontend and backend separately

The frontend and backend are independent applications. Run them in two terminals.

### Terminal 1 — backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env
# Edit .env with your PostgreSQL URL, Gemini key, and secret key.
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL: http://localhost:8000  
API docs: http://localhost:8000/docs

### Terminal 2 — frontend

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Frontend URL: http://localhost:3000

The frontend reads `NEXT_PUBLIC_API_URL` from `frontend/.env.local`. The default is `http://localhost:8000`.

## Tests and checks

Run the backend tests from `backend`:

```bash
pytest -q
```

Run frontend checks from `frontend`:

```bash
npm run typecheck
npm run build
```

Demo logins (created when `SEED_DEMO_DATA=true`, password = `ADMIN_PASSWORD`):
- `admin@shopmind.ai` – admin
- `owner@techhub.test` – owner of TechHub (sees only their store's dashboard)
- Register any new account to act as a customer.

## Before going to production
1. **Create the first migration** (the repo ships Alembic config but no revision, because it must be generated against your DB):
   `cd backend && alembic revision --autogenerate -m "initial" && alembic upgrade head`
   then set `AUTO_CREATE_TABLES=false`, `SEED_DEMO_DATA=false`.
2. Set `ENVIRONMENT=production`, a random `SECRET_KEY` (32+ chars), `COOKIE_SECURE=true`, serve over HTTPS, and set `FRONTEND_URL` to your real origin (the API is cookie-based, so frontend and API should share a site, e.g. `app.example.com` and `api.example.com`).
3. The rate limiter is in-memory per process; use Redis (or a gateway) when running several instances.
4. Real payments are intentionally out of scope: add a payment provider (e.g. Stripe) before the "pending" → "confirmed" step.

## Deploy to Render + Vercel

The backend and frontend deploy independently:

1. Push this repository to GitHub.
2. In Render, create a Blueprint from `render.yaml`. The Blueprint creates the API service and prompts for the existing PostgreSQL `DATABASE_URL`.
3. When Render asks for environment values, enter:
   - `DATABASE_URL`: the existing Render PostgreSQL external database URL with `?options=-csearch_path%3Dshopmind`
   - `FRONTEND_URL`: the Vercel production URL (for example `https://shopmind.vercel.app`)
   - `GEMINI_API_KEY`: your Gemini API key (can be blank if chat is not needed)
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: optional admin bootstrap credentials
4. In Vercel, import the same repository and set the **Root Directory** to `frontend`.
5. In Vercel, add `NEXT_PUBLIC_API_URL` with the Render API URL, without a trailing slash (for example `https://shopmind-api.onrender.com`).
6. Deploy the frontend, then update Render's `FRONTEND_URL` to the exact Vercel production URL and redeploy the API.

The included Render Blueprint enables table creation, demo seed data, and the one-click demo login for a first deployment. It uses a dedicated `shopmind` PostgreSQL schema so it can safely share an existing database. Create that schema first (`CREATE SCHEMA IF NOT EXISTS shopmind`) and append `?options=-csearch_path%3Dshopmind` to the external database URL. After confirming the app works, set `AUTO_CREATE_TABLES=false` and `SEED_DEMO_DATA=false` in Render. Set `DEMO_LOGIN_ENABLED=false` when demo access should be disabled. For a real production database, create and run the Alembic migration before disabling table creation.

## Structure
```
backend/app/{core,db,models,schemas,services,agents,api/v1}
backend/tests          pytest (auth, commerce rules, RBAC, chat with mocked LLM)
frontend/{app,components,lib}
```
