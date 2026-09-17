const { apiRequest, loginUser, queryDB } = require('../test/test_helpers');
const pool = require('../db/pool');

let passed = 0;
let failed = 0;

function assert(description, condition, details = '') {
  if (condition) {
    console.log(`  \x1b[32m✓\x1b[0m ${description}`);
    passed++;
  } else {
    console.error(`  \x1b[31m✗\x1b[0m ${description} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

async function runSuite() {
  console.log('\n======================================================================');
  console.log(' RUNNING SPEC SUITE: Circulation Book Selection & RFID Auto-Population');
  console.log('======================================================================\n');

  let librarian, assistant, tenantId, mainBranchId, semiBranchId;
  let testBookId, copy1Id, copy2Id, copy3NoRfidId, copySemiId;
  let member1Id, member2Id;
  let barcode1, barcode2, barcode3, barcodeSemi;
  let rfid1, rfid2, rfidSemi;
  let activeLoan1Id;

  try {
    // 1. Authenticate Librarian (Main Branch)
    librarian = await loginUser('librarian@demo-library.com');
    assert('1. Librarian Authentication', Boolean(librarian?.accessToken));
    tenantId = librarian.user?.tenantId || librarian.user?.tenant_id;

    // Authenticate Assistant Librarian (Semi Branch)
    assistant = await loginUser('assistant@demo-library.com');
    assert('2. Assistant Librarian Authentication', Boolean(assistant?.accessToken));

    // Fetch Branches
    const branchesRes = await queryDB('SELECT id, code FROM branches WHERE tenant_id = $1 ORDER BY code', [tenantId]);
    const mainBranch = branchesRes.rows.find(b => b.code === 'MAIN') || branchesRes.rows[0];
    const semiBranch = branchesRes.rows.find(b => b.code === 'SEMI') || branchesRes.rows[1] || branchesRes.rows[0];
    mainBranchId = mainBranch.id;
    semiBranchId = semiBranch.id;

    // Fetch Members
    const membersRes = await queryDB("SELECT id FROM users WHERE tenant_id = $1 AND role = 'member' LIMIT 2", [tenantId]);
    member1Id = membersRes.rows[0]?.id;
    member2Id = membersRes.rows[1]?.id || member1Id;
    assert('3. Found Registered Members', Boolean(member1Id));

    // Create Test Book with Multiple Copies
    const timestamp = Date.now().toString().slice(-6);
    const bookRes = await queryDB(
      `INSERT INTO books (tenant_id, title, author, isbn, category, is_active)
       VALUES ($1, $2, $3, $4, 'Computer Science', true)
       RETURNING id`,
      [tenantId, `Distributed Systems & Microservices (Vol ${timestamp})`, 'Martin Kleppmann', `978-0-DS-${timestamp}`]
    );
    testBookId = bookRes.rows[0].id;

    // Copy 1 (Main Branch, Available, Real RFID)
    barcode1 = `BC-DS-${timestamp}-01`;
    rfid1 = `RFID-DS-${timestamp}-A`;
    const c1 = await queryDB(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, condition, status)
       VALUES ($1, $2, $3, $4, $5, 1, 'new', 'available')
       RETURNING id`,
      [tenantId, testBookId, mainBranchId, barcode1, rfid1]
    );
    copy1Id = c1.rows[0].id;

    // Copy 2 (Main Branch, Available, Distinct Real RFID)
    barcode2 = `BC-DS-${timestamp}-02`;
    rfid2 = `RFID-DS-${timestamp}-B`;
    const c2 = await queryDB(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, condition, status)
       VALUES ($1, $2, $3, $4, $5, 2, 'good', 'available')
       RETURNING id`,
      [tenantId, testBookId, mainBranchId, barcode2, rfid2]
    );
    copy2Id = c2.rows[0].id;

    // Copy 3 (Main Branch, Available, NO RFID Tag)
    barcode3 = `BC-DS-${timestamp}-03`;
    const c3 = await queryDB(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, condition, status)
       VALUES ($1, $2, $3, $4, NULL, 3, 'good', 'available')
       RETURNING id`,
      [tenantId, testBookId, mainBranchId, barcode3]
    );
    copy3NoRfidId = c3.rows[0].id;

    // Copy Semi (Semi Branch, Available, Semi RFID)
    barcodeSemi = `BC-DS-${timestamp}-SEMI`;
    rfidSemi = `RFID-DS-${timestamp}-SEMI`;
    const cSemi = await queryDB(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, condition, status)
       VALUES ($1, $2, $3, $4, $5, 4, 'new', 'available')
       RETURNING id`,
      [tenantId, testBookId, semiBranchId, barcodeSemi, rfidSemi]
    );
    copySemiId = cSemi.rows[0].id;

    console.log('\n--- SCENARIO 1: Catalog Copies & Real RFID Population ---');
    // Test Catalog API returns copies with correct RFID and available status
    const catalogRes = await apiRequest(`/api/books?search=${encodeURIComponent(barcode1)}`, {
      headers: librarian.headers
    });
    assert('4. GET /api/books returns book catalog', catalogRes.status === 200 && Array.isArray(catalogRes.body));
    const foundBook = (catalogRes.body || []).find(b => b.id === testBookId);
    assert('5. Book found in catalog with copy data', Boolean(foundBook && Array.isArray(foundBook.copies)));
    const matchedCopy1 = foundBook?.copies?.find(c => c.barcode === barcode1);
    assert('6. Exact Copy 1 has real RFID tag', matchedCopy1?.rfidTag === rfid1);

    console.log('\n--- SCENARIO 2: Complete Issue Book Flow with Copy ID & Auto-Populated RFID ---');
    const issueRes1 = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: librarian.headers,
      body: {
        copyId: copy1Id,
        barcode: barcode1,
        rfidTag: rfid1,
        memberId: member1Id,
        borrowDays: 14,
        holidayAware: true
      }
    });

    assert('7. POST /api/circulation/issue succeeds (201 Created)', issueRes1.status === 201);
    assert('8. Issue response contains correct barcode & RFID tag', issueRes1.body?.barcode === barcode1 && issueRes1.body?.rfidTag === rfid1);
    assert('9. Issue response contains calculated smart due date', Boolean(issueRes1.body?.dueDate));
    activeLoan1Id = issueRes1.body?.id;

    // Verify DB state
    const dbCopy1 = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copy1Id]);
    assert('10. Database Copy 1 status updated to "issued"', dbCopy1.rows[0]?.status === 'issued');

    const dbLoan1 = await queryDB('SELECT status, member_id FROM circulation_records WHERE id = $1', [activeLoan1Id]);
    assert('11. Database circulation record created with status "issued"', dbLoan1.rows[0]?.status === 'issued' && dbLoan1.rows[0]?.member_id === member1Id);

    console.log('\n--- SCENARIO 3: Multi-Copy Disambiguation (Issuing Copy 2 of same book) ---');
    // Copy 2 has a distinct barcode and RFID
    const issueRes2 = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: librarian.headers,
      body: {
        copyId: copy2Id,
        barcode: barcode2,
        rfidTag: rfid2,
        memberId: member2Id,
        borrowDays: 21,
        holidayAware: true
      }
    });

    assert('12. Second copy of same book issued successfully with distinct RFID', issueRes2.status === 201 && issueRes2.body?.rfidTag === rfid2);
    const dbCopy2 = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copy2Id]);
    assert('13. Database Copy 2 status updated to "issued"', dbCopy2.rows[0]?.status === 'issued');

    console.log('\n--- SCENARIO 4: Already-Issued / Unavailable Copy Rejection (409 Conflict) ---');
    const doubleIssueRes = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: librarian.headers,
      body: {
        copyId: copy1Id,
        barcode: barcode1,
        memberId: member1Id,
        borrowDays: 14
      }
    });

    assert('14. Issuing already-issued copy is rejected with 409 Conflict', doubleIssueRes.status === 409);

    console.log('\n--- SCENARIO 5: Mismatched RFID Tag Rejection (400 Bad Request) ---');
    // Create a temporary available copy to test mismatched RFID
    const tempBarcode = `BC-DS-${timestamp}-TEMP`;
    const tempRfid = `RFID-DS-${timestamp}-TEMP`;
    const tempCopy = await queryDB(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, condition, status)
       VALUES ($1, $2, $3, $4, $5, 5, 'new', 'available')
       RETURNING id`,
      [tenantId, testBookId, mainBranchId, tempBarcode, tempRfid]
    );
    const tempCopyId = tempCopy.rows[0].id;

    const mismatchedRfidRes = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: librarian.headers,
      body: {
        copyId: tempCopyId,
        barcode: tempBarcode,
        rfidTag: 'WRONG-RFID-TAG-999',
        memberId: member1Id,
        borrowDays: 14
      }
    });

    assert('15. Mismatched RFID tag rejected with 400 Bad Request', mismatchedRfidRes.status === 400);

    console.log('\n--- SCENARIO 6: Invalid / Non-Existent Copy Rejection (404 Not Found) ---');
    const invalidCopyRes = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: librarian.headers,
      body: {
        copyId: '00000000-0000-0000-0000-000000000000',
        barcode: 'NON-EXISTENT-BARCODE',
        memberId: member1Id,
        borrowDays: 14
      }
    });

    assert('16. Non-existent copy rejected with 404 Not Found', invalidCopyRes.status === 404);

    console.log('\n--- SCENARIO 7: Branch-Restricted Staff Validation (403 Forbidden) ---');
    // Assistant Librarian assigned to Semi Branch tries to issue Copy 3 (located at Main Branch)
    const crossBranchRes = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: assistant.headers,
      body: {
        copyId: copy3NoRfidId,
        barcode: barcode3,
        memberId: member1Id,
        borrowDays: 14
      }
    });

    assert('17. Assistant librarian forbidden from issuing copy at another branch (403)', crossBranchRes.status === 403);

    // Assistant Librarian CAN issue copy at their assigned Semi Branch
    const semiBranchIssueRes = await apiRequest('/api/circulation/issue', {
      method: 'POST',
      headers: assistant.headers,
      body: {
        copyId: copySemiId,
        barcode: barcodeSemi,
        rfidTag: rfidSemi,
        memberId: member1Id,
        borrowDays: 14
      }
    });

    assert('18. Assistant librarian successfully issues copy at their assigned branch', semiBranchIssueRes.status === 201);

    console.log('\n--- SCENARIO 8: Full Circulation Lifecycle Regression Check ---');
    // Active loans listing
    const activeLoansRes = await apiRequest('/api/circulation', {
      headers: librarian.headers
    });
    assert('19. GET /api/circulation returns active loans list', activeLoansRes.status === 200 && Array.isArray(activeLoansRes.body));
    const foundActiveLoan = (activeLoansRes.body || []).find(l => l.id === activeLoan1Id);
    assert('20. Issued loan is present in active loans table', Boolean(foundActiveLoan));

    // Renew loan
    const renewRes = await apiRequest(`/api/circulation/${activeLoan1Id}/renew`, {
      method: 'POST',
      headers: librarian.headers,
      body: { borrowDays: 7 }
    });
    assert('21. POST /api/circulation/:id/renew extends due date', renewRes.status === 200);

    // Return book
    const returnRes = await apiRequest(`/api/circulation/${activeLoan1Id}/return`, {
      method: 'POST',
      headers: librarian.headers
    });
    assert('22. POST /api/circulation/:id/return closes loan and returns copy', returnRes.status === 200);

    // Verify copy is restored to available
    const dbCopy1Returned = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copy1Id]);
    assert('23. Database Copy 1 restored to "available" after return', dbCopy1Returned.rows[0]?.status === 'available');

    // Clean up temporary copy
    await queryDB('DELETE FROM book_copies WHERE id = $1', [tempCopyId]);
    if (issueRes2.body?.id) {
      await queryDB('DELETE FROM circulation_events WHERE circulation_id = $1', [issueRes2.body.id]);
      await queryDB('DELETE FROM circulation_records WHERE id = $1', [issueRes2.body.id]);
    }
    if (semiBranchIssueRes.body?.id) {
      await queryDB('DELETE FROM circulation_events WHERE circulation_id = $1', [semiBranchIssueRes.body.id]);
      await queryDB('DELETE FROM circulation_records WHERE id = $1', [semiBranchIssueRes.body.id]);
    }
    if (activeLoan1Id) {
      await queryDB('DELETE FROM circulation_events WHERE circulation_id = $1', [activeLoan1Id]);
      await queryDB('DELETE FROM circulation_records WHERE id = $1', [activeLoan1Id]);
    }
    await queryDB('DELETE FROM book_copies WHERE book_id = $1', [testBookId]);
    await queryDB('DELETE FROM books WHERE id = $1', [testBookId]);

  } catch (err) {
    console.error('Test suite error:', err);
    failed++;
  } finally {
    console.log('\n======================================================================');
    console.log(` SUMMARY: ${passed} passed, ${failed} failed`);
    console.log('======================================================================\n');
    await pool.end();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runSuite();
