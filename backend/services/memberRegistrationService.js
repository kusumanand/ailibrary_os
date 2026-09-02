const pool = require('../db/pool');
const { logAction } = require('../utils/audit');

/**
 * Member Registration Service
 * Single Responsibility: Pending member account creation, validation,
 * duplicate checks, and initial member credential assignment.
 */
async function registerPendingMember({
  tenantId,
  branchId,
  fullName,
  email,
  phoneNumber,
  passwordHash,
  address,
  city,
  state,
  pincode,
  academicAffiliation
}) {
  const cleanEmail = email.toLowerCase().trim();
  const cleanPhone = phoneNumber ? phoneNumber.trim() : null;

  // 1. Check if email already exists in tenant
  const existingEmail = await pool.query(
    `SELECT id, account_status, is_active, email FROM users WHERE email = $1 AND tenant_id = $2`,
    [cleanEmail, tenantId]
  );

  if (existingEmail.rows.length > 0) {
    const user = existingEmail.rows[0];
    if ((user.account_status === 'ACTIVE' || !user.account_status) && (user.is_active !== false)) {
      await logAction({
        tenantId,
        userId: user.id,
        action: 'REGISTRATION_DUPLICATE_ATTEMPT',
        resourceType: 'users',
        resourceId: user.id,
        details: { email: cleanEmail, reason: 'Email already registered and active' }
      });
      throw { status: 409, code: 'EMAIL_ALREADY_EXISTS', message: 'An active account with this email already exists.' };
    }
    // If user was pending payment, return existing user ID to resume payment
    return { userId: user.id, isExistingPending: true };
  }

  // 2. Check if phone number already exists for active user in tenant
  if (cleanPhone) {
    const existingPhone = await pool.query(
      `SELECT id, account_status, is_active FROM users WHERE phone_number = $1 AND tenant_id = $2 AND is_active = true`,
      [cleanPhone, tenantId]
    );
    if (existingPhone.rows.length > 0) {
      await logAction({
        tenantId,
        userId: existingPhone.rows[0].id,
        action: 'REGISTRATION_DUPLICATE_ATTEMPT',
        resourceType: 'users',
        resourceId: existingPhone.rows[0].id,
        details: { phone: cleanPhone, reason: 'Mobile phone already in use by an active member' }
      });
      throw { status: 409, code: 'PHONE_ALREADY_EXISTS', message: 'An active member account with this mobile number already exists.' };
    }
  }

  // Default branch fallback if not provided
  let targetBranchId = branchId;
  if (!targetBranchId) {
    const branchRes = await pool.query(
      `SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1`,
      [tenantId]
    );
    targetBranchId = branchRes.rows[0]?.id || null;
  }

  const cardNumber = `MEM-${Math.floor(100000 + Math.random() * 900000)}`;
  const cardBarcode = `BC-${Math.floor(10000000 + Math.random() * 90000000)}`;

  const userRes = await pool.query(
    `INSERT INTO users (
      tenant_id, branch_id, email, password_hash, full_name, role, phone_number,
      address, city, state, pincode, academic_affiliation,
      card_number, card_barcode, card_status, is_active, account_status, wallet_balance
    ) VALUES (
      $1, $2, $3, $4, $5, 'member', $6,
      $7, $8, $9, $10, $11,
      $12, $13, 'inactive', false, 'PENDING_PAYMENT', 0
    ) RETURNING id, tenant_id, email, full_name, role, account_status`,
    [
      tenantId,
      targetBranchId,
      cleanEmail,
      passwordHash,
      fullName.trim(),
      cleanPhone,
      address || null,
      city || null,
      state || null,
      pincode || null,
      academicAffiliation || null,
      cardNumber,
      cardBarcode
    ]
  );

  const newUser = userRes.rows[0];

  await logAction({
    tenantId,
    userId: newUser.id,
    action: 'REGISTRATION_CREATED',
    resourceType: 'users',
    resourceId: newUser.id,
    details: { email: cleanEmail, fullName: fullName.trim() }
  });

  return {
    userId: newUser.id,
    isExistingPending: false,
    user: newUser
  };
}

module.exports = {
  registerPendingMember
};
