# LIBRARICORE — Enterprise Multi-Tenant SaaS Platform

## Quick Start (Local Node.js & PostgreSQL)

### 1. Prerequisites
- **Node.js**: v18+ installed
- **PostgreSQL**: Local server running on port `5432` with a database named `libraricore` (or configured via `DATABASE_URL`)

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

### 3. Frontend Setup (Tenant & Library OS)
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Super-Admin Setup (Platform Control Plane)
```bash
cd super-admin
npm install
npm run dev
```
Open [http://localhost:3001](http://localhost:3001) in your browser for the standalone Super Admin portal.

## Verified before delivery
- All settings, holidays, plans, and authorization endpoints tested against local Postgres.
- Dedicated Super Admin workspace on Port 3001 with strict SRP and independent Next.js runtime.
- Next.js build succeeds with zero errors.

