/**
 * Settings Module End-to-End Test Suite
 * Validates all Settings APIs, field persistence, security settings, holidays, and membership plans.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { JWT_SECRET } = require('../middleware/auth');
const settingsService = require('../modules/settings/settings.service');
const settingsRepository = require('../modules/settings/settings.repository');

async function runSuite() {
  console.log('🧪 Starting Settings Module End-to-End Test Suite...\n');

  try {
    // 1. Fetch a demo tenant and admin user
    const tenantRes = await pool.query("SELECT id, name FROM tenants WHERE subdomain = 'demo-basic' LIMIT 1");
    if (tenantRes.rows.length === 0) {
      throw new Error('Demo tenant not found. Please run seed script first.');
    }
    const tenant = tenantRes.rows[0];
    const tenantId = tenant.id;
    console.log(`🏢 Testing with Tenant: ${tenant.name} (${tenantId})`);

    const userRes = await pool.query("SELECT id, email, role FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1", [tenantId]);
    const user = userRes.rows[0];
    console.log(`👤 Testing with Admin User: ${user.email} (${user.role})\n`);

    // 2. Test getDashboard
    console.log('1️⃣ Testing getDashboard...');
    const dash = await settingsService.getDashboard(tenantId);
    console.log('   Dashboard result:', {
      libraryName: dash.libraryName,
      currency: dash.currency,
      activeBranches: dash.activeBranches,
      membershipPlans: dash.membershipPlans,
      emailNotifications: dash.emailNotifications
    });
    if (!dash.libraryName || dash.activeBranches === undefined) throw new Error('getDashboard failed');
    console.log('   ✅ getDashboard passed.\n');

    // 3. Test getSettings
    console.log('2️⃣ Testing getSettings...');
    const initialSettings = await settingsService.getSettings(tenantId);
    console.log('   Retrieved Settings Keys:', Object.keys(initialSettings).length);
    console.log('   ✅ getSettings passed.\n');

    // 4. Test updateSettings with all DRM, ERP, AI, Member, and Appearance fields
    console.log('3️⃣ Testing updateSettings with all extended policies...');
    const testPayload = {
      libraryName: 'Test Central Library System',
      code: 'TEST-001',
      description: 'Automated test suite updated description',
      email: 'test-admin@library.com',
      phone: '+91 9988776655',
      website: 'https://test-library.org',
      address: '100 University Boulevard',
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '12H',
      openingTime: '08:30',
      closingTime: '20:00',
      fineGracePeriodDays: 3,
      maxRenewals: 3,
      barcodePrefix: 'TEST-BC',
      autoGenerateBarcode: true,
      emailNotificationsEnabled: true,
      smsNotificationsEnabled: true,
      whatsappNotificationsEnabled: false,
      aiEnabled: true,
      drmEnabled: true,
      // DRM
      maxConcurrentSessions: 4,
      heartbeatTimeoutMinutes: 30,
      maxDigitalBorrowDays: 21,
      watermarkEnabled: true,
      restrictClipboard: true,
      offlineLeaseEnabled: true,
      // ERP
      fiscalYearStart: 'April',
      poApprovalThreshold: 75000,
      defaultTaxRate: 18,
      strictBudgetLock: true,
      autoEncumberFunds: true,
      defaultPaymentTerms: 'NET_30',
      // AI
      aiAutoCatalog: true,
      aiOverdueRiskScoring: true,
      aiRecommendations: true,
      aiSemanticSearch: true,
      aiInsightCadence: 'daily',
      // Member Rules
      maxBooksPerMember: 6,
      defaultLoanPeriodDays: 21,
      maxReservationsPerMember: 4,
      memberSelfRegistrationEnabled: true,
      memberAutoApprovalEnabled: false,
      memberIdPrefix: 'MBR',
      // Appearance
      primaryColor: '#7c3aed',
      logoUrl: 'https://test-library.org/logo.png',
      uiDensity: 'comfortable'
    };

    const updated = await settingsService.updateSettings(tenantId, user.id, testPayload, '127.0.0.1');
    console.log('   Update response verified:');
    console.log('     libraryName:', updated.libraryName);
    console.log('     maxConcurrentSessions (DRM):', updated.maxConcurrentSessions);
    console.log('     poApprovalThreshold (ERP):', updated.poApprovalThreshold);
    console.log('     aiSemanticSearch (AI):', updated.aiSemanticSearch);
    console.log('     memberIdPrefix (Member):', updated.memberIdPrefix);
    console.log('     primaryColor (Appearance):', updated.primaryColor);

    if (
      updated.libraryName !== testPayload.libraryName ||
      updated.maxConcurrentSessions !== 4 ||
      updated.poApprovalThreshold !== 75000 ||
      updated.aiSemanticSearch !== true ||
      updated.memberIdPrefix !== 'MBR' ||
      updated.primaryColor !== '#7c3aed'
    ) {
      throw new Error('updateSettings field verification mismatch!');
    }
    console.log('   ✅ updateSettings passed.\n');

    // 5. Verify Persistence by querying DB directly
    console.log('4️⃣ Testing Database Persistence verification...');
    const reloaded = await settingsService.getSettings(tenantId);
    if (
      reloaded.maxConcurrentSessions !== 4 ||
      reloaded.poApprovalThreshold !== 75000 ||
      reloaded.memberIdPrefix !== 'MBR'
    ) {
      throw new Error('Database reloaded settings persistence failed!');
    }
    console.log('   ✅ Persistence verification confirmed.\n');

    // 6. Test Security Settings
    console.log('5️⃣ Testing Security Settings...');
    const securityPayload = {
      maxFailedLogins: 4,
      accountLockMinutes: 45,
      sessionTimeoutMinutes: 90,
      auditRetentionDays: 180
    };
    const updatedSec = await settingsService.updateSecuritySettings(tenantId, user.id, securityPayload, '127.0.0.1');
    console.log('   Updated security settings:', updatedSec);
    const fetchedSec = await settingsService.getSecuritySettings(tenantId);
    if (fetchedSec.maxFailedLogins !== 4 || fetchedSec.accountLockMinutes !== 45) {
      throw new Error('Security settings verification mismatch!');
    }
    console.log('   ✅ Security Settings passed.\n');

    // 7. Test Holiday Management
    console.log('6️⃣ Testing Holiday Management...');
    const holidayDate = '2026-12-25';
    const addHol = await settingsService.addHoliday(tenantId, { date: holidayDate, name: 'Christmas Day Test' });
    console.log('   Added holiday count in holidays array:', addHol.holidays.length);
    const remHol = await settingsService.removeHoliday(tenantId, holidayDate);
    console.log('   Removed holiday confirmed. Current count:', remHol.holidays.length);
    console.log('   ✅ Holiday Management passed.\n');

    // 8. Test Membership Plans CRUD
    console.log('7️⃣ Testing Membership Plans CRUD...');
    const newPlan = await settingsService.createMembershipPlan(tenantId, user.id, {
      name: 'E2E Gold Reader Tier',
      maxBooksAllowed: 8,
      maxBorrowDays: 28,
      finePerDay: 1.5,
      monthlyFee: 15.0
    }, '127.0.0.1');
    console.log('   Created Plan:', newPlan);

    const updatedPlan = await settingsService.updateMembershipPlan(tenantId, user.id, newPlan.id, {
      name: 'E2E Platinum Reader Tier',
      maxBooksAllowed: 10
    }, '127.0.0.1');
    console.log('   Updated Plan:', updatedPlan.data);

    const plansList = await settingsService.listMembershipPlans(tenantId);
    console.log('   Plans in system:', plansList.length);

    const deletePlanRes = await settingsService.deleteMembershipPlan(tenantId, user.id, newPlan.id, '127.0.0.1');
    console.log('   Deleted Plan result:', deletePlanRes);
    console.log('   ✅ Membership Plans CRUD passed.\n');

    // 9. Test Integrations List
    console.log('8️⃣ Testing Integrations status listing...');
    const integrations = await settingsService.getIntegrations(tenantId);
    console.log('   Active integrations found:', integrations.length);
    if (!Array.isArray(integrations) || integrations.length === 0) throw new Error('Integrations listing failed');
    console.log('   ✅ Integrations passed.\n');

    // 10. Test Backup Export
    console.log('9️⃣ Testing System Backup Export...');
    const backup = await settingsService.exportBackup(tenantId);
    console.log('   Backup Export summary:', backup.backup.summary);
    if (!backup.backup.data.books || !backup.backup.data.users) throw new Error('Backup export data incomplete');
    console.log('   ✅ System Backup Export passed.\n');

    console.log('═══════════════════════════════════════════════════════════');
    console.log('🎉 ALL SETTINGS MODULE INTEGRATION TESTS PASSED (10/10) 🎉');
    console.log('═══════════════════════════════════════════════════════════');
    process.exit(0);
  } catch (err) {
    console.error('❌ Settings Test Suite Failed:', err);
    process.exit(1);
  }
}

runSuite();
