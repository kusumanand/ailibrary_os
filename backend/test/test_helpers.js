/**
 * Test Helper Utilities for LIBRARICORE Automated QA Suite
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const pool = require('../db/pool');

function getApiBase() {
  return process.env.API_BASE_URL || 'http://127.0.0.1:5000';
}

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

async function apiRequest(endpoint, options = {}, retries = 3) {
  const url = endpoint.startsWith('http') ? endpoint : `${getApiBase()}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const config = {
    method: options.method || 'GET',
    headers,
    body: options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, { ...config, signal: controller.signal });
      clearTimeout(timeoutId);
      let data;
      const text = await res.text();
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = text;
      }
      return {
        status: res.status,
        headers: Object.fromEntries(res.headers.entries()),
        body: data,
        rawText: text
      };
    } catch (err) {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      return {
        status: 0,
        headers: {},
        body: null,
        error: err.message
      };
    }
  }
}

async function loginUser(email, password = 'Demo@12345') {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password }
  });

  const accessToken = res.body?.tokens?.accessToken || res.body?.accessToken;
  const refreshToken = res.body?.tokens?.refreshToken || res.body?.refreshToken;
  const user = res.body?.user;

  if (res.status === 200 && accessToken) {
    return {
      accessToken,
      refreshToken,
      user,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Tenant-Id': user?.tenant_id || user?.tenantId || ''
      }
    };
  }

  throw new Error(`Login failed for ${email} (status: ${res.status}): ${JSON.stringify(res.body)}`);
}

async function queryDB(sql, params = []) {
  return await pool.query(sql, params);
}

class TestSuite {
  constructor(name) {
    this.name = name;
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
    this.errors = [];
  }

  test(description, fn) {
    this.tests.push({ description, fn });
  }

  async run() {
    console.log(`\n${colors.bright}${colors.cyan}══════════════════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.cyan} RUNNING TEST SUITE: ${this.name}${colors.reset}`);
    console.log(`${colors.bright}${colors.cyan}══════════════════════════════════════════════════════════════════════════${colors.reset}`);

    const startTime = Date.now();

    for (const { description, fn } of this.tests) {
      try {
        await fn();
        this.passed++;
        console.log(`  ${colors.green}✓${colors.reset} ${description}`);
      } catch (err) {
        this.failed++;
        this.errors.push({ description, error: err.message, stack: err.stack });
        console.log(`  ${colors.red}✗${colors.reset} ${description}`);
        console.log(`    ${colors.red}Error: ${err.message}${colors.reset}`);
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n  ${colors.bright}Suite Summary: ${this.passed} passed, ${this.failed} failed (${duration}s)${colors.reset}`);

    return {
      name: this.name,
      total: this.tests.length,
      passed: this.passed,
      failed: this.failed,
      errors: this.errors,
      duration
    };
  }
}

function assert(condition, message = 'Assertion failed') {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual, expected, message = '') {
  if (actual !== expected) {
    throw new Error(`${message || 'Values not equal'} — Expected: ${JSON.stringify(expected)}, Actual: ${JSON.stringify(actual)}`);
  }
}

function assertStatus(res, expectedStatus, message = '') {
  if (res.status !== expectedStatus) {
    throw new Error(`${message || 'HTTP Status Mismatch'} — Expected status ${expectedStatus}, received ${res.status}. Body: ${JSON.stringify(res.body)}`);
  }
}

module.exports = {
  apiRequest,
  loginUser,
  queryDB,
  pool,
  TestSuite,
  assert,
  assertEqual,
  assertStatus,
  colors
};
