require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');
const pool = require('../db/pool');

const REPO_ROOT = path.resolve(__dirname, '../..');
const BACKEND_DIR = path.resolve(__dirname, '..');
const API_BASE = 'http://127.0.0.1:5000/api';

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failCount++;
  }
}

function resolveDocFile(relPath) {
  const rootCandidate = path.join(REPO_ROOT, relPath);
  if (fs.existsSync(rootCandidate)) return rootCandidate;
  const backendCandidate = path.join(BACKEND_DIR, relPath);
  if (fs.existsSync(backendCandidate)) return backendCandidate;
  return rootCandidate;
}

function checkServerReady() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:5000/api/health', (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkServerReady()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function request(reqPath, options = {}) {
  const res = await fetch(`${API_BASE}${reqPath}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  const headers = {};
  res.headers.forEach((val, key) => { headers[key.toLowerCase()] = val; });
  return { status: res.status, data, headers };
}

async function runPhase5DeploymentSuite() {
  console.log('\n🚀 ================================================================');
  console.log('🚀 RUNNING PHASE 5 PRODUCTION DEPLOYMENT & DEVOPS SUITE');
  console.log('🚀 ================================================================\n');

  let serverProcess = null;
  const isAlreadyRunning = await checkServerReady();

  if (!isAlreadyRunning) {
    console.log('⚡ Starting backend test server on port 5000 for standalone suite run...');
    serverProcess = spawn('node', [path.join(BACKEND_DIR, 'index.js')], {
      stdio: 'ignore',
      env: { ...process.env, PORT: '5000' }
    });

    const ready = await waitForServer(15000);
    if (!ready) {
      if (serverProcess) serverProcess.kill();
      throw new Error('Backend test server failed to start on port 5000 within 15 seconds.');
    }
    console.log('✅ Backend test server is online and healthy.\n');
  }

  try {
    // -------------------------------------------------------------------------
    console.log('\n--- 1. ENVIRONMENT CONFIGURATION & SECRET SAFETY ---');
    // -------------------------------------------------------------------------
    const backendEnvPath = path.join(BACKEND_DIR, '.env.example');
    const backendEnvExample = fs.readFileSync(backendEnvPath, 'utf8');
    assert(backendEnvExample.includes('DATABASE_URL'), 'Backend .env.example contains DATABASE_URL');
    assert(backendEnvExample.includes('JWT_SECRET'), 'Backend .env.example contains JWT_SECRET');
    assert(backendEnvExample.includes('PAYMENT_PROVIDER'), 'Backend .env.example contains PAYMENT_PROVIDER');
    assert(backendEnvExample.includes('EMAIL_PROVIDER'), 'Backend .env.example contains EMAIL_PROVIDER');
    assert(backendEnvExample.includes('WHATSAPP_PROVIDER'), 'Backend .env.example contains WHATSAPP_PROVIDER');
    assert(!backendEnvExample.includes('postgres://postgres:admin123'), 'Backend .env.example does NOT contain hardcoded real secrets');

    const rootEnvPath = path.join(REPO_ROOT, '.env.example');
    const rootEnvExample = fs.readFileSync(rootEnvPath, 'utf8');
    assert(rootEnvExample.includes('NEXT_PUBLIC_API_URL'), 'Root .env.example contains NEXT_PUBLIC_API_URL');
    assert(rootEnvExample.includes('NEXT_PUBLIC_SHOW_DEMO=false'), 'Production demo accounts disabled by default in template');

    // -------------------------------------------------------------------------
    console.log('\n--- 2. PRODUCTION CI/CD & PROCESS MANAGEMENT ---');
    // -------------------------------------------------------------------------
    const ciWorkflowPath = path.join(REPO_ROOT, '.github/workflows/ci-cd.yml');
    const ciWorkflow = fs.readFileSync(ciWorkflowPath, 'utf8');
    assert(ciWorkflow.includes('actions/checkout@v4'), 'CI/CD pipeline configures checkout action');
    assert(ciWorkflow.includes('run-all-suites.js'), 'CI/CD pipeline runs master regression runner');
    assert(ciWorkflow.includes('npm run build'), 'CI/CD pipeline builds Next.js production bundle');

    const ecosystemConfigPath = path.join(BACKEND_DIR, 'ecosystem.config.js');
    const ecosystemConfig = fs.readFileSync(ecosystemConfigPath, 'utf8');
    assert(ecosystemConfig.includes('libraricore-backend'), 'PM2 ecosystem configures backend application');
    assert(ecosystemConfig.includes('exec_mode: \'cluster\''), 'PM2 ecosystem configures cluster execution mode');

    // -------------------------------------------------------------------------
    console.log('\n--- 3. PRODUCTION HEALTH & READINESS PROBES ---');
    // -------------------------------------------------------------------------
    const healthRes = await request('/health');
    assert(healthRes.status === 200, 'GET /api/health probe returns 200 OK');
    assert(healthRes.data.status === 'healthy', 'Health status is healthy');
    assert(healthRes.data.database === 'connected', 'Database connection status is connected');

    const readyRes = await request('/ready');
    assert(readyRes.status === 200, 'GET /api/ready probe returns 200 OK');
    assert(readyRes.data.status === 'ready', 'Readiness status is ready');
    assert(typeof readyRes.data.database.latencyMs === 'number' && readyRes.data.database.latencyMs < 500, 'Database latency is within practical production SLA (< 500ms)');

    // -------------------------------------------------------------------------
    console.log('\n--- 4. PRODUCTION OPERATIONS & DISASTER RECOVERY RUNBOOK ---');
    // -------------------------------------------------------------------------
    const runbookPath = resolveDocFile('docs/OPERATIONS_RUNBOOK.md');
    const runbook = fs.readFileSync(runbookPath, 'utf8');
    assert(runbook.includes('Deployment Procedures'), 'Operations Runbook documents standard deployment flow');
    assert(runbook.includes('Rollback Procedures'), 'Operations Runbook documents rollback procedures');
    assert(runbook.includes('Credential Rotation Protocol'), 'Operations Runbook documents credential rotation');

    const drDocPath = resolveDocFile('docs/BACKUP_AND_DISASTER_RECOVERY.md');
    const drDoc = fs.readFileSync(drDocPath, 'utf8');
    assert(drDoc.includes('PostgreSQL Logical Backups'), 'Disaster recovery runbook documents logical backups');
    assert(drDoc.includes('Point-In-Time Recovery'), 'Disaster recovery runbook documents PITR');

    console.log('\n================================================================');
    console.log(`🏁 PHASE 5 TEST SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
    console.log('================================================================\n');

    return failCount === 0;
  } finally {
    if (serverProcess) {
      console.log('🛑 Stopping standalone backend test server process...');
      serverProcess.kill();
    }
    await pool.end().catch(() => {});
  }
}

runPhase5DeploymentSuite()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((err) => {
    console.error('Phase 5 Test Suite Error:', err);
    process.exit(1);
  });
