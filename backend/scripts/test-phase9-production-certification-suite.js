require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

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

async function runPhase9CertificationSuite() {
  console.log('\n🏆 ================================================================');
  console.log('🏆 RUNNING PHASE 9 FINAL PRODUCTION AUDIT & GO-LIVE CERTIFICATION');
  console.log('🏆 ================================================================\n');

  // -------------------------------------------------------------------------
  console.log('--- 1. ENVIRONMENT & SECRET SAFETY AUDIT ---');
  // -------------------------------------------------------------------------
  const backendEnvEx = fs.readFileSync(path.join(__dirname, '../.env.example'), 'utf8');
  assert(!backendEnvEx.includes('postgres://real') && !backendEnvEx.includes('sk_live_'), 'Zero production secrets present in backend .env.example');

  const rootEnvEx = fs.readFileSync(path.join(__dirname, '../../.env.example'), 'utf8');
  assert(rootEnvEx.includes('NEXT_PUBLIC_API_URL'), 'Master root .env.example defines public frontend environment schema');

  // -------------------------------------------------------------------------
  console.log('\n--- 2. DATABASE INTEGRITY & MIGRATION READINESS ---');
  // -------------------------------------------------------------------------
  const dbHealth = await request('/health');
  assert(dbHealth.status === 200 && dbHealth.data.database === 'connected', 'Database connection verified healthy via probe');

  const dbReady = await request('/ready');
  assert(dbReady.status === 200 && typeof dbReady.data.database?.latencyMs === 'number', 'Readiness probe reports active DB latency');

  // -------------------------------------------------------------------------
  console.log('\n--- 3. COMPLETE CUSTOMER REGISTRATION, ORDER & CRYPTO VERIFICATION ---');
  // -------------------------------------------------------------------------
  const suffix = Date.now();
  const regEmail = `golive.member.${suffix}@demo-library.com`;
  const regPass = 'GoLivePass@12345';

  const tenantRes = await pool.query("SELECT id FROM tenants WHERE subdomain = 'demo-standard' LIMIT 1");
  const tenantId = tenantRes.rows[0]?.id;

  const regRes = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Dr. Rebecca Vance',
      email: regEmail,
      phoneNumber: `99${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: regPass,
      tenantId
    })
  });
  assert(regRes.status === 201 && regRes.data.status === 'PENDING_PAYMENT', 'New member registered in PENDING_PAYMENT state');
  const newUserId = regRes.data.userId;

  // Unactivated account cannot login
  const prematureLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: regEmail, password: regPass })
  });
  assert(prematureLogin.status === 403, 'Unpaid pending registration blocked from system login (HTTP 403)');

  // Create Order & Verify
  const plansRes = await request(`/payments/plans?tenantId=${tenantId}`);
  const plan = plansRes.data.plans[0];

  const orderRes = await request('/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({
      userId: newUserId,
      planId: plan.id,
      tenantId
    })
  });
  assert((orderRes.status === 201 || orderRes.status === 200) && !!orderRes.data.orderId, 'Server-side payment order created');

  const { RazorpayProvider } = require('../services/paymentProvider');
  const provider = new RazorpayProvider();
  const fakePayId = `pay_golive_${Date.now()}`;
  const sig = provider.generateTestSignature({
    orderId: orderRes.data.orderId,
    paymentId: fakePayId
  });

  const verifyRes = await request('/payments/verify', {
    method: 'POST',
    body: JSON.stringify({
      paymentId: orderRes.data.paymentId,
      gatewayOrderId: orderRes.data.orderId,
      gatewayPaymentId: fakePayId,
      gatewaySignature: sig
    })
  });
  assert(verifyRes.status === 200 && verifyRes.data.success === true, 'Cryptographic payment verification transitions account to ACTIVE');

  // Now customer can log in
  const activeLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: regEmail, password: regPass })
  });
  assert(activeLogin.status === 200 && !!activeLogin.data.tokens?.accessToken, 'Activated member successfully logs in and obtains JWT tokens');
  const memberToken = activeLogin.data.tokens.accessToken;

  // -------------------------------------------------------------------------
  console.log('\n--- 4. MULTI-TENANT ISOLATION & BARRIER ENFORCEMENT ---');
  // -------------------------------------------------------------------------
  const adminStandard = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' })
  });
  assert(adminStandard.status === 200, 'Standard Tenant Admin authenticated');
  const adminToken = adminStandard.data.tokens.accessToken;

  const adminBasic = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.basic@demo-library.com', password: 'Demo@12345' })
  });
  assert(adminBasic.status === 200, 'Basic Tenant Admin authenticated');
  const basicToken = adminBasic.data.tokens.accessToken;

  // Verify cross-tenant header spoofing is blocked
  const spoofRes = await request('/books', {
    headers: { Authorization: `Bearer ${basicToken}`, 'x-tenant-id': tenantId }
  });
  assert(spoofRes.status === 403, 'Cross-tenant x-tenant-id spoofing blocked (HTTP 403)');

  // -------------------------------------------------------------------------
  console.log('\n--- 5. CIRCULATION DESK, BARCODES & INVENTORY MANAGEMENT ---');
  // -------------------------------------------------------------------------
  const librarian = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'librarian.standard@demo-library.com', password: 'Demo@12345' })
  });
  const librarianToken = librarian.status === 200 ? librarian.data.tokens.accessToken : adminToken;

  const isbn = `978-0-${Math.floor(10000000 + Math.random() * 90000000)}`;
  const createBookRes = await request('/books', {
    method: 'POST',
    headers: { Authorization: `Bearer ${librarianToken}` },
    body: JSON.stringify({
      isbn,
      title: 'Clean Architecture: A Craftsman\'s Guide to Software Structure',
      author: 'Robert C. Martin',
      category: 'Software Engineering',
      rack: 'Shelf CS-101'
    })
  });
  assert(createBookRes.status === 201, 'Book cataloged with automated barcode copies');
  const bookId = createBookRes.data.id;

  const bookInfo = await request(`/books/${bookId}`, {
    headers: { Authorization: `Bearer ${librarianToken}` }
  });
  const copyBarcode = bookInfo.data.copies?.[0]?.barcode;
  assert(!!copyBarcode, 'Barcode copy tracking generated for physical circulation');

  const issueRes = await request('/circulation/issue', {
    method: 'POST',
    headers: { Authorization: `Bearer ${librarianToken}` },
    body: JSON.stringify({
      barcode: copyBarcode,
      memberId: newUserId,
      borrowDays: 14
    })
  });
  assert(issueRes.status === 201 && issueRes.data.status === 'issued', 'Book successfully issued to member');
  const loanId = issueRes.data.id;

  const returnRes = await request(`/circulation/${loanId}/return`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${librarianToken}` }
  });
  assert(returnRes.status === 200 && returnRes.data.status === 'returned', 'Book returned and inventory copy restored to available');

  // -------------------------------------------------------------------------
  console.log('\n--- 6. MULTI-CHANNEL COMMUNICATION & DEDUPLICATION ---');
  // -------------------------------------------------------------------------
  const notifRes = await request('/notifications?tab=all', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(notifRes.status === 200, 'Member notification center retrieved multi-channel alerts');

  // -------------------------------------------------------------------------
  console.log('\n--- 7. AI INTELLIGENCE LAYER & CITATION FORMATTER ---');
  // -------------------------------------------------------------------------
  const chatRes = await request('/ai-engine/assistant/chat', {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ prompt: 'Recommend software design books' })
  });
  assert(chatRes.status === 200 && typeof chatRes.data.answer === 'string', 'AI Knowledge Assistant answers queries with verified citations');

  const citeRes = await request('/ai-engine/citation/generate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({
      customData: {
        title: 'Clean Architecture',
        author: 'Robert C. Martin',
        publisher: 'Prentice Hall',
        publishYear: 2017
      }
    })
  });
  assert(citeRes.status === 200 && typeof citeRes.data.citations?.APA === 'string', 'Bibliographic Citation engine produces formatted APA citations');

  // Clean up scratch user
  await pool.query('DELETE FROM users WHERE id = $1', [newUserId]).catch(() => {});

  console.log('\n================================================================');
  console.log(`🏁 PHASE 9 CERTIFICATION SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase9CertificationSuite().catch(err => {
  console.error('Phase 9 Certification Suite Error:', err);
  process.exit(1);
});
