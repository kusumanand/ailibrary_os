/**
 * LIBRARICORE HTML Email Template Engine
 * Single Responsibility: Generates responsive, high-deliverability HTML emails
 * for all transactional events across the library operating system.
 */

const BASE_STYLES = `
  body, html { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #0f172a; -webkit-text-size-adjust: 100%; }
  .email-container { max-width: 600px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); }
  .email-header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #06b6d4 100%); padding: 32px 28px; text-align: center; color: #ffffff; }
  .email-header h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
  .email-header p { margin: 6px 0 0 0; font-size: 13px; opacity: 0.9; }
  .email-body { padding: 36px 32px; font-size: 14px; line-height: 1.65; color: #334155; }
  .email-badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 16px; }
  .badge-purple { background-color: #f3e8ff; color: #7e22ce; }
  .badge-emerald { background-color: #d1fae5; color: #065f46; }
  .badge-amber { background-color: #fef3c7; color: #92400e; }
  .badge-rose { background-color: #ffe4e6; color: #9f1239; }
  .badge-indigo { background-color: #e0e7ff; color: #3730a3; }
  .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
  .details-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0; }
  .details-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px; }
  .details-row:last-child { border-bottom: none; }
  .details-label { color: #64748b; font-weight: 600; }
  .details-value { color: #0f172a; font-weight: 700; text-align: right; }
  .btn-container { text-align: center; margin: 28px 0 20px 0; }
  .btn-primary { display: inline-block; padding: 13px 32px; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff !important; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.35); text-align: center; }
  .alt-url { font-size: 12px; color: #64748b; word-break: break-all; margin-top: 16px; }
  .alt-url a { color: #6366f1; text-decoration: underline; }
  .security-notice { background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 12px 16px; border-radius: 4px; font-size: 12px; color: #166534; margin: 20px 0; }
  .security-warning { background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; font-size: 12px; color: #991b1b; margin: 20px 0; }
  .email-footer { background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; text-align: center; font-size: 12px; color: #94a3b8; }
  .email-footer p { margin: 4px 0; }
`;

