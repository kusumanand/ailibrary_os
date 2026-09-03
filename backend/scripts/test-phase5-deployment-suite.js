require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const path = require('path');
const pool = require('../db/pool');

const API_BASE = 'http://localhost:5000/api';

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

  // -------------------------------------------------------------------------
  console.log('\n--- 1. ENVIRONMENT CONFIGURATION & SECRET SAFETY ---');
  // -------------------------------------------------------------------------
  const backendEnvExample = fs.readFileSync(path.join(__dirname, '../.env.example'), 'utf8');
  assert(backendEnvExample.includes('DATABASE_URL'), 'Backend .env.example contains DATABASE_URL');
  assert(backendEnvExample.includes('JWT_SECRET'), 'Backend .env.example contains JWT_SECRET');
  assert(backendEnvExample.includes('PAYMENT_PROVIDER'), 'Backend .env.example contains PAYMENT_PROVIDER');
  assert(backendEnvExample.includes('EMAIL_PROVIDER'), 'Backend .env.example contains EMAIL_PROVIDER');
  assert(backendEnvExample.includes('WHATSAPP_PROVIDER'), 'Backend .env.example contains WHATSAPP_PROVIDER');
  assert(!backendEnvExample.includes('postgres://postgres:admin123'), 'Backend .env.example does NOT contain hardcoded real secrets');

  const rootEnvExample = fs.readFileSync(path.join(__dirname, '../../.env.example'), 'utf8');
  assert(rootEnvExample.includes('NEXT_PUBLIC_API_URL'), 'Root .env.example contains NEXT_PUBLIC_API_URL');
  assert(rootEnvExample.includes('NEXT_PUBLIC_SHOW_DEMO=false'), 'Production demo accounts disabled by default in template');

  // -------------------------------------------------------------------------
  console.log('\n--- 2. PRODUCTION CI/CD & PROCESS MANAGEMENT ---');
  // -------------------------------------------------------------------------
  const ciWorkflow = fs.readFileSync(path.join(__dirname, '../../.github/workflows/ci-cd.yml'), 'utf8');
  assert(ciWorkflow.includes('actions/checkout@v4'), 'CI/CD pipeline configures checkout action');
  assert(ciWorkflow.includes('run-all-suites.js'), 'CI/CD pipeline runs master regression runner');
  assert(ciWorkflow.includes('npm run build'), 'CI/CD pipeline builds Next.js production bundle');

  const ecosystemConfig = fs.readFileSync(path.join(__dirname, '../ecosystem.config.js'), 'utf8');
  assert(ecosystemConfig.includes('ai-library-os-backend'), 'PM2 ecosystem configures backend application');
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
  const runbook = fs.readFileSync(path.join(__dirname, '../../docs/OPERATIONS_RUNBOOK.md'), 'utf8');
  assert(runbook.includes('Deployment Procedures'), 'Operations Runbook documents standard deployment flow');
  assert(runbook.includes('Rollback Procedures'), 'Operations Runbook documents rollback procedures');
  assert(runbook.includes('Credential Rotation Protocol'), 'Operations Runbook documents credential rotation');

  const drDoc = fs.readFileSync(path.join(__dirname, '../../docs/BACKUP_AND_DISASTER_RECOVERY.md'), 'utf8');
  assert(drDoc.includes('PostgreSQL Logical Backups'), 'Disaster recovery runbook documents logical backups');
  assert(drDoc.includes('Point-In-Time Recovery'), 'Disaster recovery runbook documents PITR');

  console.log('\n================================================================');
  console.log(`🏁 PHASE 5 TEST SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase5DeploymentSuite().catch(err => {
  console.error('Phase 5 Test Suite Error:', err);
  process.exit(1);
});
