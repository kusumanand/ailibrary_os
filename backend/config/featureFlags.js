/**
 * Central Source of Truth for Subscription Plan Feature Flags.
 * Consolidated from rbac.js and auth.js to prevent flag drift.
 */

const PLAN_FEATURE_FLAGS = {
  basic: new Set([
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE'
  ]),
  standard: new Set([
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE',
    'MULTI_BRANCH', 'ERP', 'PROCUREMENT', 'VENDOR_MANAGEMENT', 'PURCHASE_ORDERS',
    'BUDGET_MANAGEMENT', 'DIGITAL_LIBRARY', 'SMS', 'WHATSAPP', 'ADVANCED_REPORTS', 'BRANCH_ANALYTICS'
  ]),
  premium: new Set([
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE',
    'MULTI_BRANCH', 'ERP', 'PROCUREMENT', 'VENDOR_MANAGEMENT', 'PURCHASE_ORDERS',
    'BUDGET_MANAGEMENT', 'DIGITAL_LIBRARY', 'SMS', 'WHATSAPP', 'ADVANCED_REPORTS', 'BRANCH_ANALYTICS',
    'AI_ENGINE', 'AI_RECOMMENDATIONS', 'AI_DEMAND_FORECAST', 'AI_DEAD_STOCK', 'READING_ANALYTICS',
    'RFID', 'DRM', 'CUSTOM_REPORT_BUILDER', 'CUSTOM_REPORTS', '2FA', 'WHITE_LABEL', 'WHITELABEL', 'ADVANCED_ANALYTICS'
  ])
};

const SUBSCRIPTION_FEATURE_FLAGS = {
  basic: {
    max_branches: 1,
    multi_branch: false,
    rfid: false,
    drm: false,
    ai_engine: false,
    erp: false,
    notifications: ['email'],
    "2fa": false,
    white_label: false
  },
  standard: {
    max_branches: 5,
    multi_branch: true,
    rfid: false,
    drm: false,
    ai_engine: false,
    erp: true,
    notifications: ['email', 'sms', 'whatsapp'],
    "2fa": false,
    white_label: false
  },
  premium: {
    max_branches: 999,
    multi_branch: true,
    rfid: true,
    drm: true,
    ai_engine: true,
    erp: true,
    notifications: ['email', 'sms', 'whatsapp', 'push'],
    "2fa": true,
    white_label: true
  }
};

function getRequiredPlanForFeature(featureFlag) {
  if (PLAN_FEATURE_FLAGS.basic.has(featureFlag)) return 'BASIC';
  if (PLAN_FEATURE_FLAGS.standard.has(featureFlag)) return 'STANDARD';
  return 'PREMIUM';
}

module.exports = {
  PLAN_FEATURE_FLAGS,
  SUBSCRIPTION_FEATURE_FLAGS,
  getRequiredPlanForFeature
};
