# LIBRARICORE — Enterprise Multi-Tenant Library Operating System

LIBRARICORE is a production-grade, multi-tenant software-as-a-service (SaaS) platform designed for modern libraries, educational institutions, and enterprise learning centers. The system provides an end-to-end operational suite spanning cataloging, circulation, self-service kiosks, multi-branch inventory management, member digital portals, financial budgeting, and a dedicated platform super-admin control plane.

---

## 1. Architecture & Repository Layout

The repository is structured as a modular monorepo containing three independent runtime applications and authoritative operational documentation:

```text
├── .github/
│   └── workflows/ci-cd.yml      # Automated GitHub Actions test, lint, and build pipeline
├── backend/                     # Node.js & Express REST API
│   ├── config/                  # Feature flags and subscription plan tier definitions
│   ├── db/                      # PostgreSQL connection pool, schema, migrations, seed scripts
│   │   └── migrations/          # Sequential numbered SQL migrations (010 to 024)
│   ├── middleware/              # Auth, RBAC, request tracing, and structured logging
│   ├── modules/                 # Modular domain controllers, services, routes, repositories
│   ├── routes/                  # Top-level API route facades
│   ├── scripts/                 # Regression suites, benchmark harnesses, administrative tools
│   ├── services/                # Communication, payments, and AI intelligence engines
│   ├── test/                    # Integration & unit test suites (01 to 18) and test runner
│   ├── docs/                    # Production operational documentation
│   │   ├── OPERATIONS_RUNBOOK.md # Standard operating procedures, deployment & rollback
│   │   └── BACKUP_AND_DISASTER_RECOVERY.md # Backup policies, RPO/RTO SLAs, and PITR recovery
│   ├── ecosystem.config.js      # PM2 production cluster configuration
│   └── index.js                 # Express server bootstrap, middleware, and lifecycle
├── frontend/                    # Next.js 14 App Router (Tenant & Library Workspace)
│   ├── app/                     # Next.js App Router pages and dynamic route segments
│   ├── components/              # Modular UI components grouped by library domain
│   ├── context/                 # Global branch state persistence and switching
│   ├── hooks/                   # Custom UI hooks (useDebounce, useModal)
│   ├── lib/                     # API client, RBAC configuration, receipt generator
│   └── public/                  # Static assets and media
├── super-admin/                 # Standalone Next.js 14 Platform Control Plane (Port 3001)
│   ├── app/                     # Platform governance, dashboard, login, and tenant management
│   ├── components/              # Super-admin metrics, tenant modals, and system telemetry
│   ├── lib/                     # Super-admin API client and session management
│   └── services/                # Health, metrics, plan, tenant, and user APIs
├── .env.example                 # Root environment template
└── README.md                    # Project overview, installation, testing, and architecture
```

---

## 2. Technology Stack

- **Backend Runtime:** Node.js (v18.x or v20.x)
- **API Framework:** Express 4.19 with Helmet security headers, CORS origin filtering, and rate limiting
- **Database:** PostgreSQL 14+ with raw connection pooling via `pg.Pool`
- **Authentication & Security:** Dual-token JWT (Access & Refresh), bcryptjs password hashing, role-based access control (RBAC), and tenant data isolation
- **Frontend Applications:** Next.js 14 (App Router), React 18, Tailwind CSS, Lucide React, Three.js
- **Process Orchestration:** PM2 cluster execution mode (`ecosystem.config.js`)
- **CI/CD:** GitHub Actions workflow with automated Postgres service testing

---

## 3. Prerequisites

Before running the platform locally, ensure the following tools are installed:

- **Node.js**: v18.0.0 or higher (v20.x recommended)
- **npm**: v9.0.0 or higher
- **PostgreSQL**: v14.0 or higher running locally on port `5432`

---

## 4. Local Development Setup

### Step 1: Clone and Configure Environment Files

Copy the provided environment templates for each application:

```bash
# Backend environment configuration
cp backend/.env.example backend/.env

# Frontend environment configuration
cp frontend/.env.example frontend/.env

# Super-Admin environment configuration
cp super-admin/.env.example super-admin/.env
```

Review each `.env` file and configure your local PostgreSQL database URL and JWT secret keys.

### Step 2: Database Initialization & Migrations

Initialize the PostgreSQL database schema, apply all sequential migrations, and seed initial demo accounts:

```bash
cd backend
npm install
node db/seed.js
```

> **Note:** Running `node db/seed.js` is idempotent. It sets up database tables, roles, subscription plan tiers, feature flags, and demo tenant credentials for testing.

### Step 3: Start the Backend API Server

```bash
cd backend
npm run dev
```

The Express API server starts on [http://localhost:5000](http://localhost:5000). Verify service health:
- Liveness probe: `GET http://localhost:5000/api/health`
- Readiness probe: `GET http://localhost:5000/api/ready`

### Step 4: Start the Tenant & Library Frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The primary library workspace is available at [http://localhost:3000](http://localhost:3000).

### Step 5: Start the Super-Admin Control Plane

In a new terminal:

```bash
cd super-admin
npm install
npm run dev
```

The standalone platform control plane runs on [http://localhost:3001](http://localhost:3001).

---

## 5. Available NPM Scripts

### Backend (`/backend`)
- `npm start` — Start the production server with Node.js.
- `npm run dev` — Start the server in watch mode (`node --watch index.js`).
- `npm test` — Run the 18 integration and unit test suites via the built-in test runner.
- `npm run test:suites` — Execute all 20 production regression test suites.
- `npm run seed` — Execute database schema migrations and seed initial tenant/demo data.
- `npm run migrate` — Apply database migrations.

### Frontend (`/frontend`)
- `npm run dev` — Start Next.js development server on port `3000`.
- `npm run build` — Create optimized Next.js production build.
- `npm start` — Run the production Next.js server on port `3000`.
- `npm run lint` — Run ESLint checks across frontend code.

### Super-Admin (`/super-admin`)
- `npm run dev` — Start Next.js development server on port `3001`.
- `npm run build` — Create optimized Next.js production build.
- `npm start` — Run the production Next.js server on port `3001`.
- `npm run lint` — Run ESLint checks across super-admin code.

---

## 6. Testing & Quality Assurance

LIBRARICORE maintains automated test suites to ensure multi-tenant isolation, branch scoping, and circulation state machine integrity:

```bash
# 1. Run Backend Core Test Runner (18 Suites, 160+ Test Cases)
cd backend
npm test

# 2. Run Comprehensive Production Regression Runner (20 Suites)
node backend/scripts/run-all-suites.js

# 3. Lint and Build Frontend Application
cd ../frontend
npm run lint
npm run build

# 4. Lint and Build Super Admin Control Plane
cd ../super-admin
npm run lint
npm run build
```

---

## 7. Security & Multi-Tenancy Model

1. **Tenant Isolation:** All database tables enforce a `tenant_id` foreign key. Middleware validates that requests only query or mutate rows owned by the authenticated tenant.
2. **Branch Scoping:** Multi-branch libraries scope circulation, inventory, and analytics via the `X-Branch-Id` header. Non-admin staff tokens are locked to their assigned physical branch.
3. **Role-Based Access Control (RBAC):** Distinct permission tiers for:
   - **Platform Super-Admin:** Cross-tenant lifecycle, plan provisioning, global analytics.
   - **Tenant Admin:** Library organization settings, staff management, financial overview.
   - **Librarian:** Catalog management, circulation desk, inventory audits.
   - **Assistant Librarian:** Member checkouts, returns, shelf management.
   - **Member:** Personal loans, reservations, wishlist, fines payment.
4. **Token Security:** Access tokens are signed with 256-bit secrets and have short lifespans (15 minutes). Refresh tokens are rotated upon each renewal and stored in secure sessions.

---

## 8. Production Deployment & Operations

For production deployments, refer to the authoritative documentation in the `backend/docs/` directory:

- [Operations & Reliability Runbook](file:///c:/Users/kusum/Projects/AI%20Library%20OS/backend/docs/OPERATIONS_RUNBOOK.md) — Pre-deployment checklist, zero-downtime rolling restart via PM2, health/readiness telemetry probes, rollback workflows, and credential rotation protocols.
- [Backup & Disaster Recovery Policy](file:///c:/Users/kusum/Projects/AI%20Library%20OS/backend/docs/BACKUP_AND_DISASTER_RECOVERY.md) — PostgreSQL logical snapshot automation, WAL archiving, Point-In-Time Recovery (PITR), and RPO/RTO targets.

To start the backend in production using PM2:

```bash
cd backend
pm2 start ecosystem.config.js --env production
```