function wrapTemplate({ headerTitle, headerSubtitle = 'Automated Communication Gateway', contentHtml, libraryName = 'LIBRARICORE' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headerTitle}</title>
  <style>${BASE_STYLES}</style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1>${libraryName}</h1>
      <p>${headerSubtitle}</p>
    </div>
    <div class="email-body">
      ${contentHtml}
    </div>
    <div class="email-footer">
      <p>This is an automated notification sent by <strong>${libraryName}</strong>.</p>
      <p>Please do not reply directly to this email. For assistance, contact your library administration.</p>
      <p style="margin-top: 10px; font-size: 11px;">&copy; ${new Date().getFullYear()} ${libraryName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

function getFrontendBaseUrl() {
  const envUrl = process.env.FRONTEND_URL;
  if (!envUrl || typeof envUrl !== 'string') return 'http://localhost:3000';
  const primaryUrl = envUrl.split(',')[0].trim();
  const cleaned = primaryUrl.replace(/\/+$/, '');
  return cleaned || 'http://localhost:3000';
}

/**
 * 1. Forgot Password Template
 */
function renderForgotPasswordEmail({ userName = 'Member', resetLink, libraryName = 'LIBRARICORE', ipAddress = 'Current Request', expiryHours = 1 }) {
  const effectiveResetLink = resetLink || `${getFrontendBaseUrl()}/reset-password`;
  const content = `
    <div class="email-badge badge-purple">Security Verification</div>
    <div class="greeting">Hello ${userName},</div>
    <p>We received a request to reset the password for your <strong>${libraryName}</strong> account.</p>
    <p>Click the button below to choose a new password. For security reasons, this reset link will expire in <strong>${expiryHours} hour${expiryHours > 1 ? 's' : ''}</strong>.</p>
    
    <div class="btn-container">
      <a href="${effectiveResetLink}" class="btn-primary" target="_blank">Reset My Password &rarr;</a>
    </div>

    <div class="security-notice">
      <strong>Didn't request this change?</strong> You can safely ignore this email. Your password will remain unchanged and your account stays protected.
    </div>

    <p class="alt-url">
      If the button above does not work, copy and paste this link into your web browser:<br>
      <a href="${effectiveResetLink}" target="_blank">${effectiveResetLink}</a>
    </p>
  `;

  return wrapTemplate({
    headerTitle: 'Password Reset Request',
    headerSubtitle: 'Account Security & Credential Management',
    contentHtml: content,
    libraryName
  });
}

/**
 * 2. Membership Successfully Created & Activated Template
 */
function renderMembershipActivatedEmail({
  userName = 'Valued Member',
  libraryName = 'LIBRARICORE',
  planName = 'Standard Membership',
  cardNumber = 'MEM-1001',
  expiryDate = '1 Year from Activation',
  borrowingLimit = '5 Books simultaneously',
  loginUrl = 'http://localhost:3000/login',
  digitalPassUrl = 'http://localhost:3000/dashboard'
}) {
  const content = `
    <div class="email-badge badge-emerald">Membership Activated 🎉</div>
    <div class="greeting">Welcome to ${libraryName}, ${userName}!</div>
    <p>Your library membership has been successfully verified and activated. You now have full borrowing privileges, digital repository access, and smart catalog reservations.</p>

    <div class="details-box">
      <div style="font-weight: 800; font-size: 14px; margin-bottom: 12px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
        🪪 Member Identification Card
      </div>
      <div class="details-row">
        <span class="details-label">Member Name</span>
        <span class="details-value">${userName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Membership Tier</span>
        <span class="details-value">${planName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Library Card #</span>
        <span class="details-value" style="font-family: monospace; color: #4f46e5;">${cardNumber}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Active Until</span>
        <span class="details-value">${expiryDate}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Borrowing Allowance</span>
        <span class="details-value">${borrowingLimit}</span>
      </div>
    </div>

    <div class="btn-container">
      <a href="${loginUrl}" class="btn-primary" target="_blank">Access Member Workspace &rarr;</a>
    </div>

    <div class="security-notice">
      💡 <strong>Pro-Tip:</strong> You can show your Digital Pass & QR Barcode on your phone at any circulation desk or kiosk for contactless checkout.
    </div>
  `;

  return wrapTemplate({
    headerTitle: 'Welcome to your Library Membership!',
    headerSubtitle: 'Official Member Confirmation & Digital Pass',
    contentHtml: content,
    libraryName
  });
}

/**
 * 3. Member Registration Started / Pending Plan Selection
 */
function renderMemberRegisteredEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  planSelectionUrl = 'http://localhost:3000/register?step=2'
}) {
  const content = `
    <div class="email-badge badge-indigo">Registration in Progress</div>
    <div class="greeting">Hello ${userName},</div>
    <p>Thank you for initiating your membership registration with <strong>${libraryName}</strong>.</p>
    <p>To activate your borrowing privileges, access research papers, and obtain your Digital Library Pass, please complete your plan selection.</p>

    <div class="btn-container">
      <a href="${planSelectionUrl}" class="btn-primary" target="_blank">Choose Membership Plan &rarr;</a>
    </div>

    <p style="font-size: 13px; color: #64748b;">If you need assistance during registration, our librarians are ready to assist you at the desk.</p>
  `;

  return wrapTemplate({
    headerTitle: 'Complete Your Library Registration',
    headerSubtitle: 'Next Steps to Activate Your Member Account',
    contentHtml: content,
    libraryName
  });
}

/**
 * 4. Payment Receipt / Confirmation Template
 */
function renderPaymentSuccessEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  planName = 'Annual Library Plan',
  amount = '0.00',
  currency = 'INR',
  receiptNumber = 'REC-0001',
  transactionId = 'TXN-999',
  expiryDate = 'N/A'
}) {
  const content = `
    <div class="email-badge badge-emerald">Payment Received ✅</div>
    <div class="greeting">Dear ${userName},</div>
    <p>Thank you for your payment. Your membership subscription for <strong>${planName}</strong> has been successfully processed.</p>

    <div class="details-box">
      <div style="font-weight: 800; font-size: 14px; margin-bottom: 12px; color: #0f172a;">
        🧾 Transaction Receipt
      </div>
      <div class="details-row">
        <span class="details-label">Receipt Number</span>
        <span class="details-value" style="font-family: monospace;">${receiptNumber}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Transaction Reference</span>
        <span class="details-value" style="font-family: monospace;">${transactionId}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Plan Subscribed</span>
        <span class="details-value">${planName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Amount Paid</span>
        <span class="details-value" style="color: #059669; font-size: 15px;">${currency} ${amount}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Subscription Valid Until</span>
        <span class="details-value">${expiryDate}</span>
      </div>
    </div>

    <p style="font-size: 13px; color: #64748b;">You can download your official tax invoice anytime from your account billing history.</p>
  `;

  return wrapTemplate({
    headerTitle: 'Payment Confirmation & Receipt',
    headerSubtitle: 'Billing & Subscription Confirmation',
    contentHtml: content,
    libraryName
  });
}

/**
 * 5. Book Issued / Loan Receipt
 */
function renderBookIssuedEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  bookTitle = 'Untitled Book',
  author = 'Library Catalog',
  barcode = 'BC-000000',
  dueDate = 'In 14 days',
  branchName = 'Main Library'
}) {
  const content = `
    <div class="email-badge badge-indigo">Book Loan Confirmation 📖</div>
    <div class="greeting">Hello ${userName},</div>
    <p>You have checked out a book from <strong>${libraryName}</strong>. Please find your loan details below:</p>

    <div class="details-box">
      <div class="details-row">
        <span class="details-label">Book Title</span>
        <span class="details-value">${bookTitle}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Author</span>
        <span class="details-value">${author}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Item Barcode</span>
        <span class="details-value" style="font-family: monospace;">${barcode}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Pickup Branch</span>
        <span class="details-value">${branchName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Return Due Date</span>
        <span class="details-value" style="color: #4f46e5; font-size: 15px;">${dueDate}</span>
      </div>
    </div>

    <div class="security-notice">
      💡 You can renew your loans online up to 3 days prior to the due date from your Member Dashboard.
    </div>
  `;

  return wrapTemplate({
    headerTitle: 'Book Issue Confirmation',
    headerSubtitle: 'Circulation & Loan Receipt',
    contentHtml: content,
    libraryName
  });
}

/**
 * 6. Book Due Soon Reminder
 */
function renderBookDueSoonEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  bookTitle = 'Untitled Book',
  dueDate = 'Soon',
  renewUrl = 'http://localhost:3000/dashboard'
}) {
  const content = `
    <div class="email-badge badge-amber">Due Date Reminder ⏳</div>
    <div class="greeting">Hello ${userName},</div>
    <p>This is a friendly reminder that your borrowed book <strong>"${bookTitle}"</strong> is due for return on <strong>${dueDate}</strong>.</p>
    <p>To avoid overdue late fines, please return the book to the library drop box or renew it online if eligible.</p>

    <div class="btn-container">
      <a href="${renewUrl}" class="btn-primary" target="_blank">Renew Book Online &rarr;</a>
    </div>
  `;

  return wrapTemplate({
    headerTitle: 'Upcoming Book Return Due Date',
    headerSubtitle: 'Circulation Courtesy Reminder',
    contentHtml: content,
    libraryName
  });
}

/**
 * 7. Book Overdue Notice
 */
function renderBookOverdueEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  bookTitle = 'Untitled Book',
  dueDate = 'Past Due',
  fineRate = '1.00',
  currency = 'INR'
}) {
  const content = `
    <div class="email-badge badge-rose">Overdue Notice 🚨</div>
    <div class="greeting">Dear ${userName},</div>
    <p>Your borrowed title <strong>"${bookTitle}"</strong> was due on <strong>${dueDate}</strong> and is currently <strong>OVERDUE</strong>.</p>

    <div class="security-warning">
      ⚠️ Overdue fine accrues daily at <strong>${currency} ${fineRate} per day</strong> until returned. Please return the book to the circulation desk immediately to restore active borrowing status.
    </div>

    <div class="details-box">
      <div class="details-row">
        <span class="details-label">Overdue Item</span>
        <span class="details-value">${bookTitle}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Original Due Date</span>
        <span class="details-value" style="color: #dc2626;">${dueDate}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Daily Fine Rate</span>
        <span class="details-value">${currency} ${fineRate} / day</span>
      </div>
    </div>
  `;

  return wrapTemplate({
    headerTitle: 'Overdue Book Notice',
    headerSubtitle: 'Circulation Desk Notice',
    contentHtml: content,
    libraryName
  });
}

/**
 * 8. Book Returned Confirmation
 */
function renderBookReturnedEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  bookTitle = 'Untitled Book',
  returnDate = new Date().toLocaleDateString()
}) {
  const content = `
    <div class="email-badge badge-emerald">Return Confirmed ✅</div>
    <div class="greeting">Hello ${userName},</div>
    <p>Thank you! <strong>"${bookTitle}"</strong> has been successfully returned and checked into <strong>${libraryName}</strong> on <strong>${returnDate}</strong>.</p>
    <p>Your loan record has been cleared, and your borrowing allowance has been restored.</p>
  `;

  return wrapTemplate({
    headerTitle: 'Book Return Confirmation',
    headerSubtitle: 'Circulation Check-in Record',
    contentHtml: content,
    libraryName
  });
}

/**
 * 9. Reserved Book Ready for Pickup
 */
function renderReservationReadyEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  bookTitle = 'Untitled Book',
  holdDays = 3,
  pickupLocation = 'Circulation Hold Shelf'
}) {
  const content = `
    <div class="email-badge badge-purple">Reservation Ready 🎁</div>
    <div class="greeting">Great news, ${userName}!</div>
    <p>Your reserved book <strong>"${bookTitle}"</strong> is now available for pickup at <strong>${libraryName}</strong>.</p>

    <div class="details-box">
      <div class="details-row">
        <span class="details-label">Reserved Title</span>
        <span class="details-value">${bookTitle}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Pickup Location</span>
        <span class="details-value">${pickupLocation}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Hold Expiration</span>
        <span class="details-value" style="color: #e11d48; font-weight: 800;">Collect within ${holdDays} days</span>
      </div>
    </div>

    <p style="font-size: 13px; color: #64748b;">Please bring your Member Card or Digital Pass when collecting your item.</p>
  `;

  return wrapTemplate({
    headerTitle: 'Your Reserved Book is Ready for Pickup',
    headerSubtitle: 'Reservation & Hold Notification',
    contentHtml: content,
    libraryName
  });
}

/**
 * 10. Account Security Alert (Password Changed / New Login)
 */
function renderAccountSecurityAlertEmail({
  userName = 'Member',
  libraryName = 'LIBRARICORE',
  securityEventTitle = 'Account Password Changed',
  securityEventDescription = 'The password for your account was recently updated.',
  ipAddress = 'Unknown IP',
  timestamp = new Date().toLocaleString()
}) {
  const content = `
    <div class="email-badge badge-rose">Security Alert 🔒</div>
    <div class="greeting">Hello ${userName},</div>
    <p>A security event occurred on your <strong>${libraryName}</strong> account:</p>

    <div class="details-box">
      <div class="details-row">
        <span class="details-label">Event</span>
        <span class="details-value">${securityEventTitle}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Description</span>
        <span class="details-value">${securityEventDescription}</span>
      </div>
      <div class="details-row">
        <span class="details-label">IP Address</span>
        <span class="details-value" style="font-family: monospace;">${ipAddress}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Timestamp</span>
        <span class="details-value">${timestamp}</span>
      </div>
    </div>

    <div class="security-warning">
      <strong>If this wasn't you:</strong> Please reset your password immediately or contact your library administrator to secure your account.
    </div>
  `;

  return wrapTemplate({
    headerTitle: 'Security Alert',
    headerSubtitle: 'Account Activity Notice',
    contentHtml: content,
    libraryName
  });
}

