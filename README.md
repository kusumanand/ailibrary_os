# AI Library OS — Enterprise Multi-Tenant SaaS Platform

## Quick Start (Local Node.js & PostgreSQL)

### 1. Prerequisites
- **Node.js**: v18+ installed
- **PostgreSQL**: Local server running on port `5432` with a database named `ai_library_os`

### 2. Backend Setup
```bash
cd backend
npm install
npm run dev
```
To seed or run migrations on your local database:
```bash
cd backend
node db/seed.js
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Verified before delivery
- All settings, holidays, plans, and authorization endpoints tested against local Postgres.
- Next.js build succeeds with zero errors.
