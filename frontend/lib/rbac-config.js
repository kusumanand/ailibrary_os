// Centralized RBAC + Permission + Subscription Plan Feature Flag Configuration for Frontend

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  TENANT_ADMIN: 'tenant_admin',
  LIBRARIAN: 'librarian',
  ASSISTANT_LIBRARIAN: 'assistant_librarian',
  MEMBER: 'member',
  GUEST: 'guest'
};

export const TIERS = {
  BASIC: 'basic',
  STANDARD: 'standard',
  PREMIUM: 'premium'
};

// Feature Flags per Subscription Plan
export const PLAN_FEATURES = {
  basic: [
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE'
  ],
  standard: [
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE',
    'MULTI_BRANCH', 'ERP', 'PROCUREMENT', 'VENDOR_MANAGEMENT', 'PURCHASE_ORDERS',
    'BUDGET_MANAGEMENT', 'DIGITAL_LIBRARY', 'SMS', 'WHATSAPP', 'ADVANCED_REPORTS', 'BRANCH_ANALYTICS'
  ],
  premium: [
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE',
    'MULTI_BRANCH', 'ERP', 'PROCUREMENT', 'VENDOR_MANAGEMENT', 'PURCHASE_ORDERS',
    'BUDGET_MANAGEMENT', 'DIGITAL_LIBRARY', 'SMS', 'WHATSAPP', 'ADVANCED_REPORTS', 'BRANCH_ANALYTICS',
    'AI_ENGINE', 'AI_RECOMMENDATIONS', 'AI_DEMAND_FORECAST', 'AI_DEAD_STOCK', 'READING_ANALYTICS',
    'RFID', 'DRM', 'CUSTOM_REPORT_BUILDER', 'CUSTOM_REPORTS', '2FA', 'WHITE_LABEL', 'WHITELABEL', 'ADVANCED_ANALYTICS'
  ]
};

