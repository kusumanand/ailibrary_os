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
  async getDashboardMetrics(tenantId, branchId = null) {
    return membersRepository.getDashboardMetrics(tenantId, branchId);
  }

  async getMyProfile(tenantId, userId) {
    return membersRepository.getMyProfile(tenantId, userId);
  }

  async updateMyProfile({ tenantId, userId, data, ipAddress }) {
    const updated = await membersRepository.updateMyProfile(tenantId, userId, data);
    if (!updated) return null;

    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_PROFILE_UPDATE',
      resourceType: 'users',
      resourceId: userId,
      details: { phone: data.phone },
      ipAddress
    });

    return updated;
  }

  async exportMembersCsv(tenantId, branchId = null) {
    const rows = await membersRepository.getExportRows(tenantId, branchId);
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
    const rawName = data.name || data.fullName;
    const name = rawName ? rawName.trim() : null;
    const email = data.email ? data.email.trim().toLowerCase() : null;
    const phone = data.phone || data.phoneNumber || null;

    const updated = await membersRepository.updateMemberProfile(tenantId, memberId, {
      ...data,
      name,
      email,
      phone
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
    // Delegate card replacement to repository for SRP compliance.
    const result = await membersRepository.replaceCard({ tenantId, userId, memberId, reason, ipAddress });
    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_CARD_REPLACE',
      resourceType: 'users',
      resourceId: memberId,
      details: { reason },
      ipAddress
    });
    return result;
  }

  async addNote({ tenantId, userId, memberId, note }) {
    // Repository handles note insertion.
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
    // Delegate to repository for DB operations, preserving SRP.
    const result = await membersRepository.topupWallet({ tenantId, userId, memberId, amount, ipAddress });
    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_WALLET_TOPUP',
      resourceType: 'users',
      resourceId: memberId,
      details: { amount },
      ipAddress
    });
    return result;
  }

  async bulkImportMembers({ tenantId, members }) {
    // Delegate bulk import to repository for SRP compliance.
    return membersRepository.bulkImportMembers({ tenantId, members });
  }

  async sendMemberCommunication({ tenantId, userId, memberId, channel = 'email', subject, message, type = 'info', priority = 'normal', ipAddress }) {
    const member = await membersRepository.getMemberContact(tenantId, memberId);
    if (!member) {
      return { error: 'MEMBER_NOT_FOUND', message: 'Member record not found' };
    }

    const { EmailProvider, SMSProvider, WhatsAppProvider, InAppProvider } = require('../../services/communicationProviders');
    const emailProvider = new EmailProvider();
    const smsProvider = new SMSProvider();
    const whatsappProvider = new WhatsAppProvider();
    const inAppProvider = new InAppProvider();

    const results = {};

    // 1. Email Dispatch
    if (channel === 'email' || channel === 'all') {
      if (member.email) {
        results.email = await emailProvider.send({
          recipient: member.email,
          subject: subject || 'Notice from Library Administration',
          body: message,
          metadata: { memberId, tenantId }
        });
      } else {
        results.email = { success: false, error: 'Member does not have an email address on file' };
      }
    }

    // 2. SMS Dispatch
    if (channel === 'sms' || channel === 'all') {
      if (member.phone) {
        results.sms = await smsProvider.send({
          recipient: member.phone,
          body: message,
          metadata: { memberId, tenantId }
        });
      } else {
        results.sms = { success: false, error: 'Member does not have a phone number on file' };
      }
    }

    // 3. WhatsApp Dispatch
    if (channel === 'whatsapp') {
      if (member.phone) {
        results.whatsapp = await whatsappProvider.send({
          recipient: member.phone,
          body: message,
          metadata: { memberId, tenantId }
        });
      } else {
        results.whatsapp = { success: false, error: 'Member does not have a valid mobile number for WhatsApp' };
      }
    }

    // 4. In-App Notification Delivery
    results.inApp = await inAppProvider.send({
      tenantId,
      userId: memberId,
      title: subject || 'Library Notice',
      message,
      category: 'member_communication',
      priority
    });

    // Log to DB
    await membersRepository.logMemberCommunication(tenantId, {
      memberId,
      senderId: userId,
      channel,
      subject,
      message,
      status: 'delivered',
      providerMessageId: results.email?.providerMessageId || results.sms?.providerMessageId || results.inApp?.providerMessageId
    });

    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_COMMUNICATION_DISPATCH',
      resourceType: 'users',
      resourceId: memberId,
      details: { channel, subject, memberName: member.name },
      ipAddress
    });

    return {
      success: true,
      member: { id: member.id, name: member.name, email: member.email, phone: member.phone },
      channel,
      dispatchedAt: new Date(),
      deliveryStatus: results
    };
  }

  async sendBroadcastCommunication({ tenantId, userId, targetGroup = 'all', planId = null, branchId = null, channel = 'email', subject, message, ipAddress }) {
    const recipients = await membersRepository.getFilteredMembersForBroadcast(tenantId, { targetGroup, planId, branchId });
    if (recipients.length === 0) {
      return { totalRecipients: 0, sentCount: 0, message: 'No members match the selected criteria' };
    }

    const { EmailProvider, SMSProvider, InAppProvider } = require('../../services/communicationProviders');
    const emailProvider = new EmailProvider();
    const smsProvider = new SMSProvider();
    const inAppProvider = new InAppProvider();

    let sentCount = 0;
    for (const m of recipients) {
      if ((channel === 'email' || channel === 'all') && m.email) {
        await emailProvider.send({
          recipient: m.email,
          subject: subject || 'Library Announcement',
          body: message
        });
      }

      if ((channel === 'sms' || channel === 'all') && m.phone) {
        await smsProvider.send({
          recipient: m.phone,
          body: message
        });
      }

      await inAppProvider.send({
        tenantId,
        userId: m.id,
        title: subject || 'Library Announcement',
        message,
        category: 'member_communication'
      });

      await membersRepository.logMemberCommunication(tenantId, {
        memberId: m.id,
        senderId: userId,
        channel,
        subject,
        message,
        status: 'delivered'
      });

      sentCount++;
    }

    await logAction({
      tenantId,
      userId,
      action: 'MEMBER_BROADCAST_COMMUNICATION',
      resourceType: 'notifications',
      resourceId: null,
      details: { targetGroup, channel, count: sentCount, subject },
      ipAddress
    });

    return {
      success: true,
      totalRecipients: recipients.length,
      sentCount,
      channel,
      dispatchedAt: new Date()
    };
  }

  async getMemberCommunications(tenantId, memberId = null) {
    return membersRepository.getMemberCommunicationHistory(tenantId, memberId);
  }
}

module.exports = new MembersService();