/**
 * Central Template Dispatcher
 */
function renderEmailHtml(eventName, vars = {}) {
  const {
    user_name, userName,
    library_name, libraryName,
    reset_link, resetLink,
    plan_name, planName,
    card_number, cardNumber,
    amount, currency,
    receipt_number, receiptNumber,
    transaction_id, transactionId,
    expiry_date, expiryDate,
    book_title, bookTitle,
    author, barcode,
    due_date, dueDate,
    return_date, returnDate,
    hold_days, holdDays,
    fine_rate, fineRate,
    security_event_title, securityEventTitle,
    security_event_description, securityEventDescription,
    ip_address, ipAddress,
    timestamp
  } = vars;

  const normalized = {
    userName: userName || user_name || 'Member',
    libraryName: libraryName || library_name || 'LIBRARICORE',
    resetLink: resetLink || reset_link,
    planName: planName || plan_name,
    cardNumber: cardNumber || card_number,
    amount,
    currency: currency || 'INR',
    receiptNumber: receiptNumber || receipt_number,
    transactionId: transactionId || transaction_id,
    expiryDate: expiryDate || expiry_date,
    bookTitle: bookTitle || book_title,
    author,
    barcode,
    dueDate: dueDate || due_date,
    returnDate: returnDate || return_date,
    holdDays: holdDays || hold_days || 3,
    fineRate: fineRate || fine_rate || '1.00',
    securityEventTitle: securityEventTitle || security_event_title || 'Account Update',
    securityEventDescription: securityEventDescription || security_event_description || 'A security event was recorded on your account.',
    ipAddress: ipAddress || ip_address || 'Current Request',
    timestamp: timestamp || new Date().toLocaleString()
  };

  switch (eventName) {
    case 'PASSWORD_RESET_REQUESTED':
    case 'FORGOT_PASSWORD':
      return renderForgotPasswordEmail(normalized);

    case 'SUBSCRIPTION_ACTIVATED':
    case 'MEMBERSHIP_ACTIVATED':
    case 'MEMBER_WELCOME':
      return renderMembershipActivatedEmail(normalized);

    case 'USER_REGISTERED':
    case 'MEMBER_REGISTERED':
      return renderMemberRegisteredEmail(normalized);

    case 'PAYMENT_SUCCESS':
      return renderPaymentSuccessEmail(normalized);

    case 'BOOK_ISSUED':
      return renderBookIssuedEmail(normalized);

    case 'BOOK_RETURNED':
      return renderBookReturnedEmail(normalized);

    case 'BOOK_DUE_SOON':
      return renderBookDueSoonEmail(normalized);

    case 'BOOK_OVERDUE':
      return renderBookOverdueEmail(normalized);

    case 'RESERVATION_READY':
      return renderReservationReadyEmail(normalized);

    case 'ACCOUNT_SECURITY_ALERT':
      return renderAccountSecurityAlertEmail(normalized);

    default:
      return wrapTemplate({
        headerTitle: vars.subject || 'Library Notification',
        contentHtml: `<div class="greeting">Hello ${normalized.userName},</div><p style="white-space: pre-line;">${vars.body || 'You have a new notification from your library.'}</p>`,
        libraryName: normalized.libraryName
      });
  }
}

module.exports = {
  renderForgotPasswordEmail,
  renderMembershipActivatedEmail,
  renderMemberRegisteredEmail,
  renderPaymentSuccessEmail,
  renderBookIssuedEmail,
  renderBookReturnedEmail,
  renderBookDueSoonEmail,
  renderBookOverdueEmail,
  renderReservationReadyEmail,
  renderAccountSecurityAlertEmail,
  renderEmailHtml,
  wrapTemplate
};
