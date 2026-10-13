# LIBRARICORE — PRODUCTION OPERATIONS & RELIABILITY RUNBOOK

This document defines the authoritative standard operating procedures for operating, deploying, monitoring, and maintaining the LIBRARICORE multi-tenant library management platform in production environments.

---

## 1. Environment Configuration and Secret Management

### Production Secret Hierarchy
All production secrets must be provisioned via an encrypted secret store (AWS Secrets Manager, HashiCorp Vault, or hosting platform environment secret stores). Plaintext secrets must never be committed to source control.

| Environment Variable | Description | Security Requirements |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | TLS enforced (`sslmode=require`), non-default port, least-privilege credentials |
| `JWT_SECRET` | 256-bit cryptographic signing secret for user access tokens | Minimum 64 hexadecimal characters, rotated quarterly |
| `REFRESH_SECRET` | Cryptographic secret for refresh tokens | Distinct from `JWT_SECRET`, strict expiration enforcement |
| `PAYMENT_PROVIDER` | Active gateway (`razorpay` / `stripe`) | Live API keys only in production; sandbox keys in test environments |
| `EMAIL_PROVIDER` | Transactional email provider (`smtp` / `resend` / `ses`) | App password / TLS authenticated |
| `WHATSAPP_PROVIDER` | WhatsApp Business messaging gateway | Webhook verification token secured |

### Secret Verification
Validate that `.env.example` templates contain only dummy placeholders and that real `.env` files remain ignored by Git:
```bash
git ls-files "*.env*" # Must only return .env.example templates
```

---

## 2. Application Startup, Shutdown, and Health/Readiness Checks

### Startup Workflow
1. **Database Readiness:** Confirm PostgreSQL is accepting connections on `PORT 5432`.
2. **Migration Execution:** Run `node backend/db/seed.js` (or `npm run migrate` in `backend`) to ensure the schema is up to date.
3. **PM2 Cluster Initialization:** Start worker processes in cluster mode using `backend/ecosystem.config.js`:
   ```bash
   pm2 start backend/ecosystem.config.js --env production
   ```

### Health & Readiness Probes
The backend exposes two specialized operational telemetry probes:

- **Liveness Probe (`GET /api/health`):**
  - Expected Response: HTTP 200 `{"status": "healthy", "database": "connected"}`
  - Purpose: Validates that the Node process is listening and can communicate with the database pool.
- **Readiness Probe (`GET /api/ready`):**
  - Expected Response: HTTP 200 `{"status": "ready", "database": {"latencyMs": <number>}}`
  - SLA Threshold: Database query latency must remain `< 500ms`.
  - Behavior: Returns HTTP 503 if the database latency exceeds thresholds or connection fails.

### Graceful Shutdown Protocol
When receiving `SIGTERM` or `SIGINT`:
1. The HTTP listener stops accepting new incoming connections.
2. In-flight requests are allowed up to 10 seconds to finish.
3. The PostgreSQL connection pool is drained via `pool.end()`.
4. Process exits cleanly with code `0`.

---

## 3. Database Connectivity and Migration Procedures

### PostgreSQL Configuration
- **Connection Pooling:** Managed via `pg.Pool` with connection pooling parameters configured in `backend/db/pool.js`:
  - Default Pool Size: `25` connections per cluster worker.
  - Idle Timeout: `30,000ms`.
  - Connect Timeout: `10,000ms`.
  - SSL Configuration: Enforced in production (`rejectUnauthorized: false` for managed RDS/Neon/Supabase with certificate chains).

### Migration Execution
Migrations reside sequentially in `backend/db/migrations/` (`010_...sql` through `024_...sql`) alongside modular domain migrations:
```bash
# Execute unapplied migrations sequentially
node backend/db/seed.js
```
Migrations are idempotent and atomic (each migration script wraps changes in an explicit transaction block).

---

## 4. Deployment Procedures

### Pre-Deployment Verification Checklist
1. All 20 production regression suites pass:
   ```bash
   node backend/scripts/run-all-suites.js
   ```
2. Frontend Next.js production bundle compiles cleanly:
   ```bash
   cd frontend && npm run build
   ```
