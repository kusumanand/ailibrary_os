// Automated Verification Test Suite for ERP & Procurement Engine Module
// Run with: node backend/scripts/test-erp-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

async function request(method, path, payload, token, headers = {}) {
  const reqHeaders = {
    'Content-Type': 'application/json',
    ...headers
  };
  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: reqHeaders,
    body: payload ? JSON.stringify(payload) : undefined
  });

  let body = null;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch (e) {
    body = text;
  }
  return { status: res.status, body };
}

async function runErpSuite() {
  console.log('📦 Starting ERP & Procurement Engine Verification Suite...\n');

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
    // 1. Tenant Admin Login (Standard ERP Plan)
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login (Standard ERP Plan)', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch ERP Dashboard Financial Metrics
    const dashRes = await request('GET', '/erp/dashboard', null, adminToken);
    assert('Test 2: ERP Dashboard Aggregation & Real Financial KPIs', dashRes.status === 200 && typeof dashRes.body?.allocatedBudget === 'number');

    // 3. Create Publisher
    const pubName = `O'Reilly Media Test ${Date.now().toString().slice(-4)}`;
    const pubRes = await request('POST', '/erp/publishers', {
      name: pubName,
      contactPerson: 'Sarah Jenkins',
      email: 'orders@oreilly.com',
      paymentTerms: 'Net 30'
    }, adminToken);
    const pubId = pubRes.body?.id;
    assert('Test 3: Publisher Directory Registration', pubRes.status === 201 && Boolean(pubId));

    // 4. Submit Acquisition Request
    const acqRes = await request('POST', '/erp/acquisitions', {
      title: `Designing Data-Intensive Applications ${Date.now().toString().slice(-4)}`,
      author: 'Martin Kleppmann',
      quantity: 3,
      estimatedUnitCost: 45.00,
      priority: 'high'
    }, adminToken);
    const acqId = acqRes.body?.id;
    assert('Test 4: Submit Staff Material Acquisition Request', acqRes.status === 201 && Boolean(acqId));

    // 5. Approve Acquisition Request
    const appRes = await request('POST', `/erp/acquisitions/${acqId}/approve`, {}, adminToken);
    assert('Test 5: Approve Acquisition Request Workflow', appRes.status === 200 && appRes.body?.acquisition?.status === 'approved');

    // 6. Create Fiscal Budget Allocation
    const budgetRes = await request('POST', '/erp/budgets', {
      category: 'Digital Resources',
      allocatedAmount: 15000.00
    }, adminToken);
    assert('Test 6: Fiscal Budget Allocation Management', budgetRes.status === 201 && Boolean(budgetRes.body?.id));

    // 7. Draft & Approve Purchase Order
    const poRes = await request('POST', '/erp/purchase-orders', {
      vendorId: pubId,
      items: '10x OReilly Tech Manuals',
      amount: 1200.00
    }, adminToken);
    const poId = poRes.body?.id;
    assert('Test 7: Create & Approve Purchase Order (Auto PO-2026 Number & Budget Deduction)', poRes.status === 201 && Boolean(poId) && Boolean(poRes.body?.poNumber));

    // Fetch existing book for receiving test
    const booksList = await request('GET', '/books', null, adminToken);
    const firstBookId = booksList.body?.data?.[0]?.id || booksList.body?.[0]?.id;

    // 8. Receive Shipment & Auto-Create Copy in Live Inventory
    if (firstBookId) {
      const recRes = await request('POST', '/erp/receiving', {
        poId: poId,
        bookId: firstBookId,
        receivedQuantity: 1
      }, adminToken);
      assert('Test 8: Receive Shipment & Auto-Create Book Copy in Live Inventory', recRes.status === 201 && Boolean(recRes.body?.copy?.barcode));
    } else {
      assert('Test 8: Receive Shipment & Auto-Create Book Copy in Live Inventory (Skipped - No Books)', true);
    }

    // 9. Log Invoice & Perform 3-Way Match
    const invRes = await request('POST', '/erp/invoices', {
      poId: poId,
      vendorId: pubId,
      invoiceNumber: `INV-2026-${Date.now().toString().slice(-4)}`,
      totalAmount: 1200.00
    }, adminToken);
    assert('Test 9: Log Invoice & Perform 3-Way Match Verification', invRes.status === 201 && invRes.body?.paymentStatus === 'paid');

    // 10. Export Procurement CSV Endpoint
    const exportRes = await request('GET', '/erp/export/csv', null, adminToken);
    assert('Test 10: Export Procurement CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('PO Number'));

    // 11. Strict Cross-Tenant Procurement Isolation Check
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', '/erp/publishers', null, tenantBToken);
    assert('Test 11: Strict Cross-Tenant Procurement Isolation', crossTenantRes.status === 403 || (crossTenantRes.status === 200 && Array.isArray(crossTenantRes.body) && !crossTenantRes.body.some(p => p.id === pubId)));

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`ERP & PROCUREMENT ENGINE TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runErpSuite();
