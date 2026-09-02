const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const pool = require('../../db/pool');
const membersRepository = require('./members.repository');
const { logAction } = require('../../utils/audit');

/**
 * Members Service
 * Single Responsibility: Business logic, card/barcode generation, password hashing, wallet transactions, and audit logging.
 */
class MembersService {
  async getDashboardMetrics(tenantId) {
    return membersRepository.getDashboardMetrics(tenantId);
  }

  async getMyProfile(tenantId, userId) {
    return membersRepository.getMyProfile(tenantId, userId);
  }

  async exportMembersCsv(tenantId) {
    const rows = await membersRepository.getExportRows(tenantId);
    let csvContent = 'ID,Full Name,Email,Phone,Card Number,Barcode,Plan,Branch,Status,Card Status,Expiry Date,Joined Date\n';
    rows.forEach(r => {
      csvContent += `"${r.id}","${r.full_name}","${r.email}","${r.phone_number || ''}","${r.card_number}","${r.card_barcode}","${r.plan_name}","${r.branch_name || 'Main'}","${r.is_active ? 'Active' : 'Inactive'}","${r.card_status || 'active'}","${r.membership_expiry ? r.membership_expiry.toISOString().split('T')[0] : ''}","${r.created_at.toISOString().split('T')[0]}"\n`;
    });
    return csvContent;
  }

  async listMembers(tenantId, filters) {
    return membersRepository.findMembers(tenantId, filters);
  }

  async getMemberDetail(tenantId, memberId) {
    return membersRepository.findMemberDetail(tenantId, memberId);
  }

  async registerMember({ tenantId, userId, data, ipAddress }) {
    const defaultPassword = data.password || 'Member@12345';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);
    const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();

    const cardNumber = `LC-${randomSuffix}`;
    const cardBarcode = `MEM-${randomSuffix}`;
    const qrCodeId = `QR-${randomSuffix}`;

