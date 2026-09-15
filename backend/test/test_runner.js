/**
 * Master Automated QA Test Runner for LIBRARICORE
 * Executes all 7 test suites, reports detailed results, and computes pass rate.
 */
const { pool, colors } = require('./test_helpers');

const suite01 = require('./01_auth_and_session.test');
const suite02 = require('./02_rbac_and_roles.test');
const suite03 = require('./03_multi_tenant_isolation.test');
const suite04 = require('./04_crud_and_persistence.test');
const suite05 = require('./05_circulation_and_concurrency.test');
const suite06 = require('./06_security_and_negative.test');
const suite07 = require('./07_user_journeys.test');
const suite08 = require('./08_member_portal.test');

async function runAllSuites() {
  console.log(`\n${colors.bright}${colors.magenta}╔══════════════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}║       LIBRARICORE — MASTER PRODUCTION READINESS TEST SUITE               ║${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}╚══════════════════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  const suites = [suite01, suite02, suite03, suite04, suite05, suite06, suite07, suite08];
  const results = [];

  const globalStart = Date.now();

  for (const s of suites) {
    const res = await s.run();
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
  console.log(`  Total Suites Executed : ${suites.length}`);
  console.log(`  Total Test Cases      : ${totalTests}`);
  console.log(`  Passed Tests          : ${colors.green}${totalPassed}${colors.reset}`);
  console.log(`  Failed Tests          : ${totalFailed > 0 ? colors.red + totalFailed + colors.reset : colors.green + '0' + colors.reset}`);
  console.log(`  Pass Rate             : ${totalFailed === 0 ? colors.green : colors.yellow}${passRate}%${colors.reset}`);
  console.log(`  Execution Time        : ${totalDuration}s`);
  console.log(`${colors.bright}${colors.cyan}══════════════════════════════════════════════════════════════════════════${colors.reset}\n`);

  if (totalFailed > 0) {
    console.log(`${colors.bright}${colors.red}Failures Detected:${colors.reset}`);
    results.forEach(r => {
      if (r.failed > 0) {
        console.log(`  Suite: ${r.name}`);
        r.errors.forEach(e => {
          console.log(`    - ${e.description}: ${e.error}`);
        });
      }
    });
  }

  await pool.end();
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
