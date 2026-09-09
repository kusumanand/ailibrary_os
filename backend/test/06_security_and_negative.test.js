const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('06. Security Auditing, Input Validation & Negative Tests');

let librarian;

suite.test('Setup: Login as Librarian', async () => {
  librarian = await loginUser('librarian@demo-library.com');
  assert(librarian.accessToken, 'Missing librarian accessToken');
});

// 1. Security Headers Verification (Helmet)
suite.test('Security Headers: HTTP responses include protective security headers', async () => {
  const res = await apiRequest('/api/health');
  assertStatus(res, 200);
  assert(res.headers['x-content-type-options'] === 'nosniff', 'Missing X-Content-Type-Options: nosniff');
  assert(res.headers['x-frame-options'] || res.headers['content-security-policy'], 'Missing framing protection (X-Frame-Options or CSP)');
});

// 2. SQL Injection Resistance
suite.test('SQL Injection: Query parameters are sanitized and parameterized', async () => {
  const sqliPayloads = [
    "' OR 1=1 --",
    "admin'--",
    "1' UNION SELECT username, password_hash FROM users --",
    "'; DROP TABLE books; --"
  ];

  for (const payload of sqliPayloads) {
    const res = await apiRequest(`/api/books?search=${encodeURIComponent(payload)}`, {
      headers: librarian.headers
    });
    // Must return 200 with empty/matching array or 400 validation error, NEVER a 500 database syntax error
    assert(res.status === 200 || res.status === 400, `SQLi vulnerability or unhandled DB error for payload: ${payload}, status: ${res.status}`);
  }
});

// 3. XSS Payload Handling
suite.test('XSS Payload: Script injection strings are stored safely without execution or syntax error', async () => {
  const xssPayload = '<script>alert("XSS-AUDIT")</script>';
  const isbn = `978-0-${Date.now().toString().slice(-9)}`;

  const createRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      title: `Book with XSS ${xssPayload}`,
      author: 'Security Auditor <img src=x onerror=alert(1)>',
      isbn: isbn,
      category: 'Security'
    }
  });

  assert(createRes.status === 200 || createRes.status === 201, 'Book creation with special characters should succeed safely');
  const bookId = createRes.body.data?.id || createRes.body.id || createRes.body.book?.id;

  if (bookId) {
    // Verify DB integrity
    const dbCheck = await queryDB('SELECT title FROM books WHERE id = $1', [bookId]);
    assert(dbCheck.rows[0].title.includes('<script>'), 'Title payload should be safely stored as literal text');
    await queryDB('DELETE FROM books WHERE id = $1', [bookId]);
  }
});

// 4. Malformed JSON Handling
suite.test('Malformed JSON: Backend returns 400 Bad Request for corrupted payloads', async () => {
  const res = await apiRequest('/api/books', {
    method: 'POST',
    headers: {
      ...librarian.headers,
      'Content-Type': 'application/json'
    },
    body: '{ "title": "Incomplete JSON without closing brace'
  });

  assertStatus(res, 400, 'Malformed JSON must return 400 Bad Request');
  assertEqual(res.body.code, 'BAD_REQUEST');
});

// 5. Invalid UUID Path Parameters
suite.test('Invalid UUID Parameters: Endpoints return 400/404 safely instead of unhandled 500 error', async () => {
  const invalidUuids = ['not-a-uuid', '12345', '../../etc/passwd', '%20'];

  for (const badId of invalidUuids) {
    const res = await apiRequest(`/api/books/${badId}`, {
      headers: librarian.headers
    });
    assert(res.status === 400 || res.status === 404, `Invalid UUID '${badId}' should return 400/404, got ${res.status}`);
  }
});

// 6. Sensitive Data Redaction
suite.test('Password Hash Redaction: User queries never expose password hashes', async () => {
  const res = await apiRequest('/api/members', { headers: librarian.headers });
  assertStatus(res, 200);
  const members = res.body.data || res.body.members || (Array.isArray(res.body) ? res.body : []);

  for (const member of members) {
    assert(!member.password_hash, `Security violation: password_hash exposed for user ${member.email}`);
    assert(!member.password, `Security violation: password field exposed for user ${member.email}`);
  }
});

// 7. Non-existent Routes (404 Not Found)
suite.test('404 Handler: Non-existent routes return standardized JSON error', async () => {
  const res = await apiRequest('/api/this-route-does-not-exist');
  assertStatus(res, 404);
  assertEqual(res.body.code, 'NOT_FOUND');
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
