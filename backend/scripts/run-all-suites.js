const { execSync } = require('child_process');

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
  'test-master-qa-suite.js'
];

console.log('🚀 RUNNING ALL 19 PRODUCTION TEST SUITES SEQUENTIALLY...\n');

let allPassed = true;
const results = [];

for (const suite of suites) {
  process.stdout.write(`▶️  Running ${suite}... `);
  try {
    execSync(`node backend/scripts/${suite}`, { stdio: 'pipe', encoding: 'utf-8' });
    console.log('✅ PASSED');
    results.push({ suite, status: 'PASS' });
  } catch (err) {
    console.log('❌ FAILED');
    console.error(err.stdout || err.stderr || err.message);
    results.push({ suite, status: 'FAIL' });
    allPassed = false;
  }
}

console.log('\n========================================');
console.log('📊 FINAL TEST SUITE REGRESSION REPORT');
console.log('========================================');
console.table(results);

if (allPassed) {
  console.log('🎉 ALL 9 TEST SUITES COMPLETED WITH 100% SUCCESS!');
  process.exit(0);
} else {
  console.error('💥 SOME TEST SUITES FAILED!');
  process.exit(1);
}
