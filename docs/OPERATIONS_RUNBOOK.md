# LIBRARICORE OPERATIONS RUNBOOK

## 1. Deployment Procedures

### Pre-Deployment Checklist
- Ensure all CI/CD regression tests pass (`node backend/scripts/run-all-suites.js`).
- Verify database migrations are sequentially numbered and applied.
- Confirm environment variables are configured in production secrets manager.
- Verify SSL certificates and reverse proxy routing (Nginx/Cloudflare).

### Zero-Downtime Deployment Execution
1. **Build Artifacts:**
   ```bash
   cd frontend && npm ci && npm run build
   cd ../super-admin && npm ci && npm run build
   cd ../backend && npm ci --production
   ```
2. **Execute Database Migrations:**
   ```bash
   node backend/scripts/migrate.js
   ```
3. **PM2 Cluster Reload:**
   ```bash
   pm2 reload backend/ecosystem.config.js --update-env
   ```
4. **Health Check Validation:**
   - Probe `GET /api/health` for HTTP 200 and database connectivity.
   - Probe `GET /api/ready` for latency < 500ms.

---

## 2. Rollback Procedures

### Trigger Conditions
- Post-deployment error rate exceeds 0.5% over 5 minutes.
- `GET /api/health` or `GET /api/ready` returns 503 or latency > 1500ms.
- Unrecoverable database migration failure.

### Rollback Steps
1. **Revert Application Code:**
   ```bash
   git checkout <PREVIOUS_STABLE_TAG>
   pm2 reload backend/ecosystem.config.js --update-env
   ```
2. **Database Rollback:**
   - If backward-compatible migration: leave schema intact.
   - If destructive schema change: execute migration down script or restore snapshot.
3. **Traffic Reroute:**
   - Shift traffic back to previous stable slot in load balancer.
4. **Post-Mortem Initiation:**
   - Capture logs: `pm2 logs libraricore-backend --lines 500 > rollback_logs.txt`.

---

## 3. Credential Rotation Protocol

### Routine & Emergency Rotation Schedules
- **JWT Secret (`JWT_SECRET`):** Rotate quarterly or immediately upon suspected breach. Ensure a 24-hour dual-verification window for active tokens if supported or revoke active sessions.
- **Database Credentials (`DATABASE_URL`):** Rotate bi-annually. Create a secondary role in PostgreSQL, update backend configuration, reload PM2, and revoke the previous role.
- **Payment & Communication Gateway Keys (`STRIPE_SECRET_KEY`, `RAZORPAY_KEY_SECRET`, `EMAIL_PROVIDER`, `WHATSAPP_TOKEN`):** Rotate in provider dashboard, update production vault, and reload backend worker processes.
