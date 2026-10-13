const nodemailer = require('nodemailer');

/**
 * LIBRARICORE Centralized Email Service
 * Single Responsibility: SMTP transporter management, connection verification,
 * error sanitization, and transactional email dispatch.
 */

let transporter = null;
let currentConfigKey = '';

/**
 * Safely resolves and normalizes SMTP configuration from environment variables.
 */
function resolveSmtpConfig() {
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST || null;
  const port = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT, 10) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || process.env.SMTP_SECURE === true || port === 465;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER || null;
  const pass = process.env.SMTP_PASSWORD || process.env.SMTP_PASS || process.env.EMAIL_PASSWORD || null;
  const from = process.env.SMTP_FROM || process.env.EMAIL_FROM || (user && user.includes('@') ? user : 'notifications@ailibraryos.com');
  const provider = (process.env.EMAIL_PROVIDER || '').toLowerCase();

  const isExplicitLive = ['smtp', 'smtp_live', 'ses', 'sendgrid', 'resend', 'gmail'].includes(provider);
  const isExplicitSandbox = provider === 'smtp_sandbox';
  const isConfigured = Boolean(host && user && pass);
  const isSandbox = isExplicitSandbox || (!isExplicitLive && !isConfigured);

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    provider,
    isConfigured,
    isSandbox
  };
}

/**
 * Returns or initializes the Nodemailer transporter instance.
 */
function getTransporter(forceRefresh = false) {
  const config = resolveSmtpConfig();
  const configKey = `${config.host}:${config.port}:${config.secure}:${config.user}`;

  if (!forceRefresh && transporter && currentConfigKey === configKey) {
    return transporter;
  }

  if (!config.isConfigured) {
    transporter = null;
    currentConfigKey = '';
    return null;
  }

  const transportOptions = {
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass
    },
    connectionTimeout: 10000, // 10s timeout
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      rejectUnauthorized: process.env.SMTP_ALLOW_INVALID_CERTS === 'true'
        ? false
        : (process.env.NODE_ENV === 'production')
    }
  };

  // Gmail special optimization
  if (config.provider === 'gmail' || (config.host && config.host.includes('gmail.com'))) {
    transportOptions.service = 'gmail';
  }

  try {
    transporter = nodemailer.createTransport(transportOptions);
    currentConfigKey = configKey;
    return transporter;
  } catch (err) {
    console.error('Failed to initialize Nodemailer transporter:', sanitizeError(err.message));
    transporter = null;
    currentConfigKey = '';
    return null;
  }
}

/**
 * Sanitizes error messages to prevent sensitive secrets or credentials from leaking.
 */
function sanitizeError(msg) {
  if (!msg) return 'Unknown SMTP error';
  let str = String(msg);
  const config = resolveSmtpConfig();
  if (config.pass) {
    str = str.replace(new RegExp(escapeRegex(config.pass), 'g'), '••••••••');
  }
  if (process.env.JWT_SECRET) {
    str = str.replace(new RegExp(escapeRegex(process.env.JWT_SECRET), 'g'), '••••••••');
  }
  return str;
}

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Live SMTP Connection Verification
 * Tests whether credentials and connectivity with the SMTP host are valid.
 */
async function verifyConnection() {
  const config = resolveSmtpConfig();

  if (!config.isConfigured) {
    return {
      success: true,
      configured: false,
      mode: 'Secure Sandbox',
      message: 'SMTP credentials not configured. Operating in deterministic Sandbox mode.'
    };
  }

  const client = getTransporter(true);
  if (!client) {
    return {
      success: false,
      configured: true,
      mode: 'Live SMTP Transport',
      error: 'Failed to create Nodemailer transport client.',
      code: 'TRANSPORT_INIT_FAILED'
    };
  }

  try {
    await client.verify();
    return {
      success: true,
      configured: true,
      mode: 'Live SMTP Transport',
      host: config.host,
      port: config.port,
      secure: config.secure,
      sender: config.from,
      message: `Successfully authenticated and connected to ${config.host}:${config.port}`
    };
  } catch (err) {
    const cleanMsg = sanitizeError(err.message);
    const errCode = err.code || err.responseCode || 'SMTP_VERIFY_ERROR';
    console.warn(`SMTP Verification failed [${errCode}]:`, cleanMsg);
    return {
      success: false,
      configured: true,
      mode: 'Live SMTP Transport',
      error: cleanMsg,
      code: errCode,
      host: config.host,
      port: config.port
    };
  }
}

