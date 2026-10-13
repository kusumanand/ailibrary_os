// Exhaustive Automated Security & Production Hardening Test Suite for DRM Digital Library Module
// Run with: node backend/scripts/test-digital-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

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
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        let body = null;
        if (data) {
          try {
            body = JSON.parse(data);
          } catch (e) {
            body = data;
          }
        }
        resolve({ status: res.statusCode, body });
      });
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runHardenedDigitalSuite() {
  console.log('🔒 Starting Exhaustive DRM Digital Reader Security & Hardening Suite...\n');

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
    // 1. Tenant Admin Login (Premium Tenant)
    const adminLogin = await request('POST', '/auth/login', {
      email: 'admin.premium@demo-library.com',
      password: 'Demo@12345'
    });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login (Premium DRM Plan)', adminLogin.status === 200 && Boolean(adminToken));
    if (adminLogin.body?.user?.id) {
      await pool.query('DELETE FROM digital_user_devices WHERE user_id = $1', [adminLogin.body.user.id]);
    }

    // 2. Fetch Digital Library Dashboard Aggregated Metrics
    const statsRes = await request('GET', '/digital/dashboard', null, adminToken);
    assert(
      'Test 2: Digital Library Dashboard Metrics',
      statsRes.status === 200 && typeof statsRes.body?.totalDigitalBooks === 'number'
    );

    // 3a. Rejection when Digital Asset (File URL & Storage Key) is missing
    const missingAssetRes = await request(
      'POST',
      '/digital/books',
      {
        title: 'Missing Asset Book',
        author: 'Unknown Author',
        fileFormat: 'pdf',
        maxSeats: 3,
        leaseHours: 24
      },
      adminToken
    );
    assert(
      'Test 3a: Block Publication Creation without File URL or Storage Key (400 Bad Request)',
      missingAssetRes.status === 400 && missingAssetRes.body?.error?.includes('Digital Asset is required')
    );

    // 3b. Rejection when DRM Settings (maxSeats / leaseHours) are missing or invalid
    const missingDrmRes = await request(
      'POST',
      '/digital/books',
      {
        title: 'Missing DRM Book',
        author: 'Unknown Author',
        fileUrl: 'https://storage.demo-library.internal/assets/doc.pdf',
        fileFormat: 'pdf',
        maxSeats: 0
      },
      adminToken
    );
    assert(
      'Test 3b: Block Publication Creation without Valid DRM Seats (400 Bad Request)',
      missingDrmRes.status === 400 && missingDrmRes.body?.error?.includes('DRM Settings error')
    );

    // 3c. Add a Protected Digital Publication with valid File URL & DRM rules
    const bookTitle = `Enterprise Hardened Architecture ${Date.now().toString().slice(-4)}`;
    const createRes = await request(
      'POST',
      '/digital/books',
      {
        title: bookTitle,
        author: 'Dr. Martin Fowler',
        category: 'Software Engineering',
        fileUrl: 'https://storage.demo-library.internal/assets/enterprise-arch.pdf',
        fileFormat: 'pdf',
        maxSeats: 3,
        leaseHours: 24,
        allowDownload: false,
        allowPrint: false,
        allowCopy: false,
        maxDevicesPerUser: 2
      },
      adminToken
    );
    const digitalBookId = createRes.body?.id;
    assert(
      'Test 3c: Add Digital Publication Asset with File URL & DRM Rules',
      createRes.status === 201 && Boolean(digitalBookId)
    );

    // 3d. Add a Digital Publication with Storage Key
    const storageKeyTitle = `Cloud Storage Asset ${Date.now().toString().slice(-4)}`;
    const createStorageRes = await request(
      'POST',
      '/digital/books',
      {
        title: storageKeyTitle,
        author: 'Cloud Architect',
        category: 'Computer Science & IT',
        storageKey: 's3://library-vault/books/cloud-storage-asset.pdf',
        fileFormat: 'pdf',
        maxSeats: 5,
        leaseHours: 48
      },
      adminToken
    );
    assert(
      'Test 3d: Add Digital Publication with Storage Key Reference',
      createStorageRes.status === 201 && Boolean(createStorageRes.body?.id)
    );

    // 4. Allocate Digital License Seats
    const licRes = await request(
      'POST',
      '/digital/licenses',
      {
        digitalBookId: digitalBookId,
        totalSeats: 3
      },
      adminToken
    );
    assert(
      'Test 4: Allocate Digital Publication Seats License',
      licRes.status === 201 && Boolean(licRes.body?.licenseCode)
    );

    // 5. Device Limit & Registration Verification
    const dev1Res = await request('POST', '/digital/reader/session', {
      digitalBookId: digitalBookId,
      deviceId: 'dev_laptop_alpha',
      deviceName: 'Admin MacBook Pro'
    }, adminToken);
    assert('Test 5a: Register Device 1 & Start DRM Session', (dev1Res.status === 201 || dev1Res.status === 200) && Boolean(dev1Res.body?.session?.id));

    const dev2Res = await request('POST', '/digital/reader/session', {
      digitalBookId: digitalBookId,
      deviceId: 'dev_tablet_beta',
      deviceName: 'Admin iPad Pro'
    }, adminToken);
    assert('Test 5b: Register Device 2 (Within Max Limit of 2)', (dev2Res.status === 201 || dev2Res.status === 200));

    const dev3Res = await request('POST', '/digital/reader/session', {
      digitalBookId: digitalBookId,
      deviceId: 'dev_phone_gamma',
      deviceName: 'Admin iPhone 15'
    }, adminToken);
    assert('Test 5c: Excessive Device Registration Rejection (429 Device Limit Reached)', dev3Res.status === 429);

    // 6. Device Revocation
    const revokeDevRes = await request('DELETE', '/digital/devices/dev_tablet_beta', null, adminToken);
    assert('Test 6a: Revoke Registered Device', revokeDevRes.status === 200 && revokeDevRes.body?.revoked === true);

    const dev3RetryRes = await request('POST', '/digital/reader/session', {
      digitalBookId: digitalBookId,
      deviceId: 'dev_phone_gamma',
      deviceName: 'Admin iPhone 15'
    }, adminToken);
    assert('Test 6b: Register Device 3 After Device Revocation Slot Released', (dev3RetryRes.status === 201 || dev3RetryRes.status === 200));

    const sessionId = dev3RetryRes.body?.session?.id || dev1Res.body?.session?.id;

    // 7. Send Session Heartbeat & Auto-Save Progress
    const heartbeatRes = await request(
      'POST',
      `/digital/reader/session/${sessionId}/heartbeat`,
      {
        currentPage: 28,
        readingPercent: 9
      },
      adminToken
    );
    assert(
      'Test 7: Send Reader Progress Heartbeat & Auto-Save Progress',
      heartbeatRes.status === 200 && heartbeatRes.body?.currentPage === 28
    );

    // 8. Secure DRM Content Delivery Stream with Dynamic Watermark (Non-sensitive)
    const contentRes = await request('GET', `/digital/reader/session/${sessionId}/content`, null, adminToken);
    assert(
      'Test 8: Secure DRM Content Stream with Dynamic Privacy-Preserving Watermark',
      contentRes.status === 200 && Boolean(contentRes.body?.watermarkText) && !contentRes.body?.watermarkText.includes('undefined')
    );

    // 9. My Digital Library Shelf API
    const myShelfRes = await request('GET', '/digital/my-library', null, adminToken);
    const hasBookOnShelf = Array.isArray(myShelfRes.body) && myShelfRes.body.some((b) => b.id === digitalBookId);
    assert(
      'Test 9: My Digital Library / Continue Reading Shelf Retrieval',
      myShelfRes.status === 200 && hasBookOnShelf
    );

    // 10. Bookmarks CRUD Persistence
    const addBookmarkRes = await request(
      'POST',
      `/digital/books/${digitalBookId}/bookmarks`,
      {
        pageNumber: 28,
        title: 'Key Architectural Decisions',
        note: 'Important notes on tenant isolation'
      },
      adminToken
    );
    const bookmarkId = addBookmarkRes.body?.id;
    assert('Test 10a: Create User Bookmark for Book', addBookmarkRes.status === 201 && Boolean(bookmarkId));

    const listBookmarksRes = await request('GET', `/digital/books/${digitalBookId}/bookmarks`, null, adminToken);
    assert(
      'Test 10b: List User Bookmarks',
      listBookmarksRes.status === 200 && listBookmarksRes.body.some((bm) => bm.id === bookmarkId)
    );

    const deleteBookmarkRes = await request(
      'DELETE',
      `/digital/books/${digitalBookId}/bookmarks/${bookmarkId}`,
      null,
      adminToken
    );
    assert('Test 10c: Delete Bookmark', deleteBookmarkRes.status === 200 && deleteBookmarkRes.body?.deleted === true);

    // 11. Notes CRUD Persistence
    const addNoteRes = await request(
      'POST',
      `/digital/books/${digitalBookId}/notes`,
      {
        pageNumber: 28,
        noteText: 'Investigate token-bound DRM leasing for low-bandwidth networks.'
      },
      adminToken
    );
    const noteId = addNoteRes.body?.id;
    assert('Test 11a: Create User Note on Reading Page', addNoteRes.status === 201 && Boolean(noteId));

    const listNotesRes = await request('GET', `/digital/books/${digitalBookId}/notes`, null, adminToken);
    assert(
      'Test 11b: List User Notes',
      listNotesRes.status === 200 && listNotesRes.body.some((n) => n.id === noteId)
    );

    const deleteNoteRes = await request('DELETE', `/digital/books/${digitalBookId}/notes/${noteId}`, null, adminToken);
    assert('Test 11c: Delete User Note', deleteNoteRes.status === 200 && deleteNoteRes.body?.deleted === true);

    // 12. Highlights CRUD Persistence
    const addHighlightRes = await request(
      'POST',
      `/digital/books/${digitalBookId}/highlights`,
      {
        pageNumber: 28,
        highlightedText: 'Cryptographic tenant isolation guarantees data segregation.',
        color: 'yellow'
      },
      adminToken
    );
    const highlightId = addHighlightRes.body?.id;
    assert('Test 12a: Create Highlight', addHighlightRes.status === 201 && Boolean(highlightId));

    const listHighlightsRes = await request('GET', `/digital/books/${digitalBookId}/highlights`, null, adminToken);
    assert(
      'Test 12b: List User Highlights',
      listHighlightsRes.status === 200 && listHighlightsRes.body.some((h) => h.id === highlightId)
    );

    const deleteHighlightRes = await request(
      'DELETE',
      `/digital/books/${digitalBookId}/highlights/${highlightId}`,
      null,
      adminToken
    );
    assert('Test 12c: Delete Highlight', deleteHighlightRes.status === 200 && deleteHighlightRes.body?.deleted === true);

    // 13. In-Book Content Search
    const searchRes = await request('GET', `/digital/books/${digitalBookId}/search?q=architecture`, null, adminToken);
    assert(
      'Test 13: In-Book Content Search & Section Retrieval',
      searchRes.status === 200 && searchRes.body?.totalMatches > 0 && Array.isArray(searchRes.body?.results)
    );

    // 14. AI Reading Assistant Integration (Summarize, Explain, Quiz, Q&A)
    const aiSummaryRes = await request(
      'POST',
      `/digital/reader/session/${sessionId}/ai-assist`,
      {
        action: 'summarize_chapter',
        chapterNumber: 28
      },
      adminToken
    );
    assert(
      'Test 14a: AI Reading Assistant — Summarize Chapter',
      aiSummaryRes.status === 200 && Boolean(aiSummaryRes.body?.response)
    );

    const aiExplainRes = await request(
      'POST',
      `/digital/reader/session/${sessionId}/ai-assist`,
      {
        action: 'explain_concept',
        selectedText: 'Cryptographic Tenant Isolation'
      },
      adminToken
    );
    assert(
      'Test 14b: AI Reading Assistant — Explain Concept',
      aiExplainRes.status === 200 && Boolean(aiExplainRes.body?.response)
    );

    const aiQuizRes = await request(
      'POST',
      `/digital/reader/session/${sessionId}/ai-assist`,
      {
        action: 'generate_quiz',
        chapterNumber: 28
      },
      adminToken
    );
    assert(
      'Test 14c: AI Reading Assistant — Generate Study Quiz',
      aiQuizRes.status === 200 && Boolean(aiQuizRes.body?.response)
    );

    // 15. Server-Side Download Protection Gate (Must Reject with 403 when download disabled)
    const downloadFailRes = await request('GET', `/digital/books/${digitalBookId}/download`, null, adminToken);
    assert(
      'Test 15: Server-Side Download Gate (403 Forbidden when allow_download=false)',
      downloadFailRes.status === 403
    );

    // 16. Staff Active Reader Sessions Telemetry & Force Revocation
    const activeSessionsRes = await request('GET', '/digital/reader/sessions/active', null, adminToken);
    assert(
      'Test 16a: Staff Telemetry — List Active Reader Sessions',
      activeSessionsRes.status === 200 && Array.isArray(activeSessionsRes.body)
    );

    const revokeRes = await request('POST', `/digital/reader/session/${sessionId}/revoke`, {}, adminToken);
    assert(
      'Test 16b: Staff Telemetry — Force Revoke Reading Session & Recycle Seat',
      revokeRes.status === 200 && revokeRes.body?.revoked === true
    );

    // 17. Verify Session Content & AI are Now Rejected (403) After Revocation
    const revokedCheckRes = await request('GET', `/digital/reader/session/${sessionId}/content`, null, adminToken);
    assert('Test 17a: Revoked DRM Session Content Rejection (403)', revokedCheckRes.status === 403);

    const revokedAiRes = await request('POST', `/digital/reader/session/${sessionId}/ai-assist`, { action: 'summarize_chapter' }, adminToken);
    assert('Test 17b: Revoked DRM Session AI Assist Rejection (403)', revokedAiRes.status === 403);

    // 18. Strict IDOR & Input Validation Attacks
    const malformedUUIDRes = await request('GET', '/digital/books/invalid-uuid-string-123/bookmarks', null, adminToken);
    assert('Test 18a: Malformed UUID Rejection (400 Bad Request instead of 500)', malformedUUIDRes.status === 400);

    const malformedSessionRes = await request('POST', '/digital/reader/session/not-a-uuid/heartbeat', { currentPage: 5 }, adminToken);
    assert('Test 18b: Malformed Session UUID Rejection (400 Bad Request)', malformedSessionRes.status === 400);

    // 19. Strict Cross-Tenant Isolation Security Test
    const tenantBLogin = await request('POST', '/auth/login', {
      email: 'admin.basic@demo-library.com',
      password: 'Demo@12345'
    });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantBookmarkRes = await request(
      'GET',
      `/digital/books/${digitalBookId}/bookmarks`,
      null,
      tenantBToken
    );
    assert(
      'Test 19a: Strict Cross-Tenant Bookmark Isolation (Empty result for other tenant)',
      crossTenantBookmarkRes.status === 200 && crossTenantBookmarkRes.body.length === 0
    );

    const crossTenantContentRes = await request(
      'GET',
      `/digital/reader/session/${sessionId}/content`,
      null,
      tenantBToken
    );
    assert(
      'Test 19b: Strict Cross-Tenant DRM Content Isolation (403 Forbidden)',
      crossTenantContentRes.status === 403
    );

    const crossTenantDownloadRes = await request(
      'GET',
      `/digital/books/${digitalBookId}/download`,
      null,
      tenantBToken
    );
    assert(
      'Test 19c: Strict Cross-Tenant Download Gate (404/403 Inaccessible across tenant boundary)',
      crossTenantDownloadRes.status === 404 || crossTenantDownloadRes.status === 403
    );

    // 20. Export Digital Catalog CSV Endpoint
    const exportRes = await request('GET', '/digital/export/csv', null, adminToken);
    assert(
      'Test 20: Export Digital Catalog CSV Endpoint',
      exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Title')
    );

    // 21. Update / Edit Digital Publication & DRM Settings
    const updateRes = await request(
      'PUT',
      `/digital/books/${digitalBookId}`,
      {
        title: 'Updated AI Engineering Handbook',
        author: 'Dr. Jane Smith & Team',
        maxSeats: 8,
        category: 'Computer Science & IT'
      },
      adminToken
    );
    assert(
      'Test 21: Update Digital Publication & DRM Settings',
      updateRes.status === 200 && updateRes.body?.title === 'Updated AI Engineering Handbook' && updateRes.body?.maxSeats === 8
    );

    // 22. Delete Digital Publication Asset
    const deleteRes = await request(
      'DELETE',
      `/digital/books/${digitalBookId}`,
      null,
      adminToken
    );
    assert(
      'Test 22: Delete Digital Publication Asset',
      deleteRes.status === 200 && deleteRes.body?.id === digitalBookId
    );

    const checkDeletedRes = await request('GET', `/digital/books/${digitalBookId}/download`, null, adminToken);
    assert(
      'Test 23: Verify Deleted Publication Inaccessible (404 Not Found)',
      checkDeletedRes.status === 404
    );

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`DRM DIGITAL LIBRARY TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runHardenedDigitalSuite();
