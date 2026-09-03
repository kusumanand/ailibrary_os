# AI Library OS — Operations & Production Runbook

## 1. Deployment Procedures
- Pull latest production branch.
- Install backend dependencies: `cd backend && npm ci --production`.
- Install frontend dependencies: `cd frontend && npm ci`.
- Build Next.js production artifact: `cd frontend && npm run build`.
- Run database migrations: `npm run migrate` or execute SQL migration patches.
- Start or reload backend cluster with PM2: `pm2 reload ecosystem.config.js`.
- Verify health checks: `GET /api/health` and `GET /api/ready`.

## 2. Rollback Procedures
- Revert Git commit: `git revert HEAD --no-edit` or checkout previous release tag.
- If database migrations need rollback, execute down-migration script.
- Rebuild frontend bundle: `cd frontend && npm run build`.
- Gracefully reload PM2 processes: `pm2 reload ecosystem.config.js`.
- Verify readiness probes: `curl http://localhost:5000/api/ready`.

## 3. Credential Rotation Protocol
- Update `DATABASE_URL` password in PostgreSQL and `backend/.env`.
- Rotate `JWT_SECRET` and `REFRESH_SECRET` in `backend/.env` with 64-character random cryptographic tokens.
- Update payment gateway API keys (e.g. Razorpay/Stripe) in environment variables.
- Trigger zero-downtime PM2 reload.
