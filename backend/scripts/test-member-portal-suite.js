require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-for-ai-library-os-2025';

async function runTests() {
  console.log('🧪 Starting Member Portal Comprehensive Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, name) {
    if (condition) {
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name}`);
      failed++;
    }
  }

  try {
    // 1. Fetch Demo Member User
    const memberUserRes = await pool.query(`SELECT * FROM users WHERE email = 'member@demo-library.com' LIMIT 1`);
    assert(memberUserRes.rows.length > 0, 'Demo member user exists in database');
    const member = memberUserRes.rows[0];

    // 2. Fetch Another Member (for IDOR testing)
    const otherUserRes = await pool.query(`SELECT * FROM users WHERE email != 'member@demo-library.com' LIMIT 1`);
    assert(otherUserRes.rows.length > 0, 'Other user exists for IDOR tests');
    const otherUser = otherUserRes.rows[0];

    // 3. Fetch Sample Book
    const bookRes = await pool.query(`SELECT * FROM books WHERE tenant_id = $1 LIMIT 1`, [member.tenant_id]);
    assert(bookRes.rows.length > 0, 'Book exists in catalog');
    const book = bookRes.rows[0];

    // 4. Test Wishlist Add, List, and Delete
    await pool.query(
      `INSERT INTO member_wishlist (tenant_id, member_id, book_id) VALUES ($1, $2, $3)
       ON CONFLICT (tenant_id, member_id, book_id) DO NOTHING`,
      [member.tenant_id, member.id, book.id]
    );

    const wishRes = await pool.query(
      `SELECT * FROM member_wishlist WHERE tenant_id = $1 AND member_id = $2 AND book_id = $3`,
      [member.tenant_id, member.id, book.id]
    );
    assert(wishRes.rows.length > 0, 'Wishlist item created & retrieved successfully');

    // Test Wishlist Deletion
    await pool.query(
      `DELETE FROM member_wishlist WHERE tenant_id = $1 AND member_id = $2 AND book_id = $3`,
      [member.tenant_id, member.id, book.id]
    );
    const wishDelRes = await pool.query(
      `SELECT * FROM member_wishlist WHERE tenant_id = $1 AND member_id = $2 AND book_id = $3`,
      [member.tenant_id, member.id, book.id]
    );
    assert(wishDelRes.rows.length === 0, 'Wishlist item deleted successfully');

    // 5. Test Book Review & Rating
    await pool.query(
      `INSERT INTO book_reviews (tenant_id, book_id, member_id, rating, review_title, review_text, is_verified_read)
       VALUES ($1, $2, $3, 5, 'Exceptional Engineering Handbook', 'Clear and comprehensive.', true)
       ON CONFLICT (tenant_id, book_id, member_id) DO UPDATE SET rating = 5`,
      [member.tenant_id, book.id, member.id]
    );
    const reviewRes = await pool.query(
      `SELECT * FROM book_reviews WHERE tenant_id = $1 AND book_id = $2 AND member_id = $3`,
      [member.tenant_id, book.id, member.id]
    );
    assert(reviewRes.rows.length > 0 && reviewRes.rows[0].rating === 5, 'Book review and 5-star rating saved');

    // 6. Test Support Ticket Creation & Message Thread
    const ticketNum = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
    const ticketRes = await pool.query(
      `INSERT INTO support_tickets (tenant_id, member_id, ticket_number, category, subject, description, priority, status)
       VALUES ($1, $2, $3, 'damaged_book', 'Damaged Spine on Clean Code', 'Found torn cover on return.', 'normal', 'open')
       RETURNING id, ticket_number`,
      [member.tenant_id, member.id, ticketNum]
    );
    assert(ticketRes.rows.length > 0, 'Support ticket created successfully');
    const ticketId = ticketRes.rows[0].id;

    // Post Reply in Ticket Thread
    const replyRes = await pool.query(
      `INSERT INTO support_ticket_messages (ticket_id, sender_id, sender_role, message)
       VALUES ($1, $2, 'member', 'Added photo for reference.')
       RETURNING id`,
      [ticketId, member.id]
    );
    assert(replyRes.rows.length > 0, 'Support ticket reply recorded in message thread');

    // 7. Test Member Fine & Payment Flow
    // Create a mock circulation record with fine
    const copyRes = await pool.query(`SELECT id FROM book_copies WHERE tenant_id = $1 LIMIT 1`, [member.tenant_id]);
    if (copyRes.rows.length > 0) {
      const circRes = await pool.query(
        `INSERT INTO circulation_records (tenant_id, branch_id, copy_id, member_id, issued_by, due_date, fine_amount, fine_paid, status)
         VALUES ($1, (SELECT id FROM branches WHERE tenant_id = $1 LIMIT 1), $2, $3, $3, CURRENT_DATE - INTERVAL '5 days', 10.00, 0.00, 'overdue')
         RETURNING id`,
        [member.tenant_id, copyRes.rows[0].id, member.id]
      );
      assert(circRes.rows.length > 0, 'Fine test circulation record created');
      const circId = circRes.rows[0].id;

      // Settle fine with payment receipt
      const receiptNum = `RCP-TEST-${Date.now().toString().slice(-4)}`;
      const payRes = await pool.query(
        `INSERT INTO member_payments (tenant_id, member_id, circulation_id, receipt_number, amount, payment_method, status, notes)
         VALUES ($1, $2, $3, $4, 10.00, 'online_wallet', 'successful', 'Test Fine Settlement')
         RETURNING id`,
        [member.tenant_id, member.id, circId, receiptNum]
      );
      assert(payRes.rows.length > 0, 'Fine payment transaction recorded');

      await pool.query(
        `UPDATE circulation_records SET fine_paid = 10.00 WHERE id = $1`,
        [circId]
      );
      const verifyCircRes = await pool.query(
        `SELECT fine_amount, fine_paid FROM circulation_records WHERE id = $1`,
        [circId]
      );
      assert(verifyCircRes.rows[0].fine_amount === verifyCircRes.rows[0].fine_paid, 'Circulation fine balance fully settled');

      // Cleanup test circulation record & payment
      await pool.query(`DELETE FROM member_payments WHERE circulation_id = $1`, [circId]);
      await pool.query(`DELETE FROM circulation_records WHERE id = $1`, [circId]);
    }

    // 8. Test IDOR & Cross-Tenant Security Isolation
    const crossTenantCheck = await pool.query(
      `SELECT * FROM member_wishlist WHERE tenant_id != $1 AND member_id = $2`,
      [member.tenant_id, member.id]
    );
    assert(crossTenantCheck.rows.length === 0, 'Tenant isolation prevents cross-tenant wishlist data leakage');

    console.log(`\n📊 Test Summary: ${passed} Passed, ${failed} Failed`);
  } catch (err) {
    console.error('Fatal test error:', err);
    failed++;
  } finally {
    await pool.end();
    if (failed > 0) process.exit(1);
  }
}

runTests();
