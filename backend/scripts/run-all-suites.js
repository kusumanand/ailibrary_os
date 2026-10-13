const { execSync, spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

const suites = [
  'test-phase1-registration-suite.js',
  'test-phase2-payment-suite.js',
  'test-phase3-communication-suite.js',
  'test-phase4-production-hardening-suite.js',
  'test-phase5-deployment-suite.js',
  'test-phase6-uat-suite.js',
  'test-phase7-enterprise-scale-suite.js',
  'test-phase8-ai-intelligence-suite.js',
  'test-phase9-production-certification-suite.js',
  'test-p0-security-suite.js',
  'test-p1-functionality-suite.js',
  'test-rbac-matrix.js',
  'test-full-crud-suite.js',
  'test-guest-management-spec-suite.js',
  'test-dashboard-spec-suite.js',
  'test-budget-suite.js',
  'test-reports-suite.js',
  'test-payment-lifecycle-suite.js',
  'test-main-branch-dashboard-suite.js',
  'test-master-qa-suite.js'
];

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
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

async function run() {
  console.log(`🚀 INITIALIZING TEST HARNESS FOR ALL ${suites.length} PRODUCTION SUITES...\n`);

  let serverProcess = null;
  let logFd = null;
  const logFilePath = path.join(__dirname, '../server-test.log');
  const isAlreadyRunning = await checkServerReady();

  if (!isAlreadyRunning) {
    console.log('⚡ Starting backend server on port 5000 for test runner...');
    logFd = fs.openSync(logFilePath, 'w');
    serverProcess = spawn('node', [path.join(__dirname, '../index.js')], {
      stdio: ['ignore', logFd, logFd],
      env: { ...process.env, PORT: '5000' }
    });

    const ready = await waitForServer(15000);
    if (!ready) {
      console.error('❌ Failed to start backend test server within 15 seconds.');
      try {
        console.error(fs.readFileSync(logFilePath, 'utf8'));
      } catch (_) {}
      if (serverProcess) serverProcess.kill();
      if (logFd) {
        try { fs.closeSync(logFd); } catch (_) {}
        try { fs.unlinkSync(logFilePath); } catch (_) {}
      }
      process.exit(1);
    }
    console.log('✅ Backend test server is online and healthy.\n');
  } else {
    console.log('ℹ️ Existing backend server detected on port 5000.\n');
  }

  let allPassed = true;
  const results = [];

  try {
    try {
      execSync(`node "${path.join(__dirname, 'reset-demo-tiers.js')}"`, { stdio: 'ignore' });
    } catch (_) {}

    for (const suite of suites) {
      process.stdout.write(`▶️  Running ${suite}... `);
      try {
        const suitePath = path.join(__dirname, suite);
        execSync(`node "${suitePath}"`, { stdio: 'pipe', encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024, timeout: 60000 });
        console.log('✅ PASSED');
        results.push({ suite, status: 'PASS' });
      } catch (err) {
        console.log('❌ FAILED');
        // Suites may report failed assertions on stderr and successful
        // assertions on stdout; retain both when a suite has mixed results.
        const output = [err.stdout, err.stderr].filter(Boolean).join('\n');
        console.error(output || err.message);
        results.push({ suite, status: 'FAIL' });
        allPassed = false;
      } finally {
        if (suite.includes('phase8')) {
          try { execSync(`node "${path.join(__dirname, 'reset-demo-tiers.js')}"`, { stdio: 'ignore' }); } catch (_) {}
        }
      }
    }
  } finally {
    if (serverProcess) {
      console.log('\n🛑 Stopping test backend server process...');
      serverProcess.kill();
    }
    if (logFd) {
      try { fs.closeSync(logFd); } catch (_) {}
      try { fs.unlinkSync(logFilePath); } catch (_) {}
    }
  }

  console.log('\n========================================');
  console.log('📊 FINAL TEST SUITE REGRESSION REPORT');
  console.log('========================================');
  console.table(results);

  if (allPassed) {
    console.log(`🎉 ALL ${suites.length} TEST SUITES COMPLETED WITH 100% SUCCESS!`);
    process.exit(0);
  } else {
    console.error('💥 SOME TEST SUITES FAILED!');
    process.exit(1);
  }
}

run();
