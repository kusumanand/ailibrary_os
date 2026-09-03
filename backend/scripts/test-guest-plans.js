// Comprehensive Guest Role & Public Catalog Discovery Test Suite
// Run with: node backend/scripts/test-guest-plans.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const headers = { 'Content-Type': 'application/json' };
    if (dataStr) headers['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method, headers }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runGuestPlanSuite() {
  console.log('🧪 Starting Comprehensive Guest Role & Public Discovery Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    if (cond) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Unauthenticated Public Library Info & Dashboard
  console.log('📌 1. Testing Unauthenticated Public Library Info & Dashboard');
  const infoRes = await request('GET', '/public/info?subdomain=demo-basic', null, null);
  assert(infoRes.status === 200, 'Guest can access public library info (200 OK)');
  assert(infoRes.body?.publicAccess === true, 'Public access flag returned');
  assert(Array.isArray(infoRes.body?.branches), 'Public branch locations list returned');

  const dashRes = await request('GET', '/public/dashboard?subdomain=demo-basic', null, null);
  assert(dashRes.status === 200, 'Guest can access public dashboard telemetry (200 OK)');
  assert(dashRes.body?.stats?.totalBooks >= 0, 'Public dashboard stats returned totalBooks');
  assert(Array.isArray(dashRes.body?.newArrivals), 'Public new arrivals list returned');

  // 2. Unauthenticated Public Catalog Search & Book Details
  console.log('\n📌 2. Testing Unauthenticated Public Catalog Search & Detail View');
  const catalogRes = await request('GET', '/public/books?subdomain=demo-basic', null, null);
  assert(catalogRes.status === 200, 'Guest can search public book catalog (200 OK)');
  assert(Array.isArray(catalogRes.body?.data), 'Catalog search returns pagination data array');

  if (catalogRes.body?.data?.length > 0) {
    const sampleBook = catalogRes.body.data[0];
    assert(sampleBook.title !== undefined, 'Public book item contains title');
    assert(sampleBook.availableCopies !== undefined, 'Public book item contains available copies count');

    const detailRes = await request('GET', `/public/books/${sampleBook.id}?subdomain=demo-basic`, null, null);
    assert(detailRes.status === 200, 'Guest can view single public book detail (200 OK)');
    assert(Array.isArray(detailRes.body?.branchCopies), 'Book detail returns branch copy breakdown');
  }

  const categoryRes = await request('GET', '/public/categories?subdomain=demo-basic', null, null);
  assert(categoryRes.status === 200, 'Guest can view public category breakdown (200 OK)');

  // 3. Events, Announcements, Branches, Membership Plans & FAQs
  console.log('\n📌 3. Testing Public Events, Announcements, Branches & Membership Plans');
  const eventsRes = await request('GET', '/public/events?subdomain=demo-basic', null, null);
  assert(eventsRes.status === 200, 'Guest can view public events list (200 OK)');

  const annRes = await request('GET', '/public/announcements?subdomain=demo-basic', null, null);
  assert(annRes.status === 200, 'Guest can view public announcements (200 OK)');

  const branchRes = await request('GET', '/public/branches?subdomain=demo-basic', null, null);
  assert(branchRes.status === 200, 'Guest can view public branch directory (200 OK)');

  const planRes = await request('GET', '/public/membership-plans?subdomain=demo-basic', null, null);
  assert(planRes.status === 200, 'Guest can view public membership plans (200 OK)');

  const faqRes = await request('GET', '/public/faqs?subdomain=demo-basic', null, null);
  assert(faqRes.status === 200, 'Guest can view public FAQs (200 OK)');

  // 4. Contact Inquiry Submission & AI Assistant / Natural Search
  console.log('\n📌 4. Testing Public Contact Form & Guest AI Endpoints');
  const contactRes = await request('POST', '/public/contact?subdomain=demo-basic', {
    name: 'Guest Tester',
    email: 'guest.test@example.com',
    subject: 'Membership Question',
    message: 'Hello, I would like to inquire about library memberships.'
  }, null);
  assert(contactRes.status === 201, 'Guest can submit public contact inquiry (201 Created)');

  const aiAssistantRes = await request('POST', '/public/ai-assistant?subdomain=demo-basic', {
    prompt: 'What are the library opening hours?'
  }, null);
  assert(aiAssistantRes.status === 200, 'Guest can invoke AI Assistant Q&A (200 OK)');
  assert(typeof aiAssistantRes.body?.answer === 'string', 'AI Assistant returned text response');

  const aiSearchRes = await request('POST', '/public/ai-search?subdomain=demo-basic', {
    query: 'Find beginner AI books'
  }, null);
  assert(aiSearchRes.status === 200, 'Guest can invoke AI Natural Language Catalog Search (200 OK)');
  assert(Array.isArray(aiSearchRes.body?.results), 'AI Natural Search returned results array');

  // 5. Security Guards (Unauthenticated access to protected APIs strictly blocked)
  console.log('\n📌 5. Testing Security Guards (Unauthenticated access to protected APIs blocked)');
  const booksProtectedRes = await request('GET', '/books', null, null);
  assert(booksProtectedRes.status === 401, 'Guest blocked from protected catalog API without token (401 Unauthorized)');

  const membersProtectedRes = await request('GET', '/members', null, null);
  assert(membersProtectedRes.status === 401, 'Guest blocked from member directory without token (401 Unauthorized)');

  const circProtectedRes = await request('GET', '/circulation', null, null);
  assert(circProtectedRes.status === 401, 'Guest blocked from circulation kiosk without token (401 Unauthorized)');

  const platformProtectedRes = await request('GET', '/platform/tenants', null, null);
  assert(platformProtectedRes.status === 401, 'Guest blocked from Super Admin console without token (401 Unauthorized)');

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`📊 Guest Test Suite Results: ${passed} PASSED, ${failed} FAILED.`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failed > 0) process.exit(1);
}

runGuestPlanSuite();
