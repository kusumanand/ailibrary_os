require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./db/pool');
const { SUBSCRIPTION_FEATURE_FLAGS } = require('./middleware/auth');
const booksRouter = require('./routes/books');
const membersRouter = require('./routes/members');
const circulationRouter = require('./routes/circulation');
const notificationsRouter = require('./routes/notifications');
const erpRouter = require('./routes/erp');
const auditRouter = require('./routes/audit');
const analyticsRouter = require('./routes/analytics');
const tenantRouter = require('./routes/tenant');
const aiEngineRouter = require('./routes/ai-engine');
const authRouter = require('./routes/auth');
const publicRouter = require('./routes/public');
const dashboardRouter = require('./routes/dashboard');
const staffRouter = require('./routes/staff');
const branchesRouter = require('./routes/branches');
const reservationsRouter = require('./routes/reservations');
const platformTenantsRouter = require('./routes/platform-tenants');
const settingsRouter = require('./routes/settings');
const searchRouter = require('./routes/search');
const communityRouter = require('./routes/community');
const { guestsRouter, guestVisitsRouter, guestRequestsRouter, guestEnquiriesRouter, guestEventsRouter } = require('./routes/guest-management');
const shelvesRouter = require('./routes/shelves');
const kioskRouter = require('./routes/kiosk');
const digitalRouter = require('./routes/digital');
const memberPortalRouter = require('./routes/member_portal');
const bookCopiesRouter = require('./routes/book-copies');
const membershipPlansRouter = require('./routes/membership-plans');
const rolesRouter = require('./routes/roles');
const permissionsRouter = require('./routes/permissions');
const paymentsRouter = require('./routes/payments');
const { logAction } = require('./utils/audit');
const requestIdMiddleware = require('./middleware/requestId');
const structuredLogger = require('./middleware/logger');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

app.use(requestIdMiddleware);
app.use(structuredLogger);
app.use(helmet());

const rawAllowed = [
  process.env.FRONTEND_URL,
  process.env.SUPER_ADMIN_URL,
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001'
];

const allowedOrigins = rawAllowed
  .flatMap(url => (url ? url.split(',').map(s => s.trim()) : []))
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server requests / health checks / local tooling
    if (!origin) {
      return callback(null, true);
    }

    // Exact configured origins
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Allow any localhost / 127.0.0.1 port (e.g. Next.js on 3000, 3001, 3002) and local LAN IPs
    if (
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
      /^https?:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i.test(origin)
    ) {
      return callback(null, true);
    }

    // Allow this project's Vercel deployments
    if (
      /^https:\/\/(?:libraricore-frontend|ailibrary-os-frontend)(?:-[a-z0-9]+-[a-z0-9]+)?\.vercel\.app$/i.test(origin)
    ) {
      return callback(null, true);
    }

    console.warn(`CORS blocked origin: ${origin}`);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Branch-Id', 'X-Tenant-Id', 'X-Request-Id', 'x-branch-id', 'x-tenant-id', 'x-request-id'],
  exposedHeaders: ['X-Request-Id']
}));

app.use(express.json({ limit: process.env.REQUEST_SIZE_LIMIT || '5mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.REQUEST_SIZE_LIMIT || '5mb' }));

// Health Check with Database Connectivity Verification
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    await pool.query('SELECT 1');
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = 'error: ' + (err.message || 'connection failed');
  }

  res.json({
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    system: 'AI Powered Multi-Tenant Library Operating System (Backend Express API)',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    requestId: req.id
  });
});

// Readiness Probe — Checks database latency and critical service readiness
app.get('/api/ready', async (req, res) => {
  const start = Date.now();
  try {
    const dbRes = await pool.query('SELECT NOW() AS server_time, COUNT(*)::int AS tenant_count FROM tenants WHERE is_active = true');
    const latency = Date.now() - start;

    res.json({
      status: 'ready',
      database: {
        status: 'connected',
        latencyMs: latency,
        activeTenants: dbRes.rows[0]?.tenant_count || 0
      },
      system: 'LIBRARICORE Production Core',
      timestamp: new Date().toISOString(),
      requestId: req.id
    });
  } catch (err) {
    res.status(503).json({
      status: 'not_ready',
      database: {
        status: 'disconnected',
        error: 'Database connection check failed'
      },
      timestamp: new Date().toISOString(),
      requestId: req.id
    });
  }
});

