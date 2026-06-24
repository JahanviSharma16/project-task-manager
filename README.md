# TaskFlow — Project & Task Management Platform

Production-grade full-stack platform for managing projects and tasks with real-time updates, intelligent search, and AI-generated summaries.

## Features

- User registration & login (JWT + bcrypt)
- Project management (CRUD, team members)
- Task creation, assignment, Kanban board & list views
- Real-time status tracking (Socket.IO + Redis pub/sub)
- Intelligent task search (PostgreSQL full-text + trigram)
- AI-generated task summaries (OpenAI with rule-based fallback)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS v3, Zustand, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16 |
| Cache / Pub-Sub | Redis 7 |
| Real-time | Socket.IO |
| DevOps | Docker, Docker Compose |
| Testing | Jest (backend), Vitest (frontend) |

---

## Quick Start

### Option 1 — Full Docker stack

```bash
git clone <repository-url>
cd task-management
cp .env.example .env
docker compose up --build -d
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost |
| Backend API | http://localhost:3001 |
| Health check | http://localhost:3001/health |

### Option 2 — Local development

```bash
# Start database services
docker compose up postgres redis -d

# Backend
cd backend
npm install
npm run migrate
npm run seed        # optional demo data
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

**Demo login:** `demo@taskflow.com` / `password123`

---

## Docker Setup

Four services defined in `docker-compose.yml`:

| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| `postgres` | postgres:16-alpine | 5432 | Primary database |
| `redis` | redis:7-alpine | 6379 | Cache + pub/sub |
| `backend` | Custom (Node 20) | 3001 | Express API + WebSocket |
| `frontend` | Custom (Nginx) | 80 | React SPA |

```bash
# Start all services
docker compose up --build -d

# Start only DB (for local dev)
docker compose up postgres redis -d

# View logs
docker compose logs -f backend

# Stop everything
docker compose down
```

Environment variables (`.env`):

```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=taskmanagement
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
REDIS_HOST=localhost
REDIS_PORT=6379
PORT=3001
JWT_SECRET=your-secret-key
CORS_ORIGIN=http://localhost:5173
USE_INMEMORY_DB=false
OPENAI_API_KEY=           # optional
```

---

## Architecture Diagram

```mermaid
graph TB
    subgraph Client
        SPA[React SPA<br/>Tailwind + Zustand]
    end

    subgraph Server
        Nginx[Nginx]
        API[Express.js REST API]
        WS[Socket.IO]
    end

    subgraph Data
        PG[(PostgreSQL 16)]
        Redis[(Redis 7)]
    end

    SPA -->|HTTP /api| Nginx
    SPA -->|WebSocket| WS
    Nginx --> API
    API --> PG
    API --> Redis
    WS --> Redis
```

**Database schema:** `users` → `projects` → `tasks`, with `project_members` for team access.

**Real-time flow:** Task update → PostgreSQL → Redis pub/sub → Socket.IO → all connected clients.

**Search:** PostgreSQL `tsvector` + `pg_trgm` with Redis query cache.

**AI summaries:** `POST /api/tasks/:id/summary` → OpenAI GPT-4o-mini (or rule-based fallback) → stored in `tasks.ai_summary`.

---

## API Reference

Base URL: `http://localhost:3001/api`

All protected routes require header: `Authorization: Bearer <token>`

### Auth

| Method | Endpoint | Body |
|--------|----------|------|
| POST | `/auth/register` | `{ email, password, name }` |
| POST | `/auth/login` | `{ email, password }` |
| GET | `/auth/me` | — |

### Projects

| Method | Endpoint | Body |
|--------|----------|------|
| GET | `/projects` | — |
| POST | `/projects` | `{ name, description? }` |
| GET | `/projects/:id` | — |
| PUT | `/projects/:id` | `{ name?, description?, status? }` |
| DELETE | `/projects/:id` | — |
| GET | `/projects/:id/members` | — |
| POST | `/projects/:id/members` | `{ email }` |

### Tasks

| Method | Endpoint | Body |
|--------|----------|------|
| GET | `/projects/:projectId/tasks` | query: `status`, `priority` |
| POST | `/projects/:projectId/tasks` | `{ title, description?, priority?, due_date? }` |
| GET | `/tasks/:id` | — |
| PUT | `/tasks/:id` | `{ title?, status?, priority?, ... }` |
| DELETE | `/tasks/:id` | — |
| GET | `/tasks/search` | query: `q`, `project_id?`, `status?` |
| POST | `/tasks/:id/summary` | — (AI summary) |

### Health

| Method | Endpoint |
|--------|----------|
| GET | `/health` |

### API Collection (Postman)

Import `postman_collection.json` from the repo root into Postman or Insomnia.

---

## Test Report

### Run tests

```bash
# Backend (unit + integration — requires PostgreSQL & Redis)
cd backend && npm test

# Backend unit only
cd backend && npm run test:unit

# Frontend
cd frontend && npm test
```

### Latest results

| Suite | Tests | Status |
|-------|-------|--------|
| Backend unit tests | 9 | ✅ Pass |
| Backend integration tests | 16 | ✅ Pass (requires DB) |
| Frontend unit tests | 7 | ✅ Pass |
| Frontend production build | — | ✅ Pass |

**Backend unit coverage:** auth utils (JWT, bcrypt), error handling, AI rule-based summaries.

**Integration coverage:** full auth lifecycle, project CRUD, task CRUD, search, AI summary, health check.

**Frontend coverage:** status badges, date formatting, constants.

---

## Deployment Instructions

### Production with Docker

```bash
cp .env.example .env
# Set a strong JWT_SECRET:
# openssl rand -base64 64

docker compose up --build -d
```

### Environment checklist

- [ ] Set strong `JWT_SECRET`
- [ ] Set `USE_INMEMORY_DB=false`
- [ ] Configure `OPENAI_API_KEY` for GPT summaries (optional)
- [ ] Use HTTPS reverse proxy (Nginx/Caddy) in production
- [ ] Restrict DB/Redis to internal network

### Database backup

```bash
docker exec taskflow-postgres pg_dump -U postgres taskmanagement > backup.sql
docker exec -i taskflow-postgres psql -U postgres taskmanagement < backup.sql
```

### Cloud options

- **AWS:** ECS Fargate + RDS PostgreSQL + ElastiCache Redis
- **Railway / Render / Fly.io:** Deploy containers with managed PostgreSQL and Redis add-ons

---

## Project Structure

```
task-management/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment config
│   │   ├── controllers/     # Route handlers
│   │   ├── db/              # Pool, migrations, seed, Redis
│   │   ├── middleware/      # Auth, validation, errors
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Helpers
│   │   └── websocket/       # Real-time events
│   ├── tests/               # Unit + integration tests
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── pages/           # Route pages
│   │   ├── services/        # API + Socket clients
│   │   └── store/           # Zustand state
│   └── Dockerfile
├── docker-compose.yml
├── postman_collection.json  # API collection for Postman
├── .env.example
└── README.md
```

---

## Security

- bcrypt password hashing (12 rounds)
- JWT authentication on protected routes
- Rate limiting (200 req / 15 min)
- Helmet security headers
- Input validation (express-validator)
- Parameterized SQL queries
- CORS restricted to configured origin

## License

MIT
