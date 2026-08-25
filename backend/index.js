require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const pool = require('./db/pool');
const { generateTokens, storeRefreshToken, SUBSCRIPTION_FEATURE_FLAGS } = require('./middleware/auth');
const { PLAN_FEATURE_FLAGS } = require('./middleware/rbac');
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
const { logAction } = require('./utils/audit');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
app.use(cors({ origin: FRONTEND_URL, credentials: true }));

app.use(express.json());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many login attempts. Please try again in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    system: 'AI Powered Multi-Tenant Library Operating System (Backend Express API)',
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  });
});

// Authentication Endpoint — real DB-backed login
app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.password_hash, u.full_name, u.role,
              t.subscription_tier, t.name AS tenant_name, t.subdomain
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1 AND u.is_active = true AND (u.tenant_id IS NULL OR t.is_active = true)
       LIMIT 1`,
      [email]
    );

    const dbUser = result.rows[0];

    if (!dbUser) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passwordMatches = await bcrypt.compare(password, dbUser.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = {
      id: dbUser.id,
      tenant_id: dbUser.tenant_id,
      email: dbUser.email,
      full_name: dbUser.full_name,
      role: dbUser.role,
      subscription_tier: dbUser.subscription_tier || 'basic',
      tenant_name: dbUser.tenant_name || 'Platform Admin',
      subdomain: dbUser.subdomain || 'platform'
    };

    const tokens = generateTokens(user);
    await storeRefreshToken(user.id, user.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    await logAction({
      tenantId: user.tenant_id,
      userId: user.id,
      action: 'LOGIN',
      resourceType: 'users',
      resourceId: user.id,
      details: {},
      ipAddress: req.ip
    });

    const activeTier = (user.subscription_tier || 'basic').toLowerCase();
    const flags = Array.from(PLAN_FEATURE_FLAGS[activeTier] || PLAN_FEATURE_FLAGS.basic);

    res.json({
      user,
      tokens,
      featureFlags: flags
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

app.get('/api/subscription/tiers', (req, res) => {
  res.json(SUBSCRIPTION_FEATURE_FLAGS);
});

// Routes
app.use('/api/public', publicRouter);
app.use('/api/books', booksRouter);
app.use('/api/members', membersRouter);
app.use('/api/circulation', circulationRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/erp', erpRouter);
app.use('/api/audit-logs', auditRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/tenant', tenantRouter);
app.use('/api/ai-engine', aiEngineRouter);
app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/staff', staffRouter);
app.use('/api/branches', branchesRouter);
app.use('/api/reservations', reservationsRouter);
app.use('/api/platform/tenants', platformTenantsRouter);
app.use('/api/settings', settingsRouter);

app.use((req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', error: `Route ${req.method} ${req.url} not found` });
});

app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 'BAD_REQUEST', error: 'Malformed JSON in request body' });
  }
  res.status(err.status || 500).json({
    code: err.code || 'INTERNAL_SERVER_ERROR',
    error: process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred.' : (err.message || 'Internal server error')
  });
});

app.listen(PORT, () => {
  console.log(`🚀 AI Library OS Express Backend running on http://localhost:${PORT}`);
});
