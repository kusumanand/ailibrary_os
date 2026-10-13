const { spawn } = require('child_process');
const path = require('path');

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

const SUITE_FILES = [
  '01_auth_and_session.test.js',
  '02_rbac_and_roles.test.js',
  '03_multi_tenant_isolation.test.js',
  '04_crud_and_persistence.test.js',
  '05_circulation_and_concurrency.test.js',
  '06_security_and_negative.test.js',
  '07_user_journeys.test.js',
  '08_member_portal.test.js',
  '09_multi_account_auth.test.js',
  '10_erp_budget_sync.test.js',
  '11_security_audit_logs.test.js',
  '12_password_reset_flow.test.js',
  '13_email_automation_audit.test.js',
  '14_concurrent_token_refresh_and_state.test.js',
  '15_multi_branch_isolation_and_switching.test.js',
  '16_circulation_fines_damaged_lost_reservations.test.js',
  '17_long_running_stability_and_stress.test.js',
  '18_unified_return_transaction_workflow.test.js'
];

function runSuiteInProcess(filename) {
  return new Promise((resolve) => {
    const filePath = path.join(__dirname, filename);
    const start = Date.now();
    const child = spawn(process.execPath, [filePath], {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, NODE_ENV: 'test', API_BASE_URL: 'http://127.0.0.1:5000' },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      const str = data.toString();
      stdout += str;
      process.stdout.write(str);
    });

    child.stderr.on('data', (data) => {
      const str = data.toString();
      stderr += str;
      if (!str.includes('Warning: SECURITY WARNING')) {
        process.stderr.write(str);
      }
    });

    child.on('close', (code) => {
      const duration = ((Date.now() - start) / 1000).toFixed(2);
      // Parse passed/failed from stdout if available
      const match = stdout.match(/Suite Summary:\s*(\d+)\s*passed,\s*(\d+)\s*failed/i);
      const passed = match ? parseInt(match[1], 10) : (code === 0 ? 1 : 0);
      const failed = match ? parseInt(match[2], 10) : (code === 0 ? 0 : 1);
      const total = passed + failed;

      resolve({
        filename,
        code,
        passed,
        failed,
        total: total || (code === 0 ? 1 : 1),
        duration,
        success: code === 0 && failed === 0
      });
    });
  });
}

async function runAllSuites() {
  console.log(`\n${colors.bright}${colors.magenta}╔══════════════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}║       LIBRARICORE — MASTER PRODUCTION READINESS TEST SUITE               ║${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}╚══════════════════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  const results = [];
  const globalStart = Date.now();

  for (const file of SUITE_FILES) {
    const res = await runSuiteInProcess(file);
    results.push(res);
  }

  const totalDuration = ((Date.now() - globalStart) / 1000).toFixed(2);
  const totalTests = results.reduce((sum, r) => sum + r.total, 0);
  const totalPassed = results.reduce((sum, r) => sum + r.passed, 0);
  const totalFailed = results.reduce((sum, r) => sum + r.failed, 0);
  const passRate = totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(1) : 0;

  console.log(`\n${colors.bright}${colors.cyan}══════════════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}                       OVERALL TEST RESULTS SUMMARY                        ${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}══════════════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`  Total Suites Executed : ${SUITE_FILES.length}`);
  console.log(`  Total Test Cases      : ${totalTests}`);
  console.log(`  Passed Tests          : ${colors.green}${totalPassed}${colors.reset}`);
  console.log(`  Failed Tests          : ${totalFailed > 0 ? colors.red + totalFailed + colors.reset : colors.green + '0' + colors.reset}`);
  console.log(`  Pass Rate             : ${totalFailed === 0 ? colors.green : colors.yellow}${passRate}%${colors.reset}`);
  console.log(`  Execution Time        : ${totalDuration}s`);
  console.log(`${colors.bright}${colors.cyan}══════════════════════════════════════════════════════════════════════════${colors.reset}\n`);

  return { totalTests, totalPassed, totalFailed, passRate, results };
}

if (require.main === module) {
  runAllSuites()
    .then(({ totalFailed }) => {
      process.exit(totalFailed > 0 ? 1 : 0);
    })
    .catch(err => {
      console.error('Fatal error during test run:', err);
      process.exit(1);
    });
}

module.exports = runAllSuites;
