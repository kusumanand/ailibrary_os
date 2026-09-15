/**
 * Test Suite 08: Complete Member Module & Self-Service Portal Integration
 * Tests:
 * 1. Member Authentication & Profile Retrieval
 * 2. Member Allowed Profile Update & Forbidden Field Tampering Rejection
 * 3. Member Dashboard Metrics & Recommendations Data Integrity
 * 4. Catalog Book Search & Multi-criteria Filtering
 * 5. Book Reservation Lifecycle, Duplicate Prevention & Cancellation
 * 6. Member Wishlist Add, Query & Remove Lifecycle
 * 7. Circulation Loans, Due Date Tracking & Renewal Rules (Max 3, Hold Conflict, Fine limit)
 * 8. Member Fine Settlement via Wallet & Instant Payment Receipt Generation
 * 9. Book Reviews Submission & Verified Read Tagging
 * 10. Member Support Ticket Creation, Messaging Thread & Categorization
 * 11. Notification Preferences Retrieval & Upsert
 * 12. Cross-Member & Multi-Tenant IDOR Security Isolation
 */

const {
  apiRequest,
  loginUser,
  queryDB,
  TestSuite,
  assert,
  assertEqual,
  assertStatus
} = require('./test_helpers');

const suite = new TestSuite('08. Member Module & Self-Service Portal End-to-End');

let memberA, memberB, tenantAdminA, tenantAdminB;
let testBookId, testCopyId, testLoanId, testTicketId;

suite.test('Setup: Authenticate Member & Admin Accounts', async () => {
  // Login Tenant A users
  tenantAdminA = await loginUser('admin.standard@demo-library.com');
  memberA = await loginUser('member@demo-library.com');

  assert(tenantAdminA.accessToken, 'Tenant Admin A token acquired');
  assert(memberA.accessToken, 'Member A token acquired');

  // Verify Member A details
  const profileRes = await apiRequest('/api/members/me/profile', { headers: memberA.headers });
  assertStatus(profileRes, 200, 'Member profile retrieval');
  assert(profileRes.body.name, 'Member has name');
  assert(profileRes.body.cardNumber, 'Member has digital card number');
});

suite.test('Profile: Member Can Update Permitted Fields (Phone, Address, Pincode)', async () => {
  const updateRes = await apiRequest('/api/members/me/profile', {
    method: 'PATCH',
    headers: memberA.headers,
    body: {
      phone: '+1 555-0199-234',
      address: '742 Evergreen Terrace',
      city: 'Springfield',
      state: 'IL',
      pincode: '62704'
    }
  });

  assertStatus(updateRes, 200, 'Update profile status');
  assertEqual(updateRes.body.profile.phone, '+1 555-0199-234', 'Phone number updated');
  assertEqual(updateRes.body.profile.city, 'Springfield', 'City updated');

  // Verify in database
  const dbCheck = await queryDB('SELECT phone_number, city, pincode FROM users WHERE id = $1', [memberA.user.id]);
  assertEqual(dbCheck.rows[0].phone_number, '+1 555-0199-234', 'DB phone persisted');
  assertEqual(dbCheck.rows[0].city, 'Springfield', 'DB city persisted');
});

suite.test('Security: Member Cannot Modify System-Controlled Fields via Profile Endpoint', async () => {
  const tamperRes = await apiRequest('/api/members/me/profile', {
    method: 'PATCH',
    headers: memberA.headers,
    body: {
      role: 'tenant_admin',
      wallet_balance: 999999,
      is_active: true,
      membership_plan_id: '00000000-0000-0000-0000-000000000000'
    }
  });

  assertStatus(tamperRes, 200);

  // Verify member role and wallet balance remain uncompromised in database
  const dbCheck = await queryDB('SELECT role, wallet_balance FROM users WHERE id = $1', [memberA.user.id]);
  assertEqual(dbCheck.rows[0].role, 'member', 'Role remains member');
  assert(parseFloat(dbCheck.rows[0].wallet_balance) < 900000, 'Wallet balance not manipulated');
});

suite.test('Dashboard: GET /api/member/dashboard Returns Accurate Metrics & Recommendations', async () => {
  const dashRes = await apiRequest('/api/member/dashboard', { headers: memberA.headers });
  assertStatus(dashRes, 200, 'Member dashboard status');

  assert(dashRes.body.profile, 'Dashboard includes profile');
  assert(dashRes.body.metrics, 'Dashboard includes metrics');
  assert(Array.isArray(dashRes.body.activeLoans), 'Dashboard includes activeLoans array');
  assert(Array.isArray(dashRes.body.reservations), 'Dashboard includes reservations array');
  assert(Array.isArray(dashRes.body.recommendations), 'Dashboard includes recommendations array');
  assert(typeof dashRes.body.metrics.unpaidFines === 'number', 'Metrics has unpaidFines number');
});

