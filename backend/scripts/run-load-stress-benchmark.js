require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

const API_BASE = process.env.API_URL || 'http://127.0.0.1:5000/api';

async function request(path, options = {}) {
  const start = performance.now();
  let status = 0;
  let ok = false;
  let errorMsg = null;

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    status = res.status;
    ok = res.ok;
    const body = await res.json().catch(() => ({}));
    const latency = performance.now() - start;
    return { ok, status, latency, body };
  } catch (err) {
    const latency = performance.now() - start;
    return { ok: false, status: 0, latency, error: err.message };
  }
}

function calculatePercentiles(latencies) {
  if (!latencies || latencies.length === 0) return { min: 0, p50: 0, p95: 0, p99: 0, max: 0 };
  const sorted = [...latencies].sort((a, b) => a - b);
  const getP = (p) => {
    const idx = Math.min(Math.floor((p / 100) * sorted.length), sorted.length - 1);
    return Math.round(sorted[idx] * 100) / 100;
  };
  return {
    min: Math.round(sorted[0] * 100) / 100,
    p50: getP(50),
    p95: getP(95),
    p99: getP(99),
    max: Math.round(sorted[sorted.length - 1] * 100) / 100
  };
}

async function runWorkerQueue(tasks, concurrency) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < tasks.length) {
      const taskIdx = index++;
      const taskFn = tasks[taskIdx];
      const res = await taskFn();
      results.push(res);
    }
  }

  const workers = Array.from({ length: concurrency }).map(() => worker());
  await Promise.all(workers);
  return results;
}

async function executeBenchmark() {
  console.log('⚡ =====================================================================');
  console.log('⚡ LIBRARICORE PRODUCTION LOAD, STRESS & CAPACITY BENCHMARK SUITE');
  console.log('⚡ =====================================================================\n');

  // Authenticate Admin
  const authRes = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' })
  });

  if (!authRes.ok) {
    console.error('❌ Failed to authenticate benchmark user. Ensure server is running and demo accounts are enabled.');
    process.exit(1);
  }

  const token = authRes.body.tokens.accessToken;
  const authHeaders = { Authorization: `Bearer ${token}` };

  const endpoints = [
    { name: 'POST /auth/login', fn: () => request('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' }) }) },
    { name: 'GET /dashboard/overview', fn: () => request('/dashboard/overview?branchId=all', { headers: authHeaders }) },
    { name: 'GET /branches', fn: () => request('/branches', { headers: authHeaders }) },
    { name: 'GET /books (catalog)', fn: () => request('/books?limit=20&branchId=all', { headers: authHeaders }) },
    { name: 'GET /members (registry)', fn: () => request('/members?limit=20&branchId=all', { headers: authHeaders }) },
    { name: 'GET /circulation (loans)', fn: () => request('/circulation?branchId=all', { headers: authHeaders }) },
    { name: 'GET /analytics/overview', fn: () => request('/analytics/overview', { headers: authHeaders }) }
  ];

  const tiers = [
    { name: 'Tier 1: Baseline Load', concurrency: 5, totalRequests: 140 },
    { name: 'Tier 2: Medium Scaled Load', concurrency: 25, totalRequests: 350 },
    { name: 'Tier 3: Peak Stress Load', concurrency: 50, totalRequests: 700 }
  ];

  const reportData = [];

  for (const tier of tiers) {
    console.log(`\n▶️  Running ${tier.name} (Concurrency: ${tier.concurrency}, Total Requests: ${tier.totalRequests})...`);
    const initialMem = process.memoryUsage();
    const startTime = performance.now();

    // Create tasks evenly across endpoints
    const tasks = [];
    for (let i = 0; i < tier.totalRequests; i++) {
      const ep = endpoints[i % endpoints.length];
      tasks.push(async () => {
        const res = await ep.fn();
        return { endpoint: ep.name, latency: res.latency, ok: res.ok, status: res.status };
      });
    }

    const results = await runWorkerQueue(tasks, tier.concurrency);
    const durationSec = (performance.now() - startTime) / 1000;
    const finalMem = process.memoryUsage();

    const successCount = results.filter(r => r.ok).length;
    const failCount = results.length - successCount;
    const errorRate = (failCount / results.length) * 100;
    const throughput = Math.round((results.length / durationSec) * 100) / 100;

    const allLatencies = results.map(r => r.latency);
    const percentiles = calculatePercentiles(allLatencies);

    const memDeltaMb = Math.round(((finalMem.heapUsed - initialMem.heapUsed) / (1024 * 1024)) * 100) / 100;

    const tierSummary = {
      tier: tier.name,
      concurrency: tier.concurrency,
      totalRequests: tier.totalRequests,
      durationSec: Math.round(durationSec * 100) / 100,
      throughputRps: throughput,
      minMs: percentiles.min,
      p50Ms: percentiles.p50,
      p95Ms: percentiles.p95,
      p99Ms: percentiles.p99,
      maxMs: percentiles.max,
      errorRate: `${errorRate.toFixed(2)}%`,
      heapUsedMb: Math.round((finalMem.heapUsed / (1024 * 1024)) * 100) / 100,
      poolTotal: pool.totalCount,
      poolIdle: pool.idleCount,
      poolWaiting: pool.waitingCount
    };

    reportData.push(tierSummary);
    console.log(`   ✓ Completed in ${tierSummary.durationSec}s | Throughput: ${tierSummary.throughputRps} req/s | p50: ${tierSummary.p50Ms}ms | p95: ${tierSummary.p95Ms}ms | Errors: ${tierSummary.errorRate}`);
  }

  console.log('\n=====================================================================');
  console.log('📊 PERFORMANCE, LATENCY & CAPACITY BENCHMARK SUMMARY');
  console.log('=====================================================================');
  console.table(reportData);

  // Return non-zero if error rate > 1%
  const hasErrors = reportData.some(r => parseFloat(r.errorRate) > 1.0);
  if (hasErrors) {
    console.error('❌ Benchmark experienced abnormal error rates (> 1%)!');
    process.exit(1);
  } else {
    console.log('🎉 ALL LOAD & CAPACITY BENCHMARKS PASSED RELIABLY WITH < 1% ERROR RATE!');
  }

  await pool.end().catch(() => {});
}

executeBenchmark().catch(err => {
  console.error('Benchmark fatal error:', err);
  process.exit(1);
});
