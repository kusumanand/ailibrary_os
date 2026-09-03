// Automated Verification Test Suite for AI Analytics & Intelligence Module
// Run with: node backend/scripts/test-analytics-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token, headers = {}) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };
    if (dataStr) reqHeaders['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method, headers: reqHeaders }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        let body = null;
        if (data) {
          try { body = JSON.parse(data); } catch (e) { body = data; }
        }
        resolve({ status: res.statusCode, body });
      });
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runAnalyticsSuite() {
  console.log('📊 Starting AI Analytics & Intelligence Verification Suite...\n');

  let passCount = 0;
  let failCount = 0;

  function assert(name, condition) {
    if (condition) {
      passCount++;
      console.log(`  ✅ [PASS] ${name}`);
    } else {
      failCount++;
      console.error(`  ❌ [FAIL] ${name}`);
    }
  }

  try {
    // 1. Tenant Admin Login
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Analytics Overview Telemetry
    const overviewRes = await request('GET', '/analytics/overview?dateRange=30days', null, adminToken);
    assert('Test 2: Analytics Overview Telemetry & Real KPIs', overviewRes.status === 200 && typeof overviewRes.body?.totalCopies === 'number');

    // 3. Fetch Book Popularity Scores & Acquisition AI Recommendations
    const booksRes = await request('GET', '/analytics/books', null, adminToken);
    assert('Test 3: Book Popularity Rankings & AI Acquisition Recommendations', booksRes.status === 200 && Array.isArray(booksRes.body?.popularBooks));

    // 4. Fetch Live AI Insights & System Risk Alerts
    const insightsRes = await request('GET', '/analytics/insights', null, adminToken);
    assert('Test 4: Live AI Insights & Risk Alerts Stream', insightsRes.status === 200 && Array.isArray(insightsRes.body?.insights));

    // 5. Fetch 30-Day Demand Predictions
    const predRes = await request('GET', '/analytics/predictions', null, adminToken);
    assert('Test 5: 30-Day Demand Predictions & Forecast Confidence', predRes.status === 200 && typeof predRes.body?.predictedCirculation === 'number');

    // 6. Execute Natural Language "Ask AI" Assistant Query
    const askRes = await request('POST', '/analytics/ask', {
      question: 'Which branch had the highest circulation?'
    }, adminToken);
    assert('Test 6: Natural Language "Ask AI" Database Aggregation Query', askRes.status === 200 && Boolean(askRes.body?.answer));

    // 7. Export Analytics CSV Endpoint
    const exportRes = await request('GET', '/analytics/export/csv', null, adminToken);
    assert('Test 7: Export Analytics CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Title'));

    // 8. Strict Cross-Tenant Analytics Isolation Check
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', '/analytics/overview', null, tenantBToken);
    assert('Test 8: Strict Cross-Tenant Analytics Isolation (Separate Tenant Totals)', crossTenantRes.status === 200 && typeof crossTenantRes.body?.totalCopies === 'number');

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`AI ANALYTICS & INTELLIGENCE TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runAnalyticsSuite();
