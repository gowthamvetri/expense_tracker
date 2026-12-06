# Enpence — Family Expense Tracker

A full-stack shared household ledger built with **Next.js (App Router)**, **Tailwind CSS**, **shadcn/ui**, **TanStack Query**, **NestJS**, and **MongoDB**.

## Repository Structure

```text
enpence/
├── api/                 # NestJS REST API (/api/v1)
├── web/                 # Next.js App Router frontend (proxies /api/v1/* -> API)
├── docs/DECISIONS.md    # Architecture decisions
├── docker-compose.yml   # Local MongoDB replica set + API + Web
└── .gitlab-ci.yml       # Lint, typecheck, test, and build pipeline
```

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

- Web UI: http://localhost:3000
- API Health: http://localhost:4000/api/v1/health

## Local Development

### 1. Start MongoDB Replica Set
Ensure MongoDB is running as a replica set (`rs0`) for transactions:
```bash
docker compose up -d mongo
```

### 2. Run the API
```bash
cd api
cp .env.example .env
npm install
npm run start:dev
```

### 3. Run the Web App
```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

## Testing

### Backend (Unit + E2E with in-memory MongoDB replica set)
```bash
cd api
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

### Frontend
```bash
cd web
npm run typecheck
npm run lint
npm test
npm run build
```
# expense_tracker
# expense_tracker
# expense_tracker
# expense_tracker
