/**
 * Notification Templates & String Interpolation Engine
 * Single Responsibility: Defines message templates and pure variable substitution.
 */

const DEFAULT_TEMPLATES = {
  USER_REGISTERED: {
    in_app: {
      title: 'Welcome to {{library_name}}!',
      body: 'Your registration is in progress. Please choose a plan to activate your membership.'
    },
    email: {
      subject: '[LIBRARICORE] Welcome to {{library_name}} — Complete Your Registration',
      body: 'Hello {{user_name}},\n\nThank you for signing up at {{library_name}}. Please complete your membership plan selection to start borrowing books.'
    },
    whatsapp: {
      body: 'Hello {{user_name}}! Welcome to {{library_name}}. Please complete your membership selection to activate your account.'
    }
  },
  PAYMENT_SUCCESS: {
    in_app: {
      title: 'Payment Successful 🎉',
      body: 'Your payment of {{currency}} {{amount}} for {{plan_name}} was verified. Receipt #{{receipt_number}}.'
    },
    email: {
      subject: '[LIBRARICORE] Payment Confirmation — Receipt #{{receipt_number}}',
      body: 'Dear {{user_name}},\n\nWe have received your payment of {{currency}} {{amount}} for the {{plan_name}} plan.\n\nTransaction ID: {{transaction_id}}\nReceipt: {{receipt_number}}\nValid Until: {{expiry_date}}\n\nThank you for your membership!'
    },
    whatsapp: {
      body: 'Payment Confirmed! Your payment of {{currency}} {{amount}} for {{plan_name}} has been received. Receipt: {{receipt_number}}. Thank you!'
    }
  },
  PAYMENT_FAILED: {
    in_app: {
      title: 'Payment Failed ⚠️',
      body: 'Your payment attempt of {{currency}} {{amount}} could not be completed. Please retry your payment.'
    },
    email: {
      subject: '[LIBRARICORE] Payment Attempt Failed — {{library_name}}',
      body: 'Dear {{user_name}},\n\nYour payment for {{plan_name}} could not be processed. Please log into your account to retry or select an alternate payment method.'
    },
    whatsapp: {
      body: 'Payment Alert: Your recent payment attempt for {{plan_name}} could not be processed. Please retry via your library portal.'
    }
  },
  SUBSCRIPTION_ACTIVATED: {
    in_app: {
      title: 'Membership Activated 🚀',
      body: 'Your {{plan_name}} membership is now active! You can now borrow books and access digital resources.'
    },
    email: {
      subject: '[LIBRARICORE] Your {{plan_name}} Membership is Now Active!',
      body: 'Dear {{user_name}},\n\nYour library membership (Plan: {{plan_name}}) is now active. Card Number: {{card_number}}.\n\nEnjoy your reading journey at {{library_name}}!'
    },
    whatsapp: {
      body: 'Welcome! Your {{plan_name}} membership is active. Card #: {{card_number}}. Visit {{library_name}} or browse online!'
    }
  },
  BOOK_ISSUED: {
    in_app: {
      title: 'Book Issued 📖',
      body: 'You borrowed "{{book_title}}". Due date: {{due_date}}.'
    },
    email: {
      subject: '[LIBRARICORE] Book Loan Confirmation: {{book_title}}',
      body: 'Dear {{user_name}},\n\nYou have borrowed "{{book_title}}" (Copy Barcode: {{barcode}}).\nPlease return or renew this book on or before {{due_date}} to avoid late fines.'
    },
    whatsapp: {
      body: 'Book Issued: "{{book_title}}". Due Date: {{due_date}}. Happy reading!'
    }
  },
  BOOK_RETURNED: {
    in_app: {
      title: 'Book Returned ✅',
      body: 'Successfully returned "{{book_title}}". Thank you!'
    },
    email: {
      subject: '[LIBRARICORE] Book Return Confirmation: {{book_title}}',
      body: 'Dear {{user_name}},\n\nThis is a confirmation that "{{book_title}}" has been received and checked in at {{library_name}}.'
    },
    whatsapp: {
      body: 'Book Returned: "{{book_title}}" has been successfully returned. Thank you!'
    }
  },
  BOOK_DUE_SOON: {
    in_app: {
      title: 'Due Date Reminder ⏳',
      body: '"{{book_title}}" is due for return on {{due_date}}.'
    },
    email: {
      subject: '[LIBRARICORE] Upcoming Due Date: {{book_title}}',
      body: 'Dear {{user_name}},\n\nThis is a reminder that "{{book_title}}" is due for return on {{due_date}}.\nPlease visit the library or renew online to prevent overdue fines.'
    },
    whatsapp: {
      body: 'Reminder: "{{book_title}}" is due on {{due_date}}. Please return or renew on time!'
    }
  },
  BOOK_OVERDUE: {
    in_app: {
      title: 'Book Overdue Alert 🚨',
      body: '"{{book_title}}" was due on {{due_date}}. Fine rate: {{currency}} {{fine_rate}}/day.'
    },
    email: {
      subject: '[LIBRARICORE] Overdue Notice: {{book_title}}',
      body: 'Dear {{user_name}},\n\nYour borrowed book "{{book_title}}" was due on {{due_date}} and is now OVERDUE.\nPlease return it to the circulation desk immediately.'
    },
    whatsapp: {
      body: 'OVERDUE NOTICE: "{{book_title}}" was due on {{due_date}}. Please return it to avoid additional late fines.'
    }
  },
  RESERVATION_CREATED: {
    in_app: {
      title: 'Reservation Placed 🔖',
      body: 'You reserved "{{book_title}}". You will be notified once a copy becomes available.'
    },
    email: {
      subject: '[LIBRARICORE] Book Reservation Confirmation: {{book_title}}',
      body: 'Dear {{user_name}},\n\nYour reservation for "{{book_title}}" has been placed. We will notify you immediately once a copy is ready for pickup.'
    },
    whatsapp: {
      body: 'Reservation Placed: You have reserved "{{book_title}}". We will alert you when it is ready!'
    }
  },
  RESERVATION_READY: {
    in_app: {
      title: 'Reserved Book Ready for Pickup! 🎁',
      body: '"{{book_title}}" is now available at the circulation desk for pickup.'
    },
    email: {
      subject: '[LIBRARICORE] Your Reserved Book is Ready: {{book_title}}',
      body: 'Dear {{user_name}},\n\nGreat news! Your reserved book "{{book_title}}" is now available for pickup at {{library_name}}.\nPlease collect it within {{hold_days}} days.'
    },
    whatsapp: {
      body: 'Good news! "{{book_title}}" is ready for pickup at {{library_name}}. Please collect it within {{hold_days}} days.'
    }
  },
  PASSWORD_RESET_REQUESTED: {
    in_app: {
      title: 'Password Reset Requested',
      body: 'A password reset link was requested for your account.'
    },
    email: {
      subject: '[LIBRARICORE] Password Reset Request — {{library_name}}',
      body: 'Dear {{user_name}},\n\nA password reset request was received for your account. If you made this request, please use the following link to reset your password:\n\n{{reset_link}}\n\nThis link will expire in 1 hour. If you did not request this, please ignore this email.'
    },
    whatsapp: {
      body: 'Password Reset: A request to reset your password was made. If this was you, please check your registered email for instructions.'
    }
  },
  ACCOUNT_SECURITY_ALERT: {
    in_app: {
      title: 'Security Alert 🔒',
      body: '{{security_event_description}}'
    },
    email: {
      subject: '[LIBRARICORE] Security Alert: {{security_event_title}}',
      body: 'Dear {{user_name}},\n\nSecurity event detected on your account: {{security_event_description}}.\nIP: {{ip_address}}\nTime: {{timestamp}}.\n\nIf this was not you, please secure your account immediately.'
    },
    whatsapp: {
      body: 'Security Alert: {{security_event_description}} recorded on your account at {{timestamp}}.'
    }
  }
};

/**
 * Safe variable substitution without code execution
 */
function substitute(templateStr, vars = {}) {
  if (typeof templateStr !== 'string') return '';
  return templateStr.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, key) => {
    if (vars[key] !== undefined && vars[key] !== null) return String(vars[key]);
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    if (vars[camelKey] !== undefined && vars[camelKey] !== null) return String(vars[camelKey]);
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    if (vars[snakeKey] !== undefined && vars[snakeKey] !== null) return String(vars[snakeKey]);
    return match;
  });
}

module.exports = {
  DEFAULT_TEMPLATES,
  substitute
};