app.get('/api/subscription/tiers', (req, res) => {
  res.json(SUBSCRIPTION_FEATURE_FLAGS);
});

// Routes
app.use('/api/public', publicRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/plans', paymentsRouter);
app.use('/api/books', booksRouter);
app.use('/api/book-copies', bookCopiesRouter);
app.use('/api/barcodes', bookCopiesRouter);
app.use('/api/members', membersRouter);
app.use('/api/membership-plans', membershipPlansRouter);
app.use('/api/circulation', circulationRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/erp', erpRouter);
app.use('/api/vendors', erpRouter);
app.use('/api/purchase-orders', erpRouter);
app.use('/api/budgets', erpRouter);
app.use('/api/audit-logs', auditRouter);
app.use('/api/security', auditRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/tenant', tenantRouter);
app.use('/api/ai-engine', aiEngineRouter);
app.use('/api/ai', aiEngineRouter);
app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/staff', staffRouter);
app.use('/api/roles', rolesRouter);
app.use('/api/permissions', permissionsRouter);
app.use('/api/branches', branchesRouter);
app.use('/api/reservations', reservationsRouter);
app.use('/api/platform/tenants', platformTenantsRouter);
app.use('/api/platform', platformTenantsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/search', searchRouter);
app.use('/api/community', communityRouter);
app.use('/api/guest-management', guestsRouter);
app.use('/api/guests', guestsRouter);
app.use('/api/guest-visits', guestVisitsRouter);
app.use('/api/guest-requests', guestRequestsRouter);
app.use('/api/guest-enquiries', guestEnquiriesRouter);
app.use('/api/guest-events', guestEventsRouter);
app.use('/api/shelves', shelvesRouter);
app.use('/api/kiosk', kioskRouter);
app.use('/api/digital', digitalRouter);
app.use('/api/member', memberPortalRouter);
app.use('/api/member-portal', memberPortalRouter);

app.use((req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', error: `Route ${req.method} ${req.url} not found` });
});

app.use((err, req, res, next) => {
  console.error(`[Error] [${req.id || 'unknown'}] Unhandled server error:`, err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 'BAD_REQUEST', error: 'Malformed JSON in request body', requestId: req.id });
  }

  const isProd = process.env.NODE_ENV === 'production';
  const rawMessage = err.message || '';
  const containsSql = /SELECT|INSERT|UPDATE|DELETE|pg_|table|column|relation/i.test(rawMessage);
  const safeMessage = (isProd || containsSql) ? 'An unexpected server error occurred.' : rawMessage;

  res.status(err.status || 500).json({
    code: err.code || 'INTERNAL_SERVER_ERROR',
    error: safeMessage || 'Internal server error',
    requestId: req.id
  });
});

let server = null;
if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`🚀 LIBRARICORE Express Backend running on http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} is already in use by another process.`);
      console.error(`👉 Run 'powershell -Command "Stop-Process -Name node -Force"' or kill the process on port ${PORT} to free it up.`);
      process.exit(1);
    } else {
      console.error('Server startup error:', err);
    }
  });
}

// Graceful Shutdown for Production Orchestrators (Docker, Kubernetes, PM2, Render, Railway)
function handleGracefulShutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
  if (server && typeof server.close === 'function') {
    server.close(() => {
      console.log('✅ Closed active HTTP connections.');
      pool.end().then(() => {
        console.log('✅ Database connection pool drained.');
        process.exit(0);
      }).catch(err => {
        console.error('❌ Error draining pool:', err.message);
        process.exit(1);
      });
    });
  } else {
    pool.end().then(() => {
      console.log('✅ Database connection pool drained.');
      process.exit(0);
    }).catch(() => process.exit(1));
  }

  // Force close after 10s timeout
  setTimeout(() => {
    console.error('⚠️  Graceful shutdown timed out. Forcing process termination.');
    process.exit(1);
  }, 10000).unref();
}

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ [CRITICAL] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('❌ [FATAL] Uncaught Exception:', err);
});

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));

module.exports = { app, server };