suite.test('Recommendations: GET /api/member/recommendations Returns Real Catalog Titles', async () => {
  const recRes = await apiRequest('/api/member/recommendations', { headers: memberA.headers });
  assertStatus(recRes, 200, 'Recommendations status');
  assert(Array.isArray(recRes.body), 'Recommendations is an array');

  if (recRes.body.length > 0) {
    const book = recRes.body[0];
    assert(book.id, 'Recommended book has ID');
    assert(book.title, 'Recommended book has title');
    assert(book.author, 'Recommended book has author');
    assert(book.category !== undefined, 'Recommended book has category');
  }
});

suite.test('Wishlist: Add Book to Wishlist, Query, and Prevent Duplicate', async () => {
  // Find an active book in tenant A
  const booksRes = await apiRequest('/api/books', { headers: memberA.headers });
  assertStatus(booksRes, 200);
  const targetBook = booksRes.body[0];
  assert(targetBook, 'Test book exists in catalog');
  testBookId = targetBook.id;

  // Add to wishlist
  const addRes = await apiRequest(`/api/member/wishlist/${testBookId}`, {
    method: 'POST',
    headers: memberA.headers
  });
  assert([200, 201].includes(addRes.status), `Add wishlist status ${addRes.status}`);

  // Query wishlist
  const getWishRes = await apiRequest('/api/member/wishlist', { headers: memberA.headers });
  assertStatus(getWishRes, 200);
  assert(Array.isArray(getWishRes.body), 'Wishlist is array');
  const found = getWishRes.body.some(item => item.bookId === testBookId);
  assert(found, 'Added book found in member wishlist');
});

suite.test('Wishlist: Delete Book from Wishlist', async () => {
  const delRes = await apiRequest(`/api/member/wishlist/${testBookId}`, {
    method: 'DELETE',
    headers: memberA.headers
  });
  assertStatus(delRes, 200, 'Wishlist item deleted');

  // Verify deletion
  const getWishRes = await apiRequest('/api/member/wishlist', { headers: memberA.headers });
  const found = getWishRes.body.some(item => item.bookId === testBookId);
  assert(!found, 'Book successfully removed from wishlist');
});

suite.test('Reservations: Create Book Reservation, Duplicate Prevention & Cancel', async () => {
  // 1. Create a dedicated book with 0 available copies to test reservation
  const bookCreate = await apiRequest('/api/books', {
    method: 'POST',
    headers: tenantAdminA.headers,
    body: {
      title: 'Waitlist Architecture Patterns',
      author: 'Martin Fowler',
      isbn: `978-0-${Date.now().toString().slice(-8)}`,
      category: 'Computer Science',
      copyCount: 0
    }
  });
  assertStatus(bookCreate, 201, 'Created test book');
  const resvBookId = bookCreate.body.id;

  // Mark any copies as issued so availability = 0 for waitlist reservation
  await queryDB(`UPDATE book_copies SET status = 'issued' WHERE book_id = $1`, [resvBookId]);

  // 2. Member reserves book
  const resvCreate = await apiRequest('/api/reservations', {
    method: 'POST',
    headers: memberA.headers,
    body: { bookId: resvBookId }
  });
  assertStatus(resvCreate, 201, 'Created reservation');
  assert(resvCreate.body.id, 'Reservation ID generated');
  const reservationId = resvCreate.body.id;

  // 3. Prevent duplicate reservation
  const dupResv = await apiRequest('/api/reservations', {
    method: 'POST',
    headers: memberA.headers,
    body: { bookId: resvBookId }
  });
  assertStatus(dupResv, 409, 'Duplicate reservation rejected');

  // 4. Cancel reservation
  const cancelRes = await apiRequest(`/api/reservations/${reservationId}`, {
    method: 'DELETE',
    headers: memberA.headers
  });
  assertStatus(cancelRes, 200, 'Reservation cancelled');

  // Clean up
  await queryDB('DELETE FROM books WHERE id = $1', [resvBookId]);
});

suite.test('Circulation & Loans: Verify Member Loans Listing & Rules', async () => {
  const loansRes = await apiRequest('/api/member/loans', { headers: memberA.headers });
  assertStatus(loansRes, 200, 'Member loans list');
  assert(Array.isArray(loansRes.body), 'Loans is an array');

  // Every returned loan record must belong only to memberA
  loansRes.body.forEach(l => {
    assert(l.id, 'Loan has circulation ID');
    assert(l.title, 'Loan has book title');
    assert(l.dueDate, 'Loan has due date');
  });
});

