// Automated Verification Test Suite for Centralized Notifications Center Module
// Run with: node backend/scripts/test-notifications-suite.js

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

async function runNotificationsSuite() {
  console.log('🔔 Starting Centralized Notifications Center Verification Suite...\n');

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
    // 1. Tenant Admin Login
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Unread Badge Telemetry Count
    const unreadRes = await request('GET', '/notifications/unread-count', null, adminToken);
    assert('Test 2: Unread Badge Telemetry Count (Header Bell Badge)', unreadRes.status === 200 && typeof unreadRes.body?.unreadCount === 'number');

    // 3. Dispatch Custom Actionable Notification
    const notifTitle = `Purchase Order Approval Needed ${Date.now().toString().slice(-4)}`;
    const createRes = await request('POST', '/notifications', {
      title: notifTitle,
      message: 'PO-2026-00891 requires your review and budget approval.',
      category: 'procurement',
      priority: 'high',
      actionUrl: '/procurement'
    }, adminToken);
    const notifId = createRes.body?.id;
    assert('Test 3: Dispatch Custom Actionable Notification', createRes.status === 201 && Boolean(notifId) && createRes.body?.category === 'procurement');

    // 4. Trigger Batch Overdue Reminders
    const batchRes = await request('POST', '/notifications/batch-overdue', {}, adminToken);
    assert('Test 4: Trigger Automated Batch Overdue Reminders', batchRes.status === 201 || batchRes.status === 200);

    // 5. Filter Notifications by Category & Tab
    const listRes = await request('GET', `/notifications?category=procurement&tab=unread`, null, adminToken);
    assert('Test 5: Search & Filter Notifications by Tab and Module Category', listRes.status === 200 && Array.isArray(listRes.body) && listRes.body.some(n => n.id === notifId));

    // 6. Mark Single Notification as Read
    const readRes = await request('PATCH', `/notifications/${notifId}/read`, {}, adminToken);
    assert('Test 6: Mark Single Notification as Read', readRes.status === 200 && readRes.body?.isRead === true);

    // 7. Mark All Notifications as Read
    const readAllRes = await request('PATCH', '/notifications/read-all', {}, adminToken);
    assert('Test 7: Mark All Notifications as Read', readAllRes.status === 200);

    // 8. Manage Notification Preferences
    const prefRes = await request('PATCH', '/notifications/preferences', {
      inAppEnabled: true,
      emailEnabled: true,
      pushEnabled: true,
      smsEnabled: false
    }, adminToken);
    assert('Test 8: Notification Preference Settings Matrix (In-App, Email, Push, SMS)', prefRes.status === 200 && prefRes.body?.inAppEnabled === true);

    // 9. Dismiss Notification
    const delRes = await request('DELETE', `/notifications/${notifId}`, null, adminToken);
    assert('Test 9: Dismiss Notification', delRes.status === 200 && delRes.body?.deleted === true);

    // 10. Strict Cross-Tenant & User Notification Isolation
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossRes = await request('GET', '/notifications', null, tenantBToken);
    assert('Test 10: Strict Cross-Tenant Notification Isolation', crossRes.status === 200 && Array.isArray(crossRes.body) && !crossRes.body.some(n => n.id === notifId));

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`CENTRALIZED NOTIFICATIONS ENGINE TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runNotificationsSuite();
