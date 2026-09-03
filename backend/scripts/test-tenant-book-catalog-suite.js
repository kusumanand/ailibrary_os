// Automated Verification Test Suite for Tenant Book Catalog & Barcode Management
// Run with: node backend/scripts/test-tenant-book-catalog-suite.js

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

async function runBookCatalogSuite() {
  console.log('📚 Starting Tenant Book Catalog & Barcode Management Verification Suite...\n');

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
    // 1. Login as Tenant Admin (Basic Tier)
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    const adminTenantId = adminLogin.body?.user?.tenant_id;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Book Catalog Dashboard Metrics
    const dashRes = await request('GET', '/books/dashboard', null, adminToken);
    assert('Test 2: Book Catalog Dashboard Metrics Endpoint', dashRes.status === 200 && typeof dashRes.body?.totalBooks === 'number');

    // 3. Create a Book
    const testIsbn = `978-${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const createBookRes = await request('POST', '/books', {
      isbn: testIsbn,
      title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
      subtitle: 'Classic Architecture Patterns',
      author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
      publisher: 'Addison-Wesley',
      publishYear: 1994,
      edition: '1st Edition',
      language: 'English',
      category: 'Software Engineering',
      subject: 'Object-Oriented Design',
      pages: 395,
      price: 54.99,
      description: 'Captures a wealth of experience in designing reusable software.',
      rack: 'Floor 2 / Rack B-3 / Shelf 4',
      count: 3
    }, adminToken);

    const createdBook = createBookRes.body;
    assert('Test 3: Create Book with Metadata & Initial Physical Copies', createBookRes.status === 201 && createdBook?.copies?.length === 3);

    const bookId = createdBook?.id;
    const firstBarcode = createdBook?.copies?.[0]?.barcode;
    const firstCopyId = createdBook?.copies?.[0]?.id;

    // 4. Duplicate ISBN Rejection Test
    const dupIsbnRes = await request('POST', '/books', {
      isbn: testIsbn,
      title: 'Duplicate ISBN Book',
      author: 'Unknown'
    }, adminToken);
    assert('Test 4: Duplicate ISBN Rejection (409 Conflict)', dupIsbnRes.status === 409 && dupIsbnRes.body?.code === 'DUPLICATE_ISBN');

    // 5. Add Physical Copies to Existing Book
    const addCopyRes = await request('POST', `/books/${bookId}/copies`, {
      rack: 'Floor 2 / Rack B-3 / Shelf 5',
      condition: 'new',
      count: 2
    }, adminToken);
    assert('Test 5: Add Additional Physical Copies to Existing Book', addCopyRes.status === 201 && addCopyRes.body?.addedCopies?.length === 2);

    // 6. Barcode Scanner Lookup Test
    const lookupRes = await request('GET', `/books/copies/lookup/${firstBarcode}`, null, adminToken);
    assert('Test 6: Barcode Scanner Lookup Endpoint', lookupRes.status === 200 && lookupRes.body?.barcode === firstBarcode);

    // 7. Update Physical Copy Attributes (Rack, Condition, Status)
    const updateCopyRes = await request('PUT', `/books/copies/${firstCopyId}`, {
      condition: 'good',
      rack: 'Floor 2 / Rack B-4 / Shelf 1'
    }, adminToken);
    assert('Test 7: Move Copy Location & Update Condition', updateCopyRes.status === 200 && updateCopyRes.body?.condition === 'good');

    // 8. Replace Barcode Tag
    const newBarcodeVal = `BAR-TEST-REPLACE-${Math.floor(100000 + Math.random() * 900000)}`;
    const replaceBarcodeRes = await request('PUT', `/books/copies/${firstCopyId}/replace-barcode`, {
      newBarcode: newBarcodeVal
    }, adminToken);
    assert('Test 8: Replace Damaged/Lost Barcode Tag', replaceBarcodeRes.status === 200 && replaceBarcodeRes.body?.barcode === newBarcodeVal);

    // 9. Fetch Barcode Printable Labels Dataset
    const printLabelsRes = await request('POST', '/books/barcodes/print-data', {
      copyIds: [firstCopyId]
    }, adminToken);
    assert('Test 9: Barcode Printable Label Dataset', printLabelsRes.status === 200 && printLabelsRes.body?.labels?.length === 1);

    // 10. Search Books by Title, ISBN, Barcode
    const searchRes = await request('GET', `/books?search=${encodeURIComponent(testIsbn)}`, null, adminToken);
    assert('Test 10: Search Books by ISBN/Title/Barcode', searchRes.status === 200 && searchRes.body?.length > 0);

    // 11. Export Catalog CSV
    const exportRes = await request('GET', '/books/export/csv', null, adminToken);
    assert('Test 11: Export Book Catalog CSV', exportRes.status === 200);

    // 12. Bulk CSV Import Test
    const bulkImportRes = await request('POST', '/books/bulk-import', {
      rows: [
        {
          isbn: `978-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
          title: 'Refactoring: Improving the Design of Existing Code',
          author: 'Martin Fowler',
          publisher: 'Addison-Wesley',
          publishYear: 2018,
          category: 'Software Engineering',
          rack: 'Floor 1 / Rack C-1 / Shelf 2',
          copies: 2
        }
      ]
    }, adminToken);
    assert('Test 12: Bulk CSV Import Endpoint', bulkImportRes.status === 201 && bulkImportRes.body?.created?.length === 1);

    // 13. Tenant Isolation Test: Login as Tenant B and attempt to access Tenant A barcode/book
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantLookup = await request('GET', `/books/copies/lookup/${newBarcodeVal}`, null, tenantBToken);
    assert('Test 13: Strict Cross-Tenant Barcode Access Isolation (404 Not Found)', crossTenantLookup.status === 404);

    const crossTenantBookAccess = await request('GET', `/books/${bookId}`, null, tenantBToken);
    assert('Test 14: Strict Cross-Tenant Book Access Isolation (404 Not Found)', crossTenantBookAccess.status === 404);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`TENANT BOOK CATALOG TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runBookCatalogSuite();