    const defaultExpiry = data.expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const created = await membersRepository.insertMember(tenantId, {
      ...data,
      email: data.email.trim().toLowerCase(),
      name: data.name.trim(),
      passwordHash,
      cardNumber,
      cardBarcode,
      qrCodeId,
      expiryDate: defaultExpiry
    });

    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_REGISTER',
      resourceType: 'users',
      resourceId: created.id,
      details: { email: data.email, cardNumber, cardBarcode },
      ipAddress
    });

    return created;
  }

  async updateMember({ tenantId, userId, memberId, data, ipAddress }) {
    const updated = await membersRepository.updateMemberProfile(tenantId, memberId, {
      ...data,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase()
    });

    if (!updated) return null;

    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_UPDATE',
      resourceType: 'users',
      resourceId: memberId,
      details: { email: data.email },
      ipAddress
    });

    return updated;
  }

  async renewMembership({ tenantId, userId, memberId, months, newExpiryDate, ipAddress }) {
    let expiry = newExpiryDate;
    if (!expiry) {
      const addMonths = parseInt(months, 10) || 12;
      const date = new Date();
      date.setMonth(date.getMonth() + addMonths);
      expiry = date.toISOString().split('T')[0];
    }

    const member = await membersRepository.renewMembership(tenantId, memberId, expiry);
    if (!member) return null;

    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_RENEW_MEMBERSHIP',
      resourceType: 'users',
      resourceId: memberId,
      details: { newExpiryDate: expiry },
      ipAddress
    });

    return member;
  }

  async suspendMember({ tenantId, userId, memberId, action, reason, ipAddress }) {
    const isActivate = action === 'activate';
    const cardStatus = isActivate ? 'active' : (action === 'block' ? 'blocked' : 'suspended');
    const isActive = isActivate;

    const result = await membersRepository.changeMemberStatus(tenantId, memberId, {
      isActive,
      cardStatus,
      reason: isActivate ? null : (reason || 'Admin Action'),
      suspendedBy: isActivate ? null : userId
    });

    if (!result) return null;

    await logAction({
      tenantId,
      userId,
      action: isActivate ? 'MEMBER_ACTIVATE' : 'MEMBER_SUSPEND',
      resourceType: 'users',
      resourceId: memberId,
      details: { action, reason },
      ipAddress
    });

    return result;
  }

  async replaceCard({ tenantId, userId, memberId, reason, ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const oldUser = await client.query(
        `SELECT card_number, card_barcode FROM users WHERE id = $1 AND tenant_id = $2 AND role = 'member'`,
        [memberId, tenantId]
      );

      if (oldUser.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const oldCard = oldUser.rows[0];

      if (oldCard.card_number) {
        await client.query(
          `INSERT INTO member_card_history (tenant_id, member_id, card_number, card_barcode, reason)
           VALUES ($1, $2, $3, $4, $5)`,
          [tenantId, memberId, oldCard.card_number, oldCard.card_barcode || oldCard.card_number, reason || 'Replacement']
        );
      }

      const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      const newCardNumber = `LC-${randomSuffix}`;
      const newCardBarcode = `MEM-${randomSuffix}`;

      const updateRes = await client.query(
        `UPDATE users
         SET card_number = $1, card_barcode = $2, card_status = 'active', card_issued_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND tenant_id = $4
         RETURNING id, full_name AS "name", card_number AS "cardNumber", card_barcode AS "cardBarcode", card_status AS "cardStatus"`,
        [newCardNumber, newCardBarcode, memberId, tenantId]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'MEMBER_CARD_REPLACE',
        resourceType: 'users',
        resourceId: memberId,
        details: { oldCardNumber: oldCard.card_number, newCardNumber },
        ipAddress
      });

      return updateRes.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async addNote({ tenantId, userId, memberId, note }) {
    return membersRepository.addNote(tenantId, memberId, userId, note);
  }

  async deactivateMember({ tenantId, memberId }) {
    const hasActiveLoans = await membersRepository.checkActiveLoans(tenantId, memberId);
    if (hasActiveLoans) return { error: 'ACTIVE_LOANS_EXIST' };

    const deactivated = await membersRepository.deactivateMember(tenantId, memberId);
    if (!deactivated) return { error: 'NOT_FOUND' };

    return { data: { id: memberId, deactivated: true } };
  }

  async topupWallet({ tenantId, userId, memberId, amount, ipAddress }) {
    const depositAmount = parseFloat(amount);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const memberCheck = await client.query(
        `SELECT id, full_name, wallet_balance FROM users WHERE id = $1 AND tenant_id = $2 AND role = 'member' FOR UPDATE`,
        [memberId, tenantId]
      );
      if (memberCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'NOT_FOUND' };
      }

      const updateRes = await client.query(
        `UPDATE users
         SET wallet_balance = COALESCE(wallet_balance, 0) + $1
         WHERE id = $2 AND tenant_id = $3
         RETURNING id, full_name AS "name", wallet_balance AS "walletBalance", wallet_balance`,
        [depositAmount, memberId, tenantId]
      );

      await client.query(`
        CREATE TABLE IF NOT EXISTS wallet_transactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL,
          user_id UUID NOT NULL,
          amount NUMERIC(10,2) NOT NULL,
          type VARCHAR(50) DEFAULT 'deposit',
          description TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await client.query(
        `INSERT INTO wallet_transactions (tenant_id, user_id, amount, type, description)
         VALUES ($1, $2, $3, 'deposit', $4)`,
        [tenantId, memberId, depositAmount, `Wallet top-up of ₹${depositAmount.toFixed(2)}`]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'MEMBER_WALLET_TOPUP',
        resourceType: 'users',
        resourceId: memberId,
        details: { amount: depositAmount },
        ipAddress
      });

      return {
        data: {
          success: true,
          message: `Successfully added ₹${depositAmount.toFixed(2)} to member wallet.`,
          wallet_balance: updateRes.rows[0].wallet_balance,
          walletBalance: updateRes.rows[0].walletBalance,
          member: updateRes.rows[0]
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async bulkImportMembers({ tenantId, members }) {
    const client = await pool.connect();
    let importedCount = 0;
    let failedCount = 0;
    const errors = [];

    try {
      await client.query('BEGIN');

      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        if (!m.name || !m.email) {
          failedCount++;
          errors.push({ row: i + 1, email: m.email || 'N/A', reason: 'Name and Email are required fields' });
          continue;
        }

        try {
          const passwordHash = await bcrypt.hash('Member@12345', 10);
          const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();

          await client.query(
            `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, phone_number, role, card_number, card_barcode)
             VALUES ($1, $2, $3, $4, $5, $6, 'member', $7, $8)`,
            [tenantId, m.branchId || null, m.email.trim().toLowerCase(), passwordHash, m.name.trim(), m.phone || null, `LC-${randomSuffix}`, `MEM-${randomSuffix}`]
          );

          importedCount++;
        } catch (rowErr) {
          failedCount++;
          errors.push({ row: i + 1, email: m.email, reason: rowErr.code === '23505' ? 'Email already registered' : rowErr.message });
        }
      }

      await client.query('COMMIT');

      return {
        summary: { total: members.length, importedCount, failedCount },
        errors
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new MembersService();
