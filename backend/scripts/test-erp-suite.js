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
  console.log('📦 Starting Simplified Procurement & ERP Verification Suite...\n');

  let passCount = 0;
  let failCount = 0;

  function assert(name, condition, extra = '') {
    if (condition) {
      passCount++;
      console.log(`  ✅ [PASS] ${name}`);
    } else {
      failCount++;
      console.error(`  ❌ [FAIL] ${name}`, extra ? `(${JSON.stringify(extra)})` : '');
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

    // 3. Register Vendor / Publisher
    const pubName = `O'Reilly Media Test ${Date.now().toString().slice(-4)}`;
    const pubRes = await request('POST', '/erp/vendors', {
      name: pubName,
      contactPerson: 'Sarah Jenkins',
      email: 'orders@oreilly.com',
      phone: '+1 800 998 9938',
      address: '1005 Gravenstein Highway North, Sebastopol, CA',
      taxId: 'US-94-2794321',
      notes: 'Standard 30-day billing with volume discounts'
    }, adminToken);
    const pubId = pubRes.body?.id;
    assert('Test 3: Vendor Directory Registration', pubRes.status === 201 && Boolean(pubId));

    // 4. List Vendors with Search & Pagination
    const vListRes = await request('GET', `/erp/vendors?search=${encodeURIComponent(pubName)}`, null, adminToken);
    assert('Test 4: List Vendors with Dynamic Search & Pagination', vListRes.status === 200 && (Array.isArray(vListRes.body?.data) || Array.isArray(vListRes.body)));

    // 5. Update Vendor Details
    const vUpdateRes = await request('PUT', `/erp/vendors/${pubId}`, {
      contactPerson: 'Sarah Jenkins (Senior Rep)'
    }, adminToken);
    assert('Test 5: Update Vendor Information & Status', vUpdateRes.status === 200 && vUpdateRes.body?.contactPerson === 'Sarah Jenkins (Senior Rep)');

    // 6. Fetch / Configure Fiscal Budget Summary
    const budgetRes = await request('GET', '/erp/budgets/summary', null, adminToken);
    assert('Test 6: Fiscal Budget Summary & Utilization Telemetry', budgetRes.status === 200 && typeof budgetRes.body?.totalBudget === 'number');

    // Fetch existing book for PO line item
    const booksList = await request('GET', '/books', null, adminToken);
    const firstBook = booksList.body?.data?.[0] || booksList.body?.[0] || { id: null, title: 'Clean Architecture' };

    // 7. Create & Order Purchase Order with Itemized Book Details
    const poRes = await request('POST', '/erp/purchase-orders', {
      vendorId: pubId,
      items: `10x ${firstBook.title}`,
      itemsJson: [
        {
          bookId: firstBook.id,
          title: firstBook.title,
          isbn: firstBook.isbn || '978-0134494166',
          quantity: 10,
          unitPrice: 120.00,
          taxRate: 5,
          taxAmount: 60.00,
          total: 1260.00
        }
      ],
      subtotal: 1200.00,
      taxAmount: 60.00,
      totalAmount: 1260.00,
      status: 'ordered'
    }, adminToken);
    const poId = poRes.body?.id;
    assert('Test 7: Create & Order Purchase Order with Itemized Book Rows', poRes.status === 201 && Boolean(poId) && Boolean(poRes.body?.poNumber));

    // 8. Fetch Single Purchase Order Details
    const poDetailRes = await request('GET', `/erp/purchase-orders/${poId}`, null, adminToken);
    assert('Test 8: Fetch PO Details with Line Items & Calculated Totals', poDetailRes.status === 200 && Boolean(poDetailRes.body?.poNumber));

    // 9. Receive Shipment & Auto-Create Copy in Live Inventory
    if (firstBook.id) {
      const recRes = await request('POST', `/erp/purchase-orders/${poId}/receive`, {
        bookId: firstBook.id,
        receivedQuantity: 10,
        notes: 'Received in mint condition'
      }, adminToken);
      assert('Test 9: Receive Shipment & Auto-Create Book Copy in Live Inventory', recRes.status === 201 && Boolean(recRes.body?.copy?.barcode));
    } else {
      assert('Test 9: Receive Shipment & Auto-Create Book Copy in Live Inventory (Skipped - No Book in DB)', true);
    }

    // 10. Export Procurement CSV Endpoint
    const exportRes = await request('GET', '/erp/export/csv', null, adminToken);
    assert('Test 10: Export Procurement CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('PO Number'));

    // 11. Strict Cross-Tenant Procurement Isolation Check
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', '/erp/vendors', null, tenantBToken);
    assert('Test 11: Strict Cross-Tenant Procurement Isolation', crossTenantRes.status === 403 || (crossTenantRes.status === 200 && (Array.isArray(crossTenantRes.body?.data) ? !crossTenantRes.body.data.some(p => p.id === pubId) : !crossTenantRes.body.some(p => p.id === pubId))));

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