/**
 * Identifies synthetic, demo, or non-production test email addresses.
 */
function isDemoRecipient(email) {
  if (!email || typeof email !== 'string') return true;
  const clean = email.trim().toLowerCase();
  const demoDomains = [
    'demo-library.com',
    'example.com',
    'example.org',
    'example.net',
    'test.com',
    'test.org',
    'invalid',
    'localhost',
    'sample.com'
  ];
  const isDemoDomain = demoDomains.some(d => clean.endsWith(`@${d}`));
  const isTestPrefix = /^(test|mock|diag|sample)[._-]/i.test(clean) && clean.includes('@');
  return isDemoDomain || isTestPrefix;
}

/**
 * Central Transactional Email Dispatcher
 */
async function sendEmail({ to, subject, text, html, from, replyTo, attachments = [], headers = {}, metadata = {} }) {
  if (!to || typeof to !== 'string' || !to.includes('@')) {
    throw new Error('Valid recipient email address is required');
  }

  const config = resolveSmtpConfig();
  const senderAddress = from || config.from;
  const isDemo = isDemoRecipient(to);
  const isSandbox = config.isSandbox || !config.isConfigured || isDemo;

  // Structured Pre-Dispatch Telemetry Log (Never logs sensitive credentials)
  console.log('[EMAIL_DISPATCH_TELEMETRY]', JSON.stringify({
    emailType: headers['X-Email-Type'] || metadata.eventName || 'TRANSACTIONAL_EMAIL',
    recipient: to,
    subject: subject || 'Notification — LIBRARICORE',
    userId: metadata.userId || null,
    tenantId: metadata.tenantId || null,
    mode: isSandbox ? (isDemo ? 'sandbox_demo_isolated' : 'sandbox') : 'live_smtp',
    timestamp: new Date().toISOString()
  }));

  // Sandbox Mode Handling (when no real SMTP server configured or when recipient is demo/test)
  if (isSandbox) {
    const sandboxMessageId = `msg_sandbox_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    console.log(`[Email Service Sandbox] Dispatched to: ${to} | Subject: "${subject}" | MsgID: ${sandboxMessageId}${isDemo ? ' (Demo Isolated)' : ''}`);
    return {
      success: true,
      sandbox: true,
      messageId: sandboxMessageId,
      deliveredAt: new Date()
    };
  }

  // Live SMTP Transport Dispatch
  const client = getTransporter();
  if (!client) {
    throw new Error('SMTP client transport is unavailable');
  }

  try {
    const info = await client.sendMail({
      from: senderAddress,
      to,
      subject: subject || 'Notification — LIBRARICORE',
      text: text || (html ? html.replace(/<[^>]*>?/gm, '') : ''),
      html: html || undefined,
      replyTo: replyTo || undefined,
      attachments,
      headers
    });

    return {
      success: true,
      sandbox: false,
      messageId: info.messageId,
      response: info.response,
      deliveredAt: new Date()
    };
  } catch (err) {
    const cleanError = sanitizeError(err.message);
    console.error('SMTP sendMail failure:', cleanError);
    throw new Error(`Email delivery failed: ${cleanError}`);
  }
}

/**
 * Returns live status and configuration metadata.
 */
function getStatus() {
  const config = resolveSmtpConfig();
  return {
    provider: config.provider || (config.isConfigured ? 'smtp_live' : 'smtp_sandbox'),
    channel: 'email',
    isConfigured: config.isConfigured,
    fromAddress: config.from,
    host: config.host || 'sandbox.internal',
    port: config.port,
    secure: config.secure,
    mode: config.isConfigured ? 'Live SMTP Transport' : 'Secure Sandbox'
  };
}

module.exports = {
  getTransporter,
  verifyConnection,
  sendEmail,
  getStatus,
  resolveSmtpConfig
};
