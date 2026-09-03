/**
 * Structured Production Request Logger Middleware
 * Emits clean, machine-readable JSON logs for telemetry and audit.
 * Strictly sanitizes and strips any secrets or sensitive payloads.
 */
function structuredLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const isError = res.statusCode >= 400;

    // Exclude noisy telemetry health polls from debug logs unless in error
    if ((req.path === '/api/health' || req.path === '/api/ready') && res.statusCode === 200) {
      return;
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      level: res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO',
      requestId: req.id || 'unknown',
      method: req.method,
      route: req.baseUrl ? `${req.baseUrl}${req.path}` : req.path,
      status: res.statusCode,
      durationMs: duration,
      tenantId: req.tenantId || req.user?.tenantId || null,
      userId: req.user?.userId || null,
      ip: req.ip || req.connection?.remoteAddress
    };

    if (process.env.NODE_ENV === 'production') {
      console.log(JSON.stringify(logEntry));
    } else {
      const color = res.statusCode >= 500 ? '\x1b[31m' : res.statusCode >= 400 ? '\x1b[33m' : '\x1b[32m';
      console.log(`${color}[${logEntry.level}]\x1b[0m ${logEntry.method} ${logEntry.route} ${logEntry.status} (${logEntry.durationMs}ms) [req: ${logEntry.requestId}]`);
    }
  });

  next();
}

module.exports = structuredLogger;