// Permissions granted per Role
export const ROLE_PERMISSIONS = {
  super_admin: [
    'TENANT_MANAGEMENT', 'SUBSCRIPTION_MANAGEMENT', 'PLAN_MANAGEMENT', 'FEATURE_FLAG_MANAGEMENT',
    'PLATFORM_ANALYTICS', 'PLATFORM_AUDIT_LOGS', 'SYSTEM_MONITORING', 'SYSTEM_SETTINGS',
    'AUDIT_LOG_VIEW', 'SUBSCRIPTION_VIEW', 'SUBSCRIPTION_MANAGE'
  ],
  tenant_admin: [
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_CREATE', 'BOOK_UPDATE', 'BOOK_DELETE', 'BOOK_BULK_IMPORT', 'BOOK_BARCODE_SCAN', 'BOOK_RFID_SCAN',
    'MEMBER_VIEW', 'MEMBER_CREATE', 'MEMBER_UPDATE', 'MEMBER_DELETE', 'MEMBERSHIP_MANAGE', 'MEMBER_WALLET_MANAGE',
    'GUEST_VIEW', 'GUEST_CREATE', 'GUEST_UPDATE', 'GUEST_BLOCK', 'GUEST_ARCHIVE', 'GUEST_CONVERT_MEMBER', 'GUEST_VISIT_VIEW', 'GUEST_VISIT_CREATE', 'GUEST_VISIT_UPDATE', 'GUEST_REQUEST_VIEW', 'GUEST_REQUEST_MANAGE', 'GUEST_ENQUIRY_VIEW', 'GUEST_ENQUIRY_MANAGE', 'GUEST_EVENT_VIEW', 'GUEST_EVENT_MANAGE', 'GUEST_REPORT_VIEW', 'GUEST_EXPORT', 'GUEST_ACTIVITY_VIEW', 'GUEST_NOTES_MANAGE', 'GUEST_COMMUNICATION_SEND', 'GUEST_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'RESERVATION_MANAGE', 'RESERVATION_VIEW',
    'FINE_VIEW', 'FINE_CONFIGURE', 'FINE_COLLECT', 'FINE_PARTIAL_PAYMENT',
    'STAFF_VIEW', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE', 'STAFF_PERMISSION_MANAGE',
    'REPORT_VIEW', 'REPORT_EXPORT', 'CUSTOM_REPORT_CREATE',
    'BRANCH_VIEW', 'BRANCH_CREATE', 'BRANCH_UPDATE', 'BRANCH_DELETE',
    'VENDOR_VIEW', 'VENDOR_MANAGE', 'PURCHASE_ORDER_MANAGE', 'BUDGET_MANAGE',
    'DIGITAL_LIBRARY_VIEW', 'EBOOK_MANAGE', 'DRM_MANAGE',
    'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS', 'AI_DEMAND_FORECAST', 'AI_DEAD_STOCK', 'READING_ANALYTICS',
    'SUBSCRIPTION_VIEW', 'SUBSCRIPTION_MANAGE', 'TENANT_SETTINGS_VIEW', 'TENANT_SETTINGS_MANAGE', 'AUDIT_LOG_VIEW'
  ],
  librarian: [
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_CREATE', 'BOOK_UPDATE', 'BOOK_BARCODE_SCAN', 'BOOK_RFID_SCAN',
    'MEMBER_VIEW', 'MEMBER_CREATE', 'MEMBER_UPDATE', 'MEMBER_WALLET_MANAGE',
    'GUEST_VIEW', 'GUEST_CREATE', 'GUEST_UPDATE', 'GUEST_CONVERT_MEMBER', 'GUEST_VISIT_VIEW', 'GUEST_VISIT_CREATE', 'GUEST_VISIT_UPDATE', 'GUEST_REQUEST_VIEW', 'GUEST_REQUEST_MANAGE', 'GUEST_ENQUIRY_VIEW', 'GUEST_ENQUIRY_MANAGE', 'GUEST_REPORT_VIEW', 'GUEST_ACTIVITY_VIEW', 'GUEST_NOTES_MANAGE', 'GUEST_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'RESERVATION_MANAGE', 'RESERVATION_VIEW',
    'FINE_VIEW', 'FINE_COLLECT', 'FINE_PARTIAL_PAYMENT',
    'REPORT_VIEW', 'REPORT_EXPORT',
    'BRANCH_VIEW', 'VENDOR_VIEW', 'DIGITAL_LIBRARY_VIEW', 'EBOOK_MANAGE', 'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS'
  ],
  assistant_librarian: [
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_BARCODE_SCAN',
    'MEMBER_VIEW',
    'GUEST_VIEW', 'GUEST_CREATE', 'GUEST_VISIT_VIEW', 'GUEST_VISIT_CREATE', 'GUEST_VISIT_UPDATE', 'GUEST_REQUEST_VIEW', 'GUEST_REQUEST_MANAGE', 'GUEST_ENQUIRY_VIEW', 'GUEST_ENQUIRY_MANAGE', 'GUEST_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'RESERVATION_VIEW',
    'FINE_VIEW', 'REPORT_VIEW', 'BRANCH_VIEW',
    'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS'
  ],
  member: [
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_RESERVE', 'BOOK_RENEW',
    'MY_PROFILE', 'MY_BORROWED_BOOKS', 'MY_BORROWING_HISTORY', 'MY_FINE_VIEW', 'MY_FINE_PAYMENT', 'MY_WALLET', 'MY_DIGITAL_ID',
    'DIGITAL_LIBRARY_VIEW', 'AI_RECOMMENDATIONS', 'RESEARCH_WORKSPACE_VIEW', 'COMMUNITY_VIEW'
  ],
  guest: [
    'PUBLIC_BOOK_SEARCH', 'PUBLIC_BOOK_VIEW', 'PUBLIC_CATEGORY_VIEW', 'PUBLIC_LIBRARY_INFO',
    'PUBLIC_EVENT_VIEW', 'PUBLIC_ANNOUNCEMENT_VIEW', 'PUBLIC_BRANCH_VIEW', 'PUBLIC_MEMBERSHIP_VIEW',
    'PUBLIC_FAQ_VIEW', 'PUBLIC_INQUIRY_CREATE', 'AI_PUBLIC_SEARCH', 'AI_PUBLIC_ASSISTANT'
  ]
};

export function hasRolePermission(role, permission) {
  const normRole = (role || 'guest').toLowerCase();
  const permissions = ROLE_PERMISSIONS[normRole] || [];
  return permissions.includes(permission);
}

export function hasPlanFeature(tier, featureFlag) {
  const normTier = (tier || 'basic').toLowerCase();
  const features = PLAN_FEATURES[normTier] || PLAN_FEATURES.basic;
  return features.includes(featureFlag);
}

export function getRequiredPlanForFeature(featureFlag) {
  if (PLAN_FEATURES.basic.includes(featureFlag)) return 'BASIC';
  if (PLAN_FEATURES.standard.includes(featureFlag)) return 'STANDARD';
  return 'PREMIUM';
}

/**
 * Checks if a nav tab is accessible, blocked by subscription, or forbidden by role.
 */
export function checkTabAccess(userRole, tenantTier, requiredPermission, requiredFeature) {
  const normRole = (userRole || 'guest').toLowerCase();
  const normTier = (tenantTier || 'basic').toLowerCase();

  // Super admin bypasses subscription feature limits
  if (normRole === 'super_admin') {
    return { allowed: true };
  }

  // 1. Check Role Permission
  if (requiredPermission && !hasRolePermission(normRole, requiredPermission)) {
    return { allowed: false, reason: 'FORBIDDEN', message: 'You do not have permission to access this module.' };
  }

  // 2. Check Subscription Feature Flag
  if (requiredFeature && !hasPlanFeature(normTier, requiredFeature)) {
    const requiredPlan = getRequiredPlanForFeature(requiredFeature);
    return {
      allowed: false,
      reason: 'FEATURE_NOT_AVAILABLE',
      requiredPlan,
      message: `This feature requires a ${requiredPlan} subscription plan.`
    };
  }

  return { allowed: true };
}