3. Super-Admin Next.js production bundle compiles cleanly:
   ```bash
   cd ../super-admin && npm run build
   ```
4. Git working directory is clean and up to date with `main`.

### Zero-Downtime Deployment Execution
1. **Pull Latest Release:**
   ```bash
   git fetch origin && git checkout tags/<VERSION_TAG>
   ```
2. **Install Production Dependencies:**
   ```bash
   cd backend && npm ci --production
   cd ../frontend && npm ci && npm run build
   cd ../super-admin && npm ci && npm run build
   ```
3. **Apply Database Migrations:**
   ```bash
   node backend/db/seed.js
   ```
4. **Reload PM2 Cluster (Zero-Downtime Rolling Reload):**
   ```bash
   pm2 reload libraricore-backend --update-env
   ```
5. **Verify Operational Health:**
   ```bash
   curl -f http://127.0.0.1:5000/api/health
   curl -f http://127.0.0.1:5000/api/ready
   ```

---

## 5. Rollback Procedures

### Trigger Conditions
- Post-deployment HTTP 5xx error rate exceeds `0.5%` over 5 consecutive minutes.
- `GET /api/ready` latency exceeds `1,500ms` or returns 503.
- Critical transaction processing (circulation, payments) fails.

### Rollback Execution Steps
1. **Revert Application Code:**
   ```bash
   git checkout <PREVIOUS_STABLE_TAG>
   pm2 reload libraricore-backend --update-env
   ```
2. **Frontend Rollback:**
   - Re-deploy previous production build artifacts to CDN / web tier.
3. **Database Schema Rollback:**
   - Backward-compatible migrations require no immediate rollback.
   - For destructive migrations, restore from the pre-deployment snapshot:
     ```bash
     pg_restore --clean --if-exists -d "$DATABASE_URL" pre_deployment_snapshot.dump
     ```
4. **Incident Logging & Triage:**
   - Dump recent error logs:
     ```bash
     pm2 logs libraricore-backend --lines 500 > rollback_incident_logs.txt
     ```

---

## 6. Credential Rotation Protocol

### Rotation Schedules & Standard Operating Procedure
- **JWT Secret (`JWT_SECRET`):**
  - Routine: Rotate every 90 days.
  - Emergency: Immediate rotation upon suspected leakage. Active user sessions will be invalidated and require re-login.
- **Database Credentials (`DATABASE_URL`):**
  - Routine: Rotate bi-annually.
  - Method: Create a secondary PostgreSQL user with identical role permissions. Update `DATABASE_URL` in the secrets vault, execute zero-downtime PM2 reload, verify connection health, and revoke the previous role.
- **Payment & Messaging API Keys (`RAZORPAY_KEY_SECRET`, `STRIPE_SECRET_KEY`, `WHATSAPP_TOKEN`):**
  - Generate secondary API key in provider console.
  - Update production environment vault.
  - Reload backend services and deactivate deprecated key in provider console.

---

## 7. Logging, Troubleshooting, and Operational Verification

### Structured JSON Telemetry
Every API request emits a structured JSON log entry via `structuredLogger` containing:
- `timestamp`: ISO-8601 UTC timestamp
- `level`: `INFO`, `WARN`, or `ERROR`
- `requestId`: Distributed tracing UUID
- `method`, `route`, `status`, `durationMs`
- `tenantId`, `userId`, `ip`

### Common Incident Diagnostics
1. **Port 5000 Already in Use (`EADDRINUSE`):**
   ```powershell
   Get-NetTCPConnection -LocalPort 5000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
   ```
2. **Database Connection Pool Exhaustion:**
   Check active connections in PostgreSQL:
   ```sql
   SELECT count(*), state FROM pg_stat_activity WHERE datname = 'ai_library_os' GROUP BY state;
   ```
3. **Audit Log Inspection:**
   Query high-severity security incidents:
   ```sql
   SELECT created_at, action, severity, details FROM audit_logs WHERE severity IN ('HIGH', 'CRITICAL') ORDER BY created_at DESC LIMIT 25;
   ```