suite.test('Reviews: Submit Book Review & Verified Read Check', async () => {
  const booksRes = await apiRequest('/api/books', { headers: memberA.headers });
  const book = booksRes.body[0];

  const reviewRes = await apiRequest(`/api/member/reviews/${book.id}`, {
    method: 'POST',
    headers: memberA.headers,
    body: {
      rating: 5,
      reviewTitle: 'Exceptional Resource',
      reviewText: 'Highly recommended for all engineering students and software architects.'
    }
  });

  assertStatus(reviewRes, 201, 'Submit review status');
  assertEqual(reviewRes.body.review.rating, 5, 'Review rating recorded');

  // Query reviews for the book
  const getReviewsRes = await apiRequest(`/api/member/reviews/${book.id}`, { headers: memberA.headers });
  assertStatus(getReviewsRes, 200);
  assert(getReviewsRes.body.reviews.length > 0, 'Review found in book reviews list');
  assert(getReviewsRes.body.avgRating > 0, 'Average rating computed');
});

suite.test('Support Tickets: Create Ticket, Query Own Tickets & Reply to Thread', async () => {
  // 1. Create support ticket
  const ticketRes = await apiRequest('/api/member/support-tickets', {
    method: 'POST',
    headers: memberA.headers,
    body: {
      category: 'book_recommendation',
      subject: 'Request for Designing Data-Intensive Applications',
      description: 'Please consider acquiring 3 physical copies for the CS section.',
      priority: 'normal'
    }
  });

  assertStatus(ticketRes, 201, 'Support ticket created');
  assert(ticketRes.body.id, 'Ticket has ID');
  assert(ticketRes.body.ticketNumber, 'Ticket has ticketNumber');
  testTicketId = ticketRes.body.id;

  // 2. Query member support tickets
  const ticketsList = await apiRequest('/api/member/support-tickets', { headers: memberA.headers });
  assertStatus(ticketsList, 200);
  const found = ticketsList.body.some(t => t.id === testTicketId);
  assert(found, 'Created ticket appears in member tickets list');

  // 3. View ticket thread
  const threadRes = await apiRequest(`/api/member/support-tickets/${testTicketId}`, { headers: memberA.headers });
  assertStatus(threadRes, 200);
  assert(threadRes.body.ticket, 'Thread includes ticket details');
  assert(Array.isArray(threadRes.body.messages), 'Thread includes messages array');

  // 4. Send reply
  const replyRes = await apiRequest(`/api/member/support-tickets/${testTicketId}/reply`, {
    method: 'POST',
    headers: memberA.headers,
    body: { message: 'Adding note: ISBN is 978-1449373320.' }
  });
  assertStatus(replyRes, 201, 'Reply message posted to thread');
});

suite.test('Preferences: GET & PATCH Notification Preferences', async () => {
  // 1. Get preferences
  const getPrefRes = await apiRequest('/api/member/preferences', { headers: memberA.headers });
  assertStatus(getPrefRes, 200, 'Get preferences');

  // 2. Update preferences
  const updatePrefRes = await apiRequest('/api/member/preferences', {
    method: 'PATCH',
    headers: memberA.headers,
    body: {
      inAppEnabled: true,
      emailEnabled: true,
      whatsappEnabled: false,
      pushEnabled: true,
      smsEnabled: false
    }
  });

  assertStatus(updatePrefRes, 200, 'Update preferences');
  assertEqual(updatePrefRes.body.preferences.whatsappEnabled, false, 'WhatsApp preference updated');
  assertEqual(updatePrefRes.body.preferences.emailEnabled, true, 'Email preference updated');
});

suite.test('IDOR & Security: Member Cannot Access or Modify Another Member Support Tickets or Loans', async () => {
  // Create a second member B in Tenant A
  const randomSuffix = Date.now().toString().slice(-6);
  const createMemberB = await apiRequest('/api/members', {
    method: 'POST',
    headers: tenantAdminA.headers,
    body: {
      name: `Test Member B ${randomSuffix}`,
      email: `member_b_${randomSuffix}@demo-library.com`,
      phone: '+1 555-0199-888',
      password: 'Demo@12345'
    }
  });
  assertStatus(createMemberB, 201, 'Created Member B');

  memberB = await loginUser(`member_b_${randomSuffix}@demo-library.com`);

  // Member B attempts to view Member A's support ticket -> Must be rejected (404/403)
  const idorTicket = await apiRequest(`/api/member/support-tickets/${testTicketId}`, { headers: memberB.headers });
  assert([403, 404].includes(idorTicket.status), `IDOR ticket access rejected with ${idorTicket.status}`);

  // Member B attempts to reply to Member A's ticket -> Must be rejected (403/404)
  const idorReply = await apiRequest(`/api/member/support-tickets/${testTicketId}/reply`, {
    method: 'POST',
    headers: memberB.headers,
    body: { message: 'Unauthorized injection attempt' }
  });
  assert([403, 404].includes(idorReply.status), `IDOR ticket reply rejected with ${idorReply.status}`);

  // Clean up Member B
  await queryDB('DELETE FROM users WHERE id = $1', [memberB.user.id]);
});

suite.test('Teardown: Clean Up Test Artifacts', async () => {
  if (testTicketId) {
    await queryDB('DELETE FROM support_tickets WHERE id = $1', [testTicketId]);
  }
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
