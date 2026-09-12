const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');
const jwt = require('jsonwebtoken');
const { encrypt, decrypt, mask, maskCredentialsObject } = require('../utils/encryption');
const integrationsService = require('../modules/settings/integrations.service');
const integrationsRepo = require('../modules/settings/integrations.repository');

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_here_change_in_production';
const BASE_URL = 'http://localhost:5000/api';

async function runSuite() {
  console.log('======================================================================');
  console.log('=== LIBRARICORE: SERVICE-SPECIFIC INTEGRATIONS TEST SUITE ===');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    if (cond) {
      console.log(`  [PASS] ${msg}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${msg}`);
      failed++;
    }
  }

  try {
    // --- SECTION 1: Encryption & Masking Unit Tests ---
    console.log('--- SECTION 1: AES-256-GCM Encryption & Masking Utilities ---');
    const sampleKey = 'sk-proj-abc123xyz7890secretkey';
    const encrypted = encrypt(sampleKey);
    assert(encrypted && encrypted.includes(':') && encrypted !== sampleKey, 'Secret encrypted to cipher string');
    
    const decrypted = decrypt(encrypted);
    assert(decrypted === sampleKey, 'Encrypted secret decrypted cleanly back to exact plaintext');

    const masked = mask(sampleKey);
    assert(masked === '••••••••tkey', `Masked string shows only last 4 chars (Got ${masked})`);

    const credsObj = { apiKey: 'sk-12345678', password: 'mySecretPassword99' };
    const maskedObj = maskCredentialsObject(credsObj);
    assert(maskedObj.apiKey === '••••••••5678', 'Credentials object masks apiKey');
    assert(maskedObj.password === '••••••••rd99', 'Credentials object masks password');

    // --- SECTION 2: Fetch Test Tenants ---
    console.log('\n--- SECTION 2: Multi-Tenant Test Setup ---');
    const tenantsRes = await pool.query("SELECT id, name, subdomain FROM tenants ORDER BY created_at ASC LIMIT 2");
    if (tenantsRes.rows.length < 2) {
      throw new Error('At least 2 tenants required for isolation testing.');
    }
    const tenantA = tenantsRes.rows[0];
    const tenantB = tenantsRes.rows[1];
    console.log(`  Tenant A: ${tenantA.name} (${tenantA.id})`);
    console.log(`  Tenant B: ${tenantB.name} (${tenantB.id})`);

    const adminA = await pool.query("SELECT id, email, role FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1", [tenantA.id]);
    const adminB = await pool.query("SELECT id, email, role FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1", [tenantB.id]);
    const memberA = await pool.query("SELECT id, email, role FROM users WHERE tenant_id = $1 AND role = 'member' LIMIT 1", [tenantA.id]);

    const adminUserA = adminA.rows[0];
    const adminUserB = adminB.rows[0];
    const memberUserA = memberA.rows[0];

    // --- SECTION 3: Create Integrations across Providers ---
    console.log('\n--- SECTION 3: Provider-Specific Integration Creation ---');
    
    // 1. WhatsApp
    const waPayload = {
      name: 'Central Library WhatsApp Cloud',
      type: 'whatsapp',
      provider: 'meta_cloud',
      config: { phoneNumberId: '109823487192834', businessAccountId: '98273491823' },
      credentials: { apiKey: 'EAABw_secret_whatsapp_token_12345' },
      isEnabled: true
    };
    const waRes = await integrationsService.create(tenantA.id, adminUserA.id, waPayload, '127.0.0.1');
    const waIntegration = waRes.data;
    assert(waIntegration && waIntegration.id, 'Created WhatsApp integration');
    assert(waIntegration.maskedPreview.apiKey === '••••••••2345', 'WhatsApp API key masked in response');
    assert(!waIntegration.credentials && !waIntegration.encryptedCredentials, 'No plaintext or raw encrypted credentials exposed in response');

    // Verify DB level encryption
    const dbRow = await integrationsRepo.getIntegrationWithCredentials(tenantA.id, waIntegration.id);
    assert(dbRow.encrypted_credentials && dbRow.encrypted_credentials.includes(':'), 'Database stores AES-256-GCM encrypted credentials');
    const dbDecrypted = decrypt(dbRow.encrypted_credentials);
    assert(dbDecrypted.apiKey === 'EAABw_secret_whatsapp_token_12345', 'Decrypted DB credentials match original input');

    // 2. Email / SMTP
    const emailPayload = {
      name: 'Institutional SMTP Gateway',
      type: 'email',
      provider: 'smtp',
      config: { smtpHost: 'smtp.library.edu', smtpPort: 587, smtpUser: 'notifications@library.edu', fromEmail: 'no-reply@library.edu' },
      credentials: { password: 'SuperSecretSmtpPassword99' },
      isEnabled: true
    };
    const emailRes = await integrationsService.create(tenantA.id, adminUserA.id, emailPayload, '127.0.0.1');
    const emailIntegration = emailRes.data;
    assert(emailIntegration && emailIntegration.id, 'Created SMTP Email integration');
    assert(emailIntegration.maskedPreview.password === '••••••••rd99', 'SMTP password masked in response');

    // 3. Payment Gateway (Razorpay)
    const paymentPayload = {
      name: 'Fine Collection Razorpay',
      type: 'payment',
      provider: 'razorpay',
      config: { environment: 'sandbox' },
      credentials: { keyId: 'rzp_test_public_key_1122', secretKey: 'rzp_secret_key_8899' },
      isEnabled: true
    };
    const paymentRes = await integrationsService.create(tenantA.id, adminUserA.id, paymentPayload, '127.0.0.1');
    const paymentIntegration = paymentRes.data;
    assert(paymentIntegration && paymentIntegration.id, 'Created Payment integration');
    assert(paymentIntegration.maskedPreview.secretKey === '••••••••8899', 'Payment secret key masked in response');

    // 4. AI Engine
    const aiPayload = {
      name: 'OpenAI GPT-4o Assistant',
      type: 'ai',
      provider: 'openai',
      endpointUrl: 'https://api.openai.com/v1',
      config: { model: 'gpt-4o' },
      credentials: { apiKey: 'sk-proj-super-secret-openai-api-key-9999' },
      isEnabled: true
    };
    const aiRes = await integrationsService.create(tenantA.id, adminUserA.id, aiPayload, '127.0.0.1');
    const aiIntegration = aiRes.data;
    assert(aiIntegration && aiIntegration.id, 'Created AI Engine integration');

    // 5. Custom Webhook
    const webhookPayload = {
      name: 'Campus ERP Event Webhook',
      type: 'webhook',
      provider: 'generic_webhook',
      endpointUrl: 'https://httpbin.org/post',
      config: { httpMethod: 'POST' },
      credentials: { token: 'bearer_token_webhook_sec_4321' },
      isEnabled: true
    };
    const webhookRes = await integrationsService.create(tenantA.id, adminUserA.id, webhookPayload, '127.0.0.1');
    const webhookIntegration = webhookRes.data;
    assert(webhookIntegration && webhookIntegration.id, 'Created Webhook integration');

    // --- SECTION 4: List & Get Integrations ---
    console.log('\n--- SECTION 4: Listing & Retrieving Integrations ---');
    const listA = await integrationsService.list(tenantA.id);
    assert(listA.length >= 5, `Tenant A has ${listA.length} custom integrations`);
    for (const item of listA) {
      assert(!item.encryptedCredentials, `Item ${item.name} does not leak encryptedCredentials`);
      assert(item.maskedPreview !== undefined, `Item ${item.name} has masked preview`);
    }

    // --- SECTION 5: SSRF Protection & Connection Testing ---
    console.log('\n--- SECTION 5: SSRF Protection & Connection Testing ---');
    
    // SSRF Test 1: Localhost attempt
    let ssrfBlocked1 = false;
    try {
      await integrationsService.create(tenantA.id, adminUserA.id, {
        name: 'Malicious Localhost Webhook',
        type: 'webhook',
        provider: 'generic_webhook',
        endpointUrl: 'http://localhost:5000/internal',
        credentials: {}
      }, '127.0.0.1');
    } catch (err) {
      ssrfBlocked1 = err.message.includes('internal host');
    }
    assert(ssrfBlocked1, 'SSRF Protection blocked localhost URL');

    // SSRF Test 2: AWS Metadata endpoint attempt
    let ssrfBlocked2 = false;
    try {
      await integrationsService.create(tenantA.id, adminUserA.id, {
        name: 'Malicious Cloud Metadata Webhook',
        type: 'webhook',
        provider: 'generic_webhook',
        endpointUrl: 'http://169.254.169.254/latest/meta-data',
        credentials: {}
      }, '127.0.0.1');
    } catch (err) {
      ssrfBlocked2 = err.message.includes('metadata');
    }
    assert(ssrfBlocked2, 'SSRF Protection blocked cloud metadata (169.254.169.254) URL');

    // SSRF Test 3: Private IP range 192.168.1.1
    let ssrfBlocked3 = false;
    try {
      await integrationsService.create(tenantA.id, adminUserA.id, {
        name: 'Malicious Private Range Webhook',
        type: 'webhook',
        provider: 'generic_webhook',
        endpointUrl: 'http://192.168.1.1/admin',
        credentials: {}
      }, '127.0.0.1');
    } catch (err) {
      ssrfBlocked3 = err.message.includes('private network range');
    }
    assert(ssrfBlocked3, 'SSRF Protection blocked private network range (192.168.x)');

    // Real Connection Test on created WhatsApp / SMTP / Webhook
    console.log('\n  Testing WhatsApp Connection Test...');
    const waTest = await integrationsService.testConnection(tenantA.id, adminUserA.id, waIntegration.id, '127.0.0.1');
    assert(waTest.data && waTest.data.testResult, 'WhatsApp test returned structured result');
    assert(waTest.data.testResult.latencyMs !== undefined, `WhatsApp test latency recorded (${waTest.data.testResult.latencyMs}ms)`);

    console.log('  Testing SMTP Connection Test...');
    const smtpTest = await integrationsService.testConnection(tenantA.id, adminUserA.id, emailIntegration.id, '127.0.0.1');
    assert(smtpTest.data && smtpTest.data.testResult.status === 'connected', 'SMTP connection validated');

    console.log('  Testing Payment Gateway Test...');
    const payTest = await integrationsService.testConnection(tenantA.id, adminUserA.id, paymentIntegration.id, '127.0.0.1');
    assert(payTest.data && payTest.data.testResult.status === 'connected', 'Payment gateway connection validated');

    // --- SECTION 6: Update & Toggle Integration ---
    console.log('\n--- SECTION 6: Update & Toggle Persistence ---');
    const updatedWa = await integrationsService.update(tenantA.id, adminUserA.id, waIntegration.id, {
      name: 'Updated Central WhatsApp Channel',
      config: { phoneNumberId: '999999999999' }
    }, '127.0.0.1');
    assert(updatedWa.data.name === 'Updated Central WhatsApp Channel', 'Updated integration name persisted');
    assert(updatedWa.data.config.phoneNumberId === '999999999999', 'Updated config parameters persisted');

    // Toggle disable
    const toggledOff = await integrationsService.toggle(tenantA.id, adminUserA.id, waIntegration.id, false, '127.0.0.1');
    assert(toggledOff.data.isEnabled === false, 'Integration toggled off');

    // Toggle enable
    const toggledOn = await integrationsService.toggle(tenantA.id, adminUserA.id, waIntegration.id, true, '127.0.0.1');
    assert(toggledOn.data.isEnabled === true, 'Integration toggled back on');

    // --- SECTION 7: Multi-Tenant Isolation ---
    console.log('\n--- SECTION 7: Strict Multi-Tenant Isolation ---');
    
    // Tenant B attempts to read Tenant A's integration
    const tenantBAccess = await integrationsService.getById(tenantB.id, waIntegration.id);
    assert(tenantBAccess.error && tenantBAccess.status === 404, 'Tenant B cannot read Tenant A integration (404 Not Found)');

    // Tenant B attempts to update Tenant A's integration
    const tenantBUpdate = await integrationsService.update(tenantB.id, adminUserB.id, waIntegration.id, { name: 'Hacked Name' }, '127.0.0.1');
    assert(tenantBUpdate.error && tenantBUpdate.status === 404, 'Tenant B cannot update Tenant A integration (404 Not Found)');

    // Tenant B attempts to delete Tenant A's integration
    const tenantBDelete = await integrationsService.delete(tenantB.id, adminUserB.id, waIntegration.id, '127.0.0.1');
    assert(tenantBDelete.error && tenantBDelete.status === 404, 'Tenant B cannot delete Tenant A integration (404 Not Found)');

    // Tenant B list is isolated
    const listB = await integrationsService.list(tenantB.id);
    assert(!listB.some(i => i.id === waIntegration.id), 'Tenant B list does not contain Tenant A integrations');

    // --- SECTION 8: Cleanup & Delete ---
    console.log('\n--- SECTION 8: Integration Deletion ---');
    const deleteRes = await integrationsService.delete(tenantA.id, adminUserA.id, waIntegration.id, '127.0.0.1');
    assert(deleteRes.success === true, 'Integration deleted successfully');

    const verifyDeleted = await integrationsService.getById(tenantA.id, waIntegration.id);
    assert(verifyDeleted.error && verifyDeleted.status === 404, 'Deleted integration no longer exists in repository');

    // Clean up remaining test integrations
    await integrationsService.delete(tenantA.id, adminUserA.id, emailIntegration.id, '127.0.0.1');
    await integrationsService.delete(tenantA.id, adminUserA.id, paymentIntegration.id, '127.0.0.1');
    await integrationsService.delete(tenantA.id, adminUserA.id, aiIntegration.id, '127.0.0.1');
    await integrationsService.delete(tenantA.id, adminUserA.id, webhookIntegration.id, '127.0.0.1');
    console.log('  Cleaned up all temporary test integrations.');

    console.log('\n======================================================================');
    console.log(`=== SUITE EXECUTION COMPLETE: ${passed} PASSED, ${failed} FAILED ===`);
    console.log('======================================================================\n');

  } catch (err) {
    console.error('Fatal test error:', err);
    failed++;
  } finally {
    await pool.end();
    if (failed > 0) process.exit(1);
  }
}

runSuite();
