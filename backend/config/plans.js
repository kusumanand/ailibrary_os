/**
 * Canonical Source of Truth for LIBRARICORE Subscription Plans, Pricing & Features (Backend).
 * 
 * - Pricing Authority: Landing Page Pricing (₹199/mo, ₹299/mo, ₹399/mo)
 * - Feature & Points Authority: Demo UI Subscription Tiering
 */

const SUBSCRIPTION_PLANS = {
  basic: {
    id: 'basic',
    tier: 'basic',
    name: 'Basic',
    subtitle: 'For single branches & community libraries',
    description: 'Single branch libraries & school reading rooms',
    monthlyPrice: 199,
    annualPrice: 2299,
    priceFormatted: '₹199 / mo',
    annualPriceFormatted: '₹2,299 / yr',
    currency: 'INR',
    currencySymbol: '₹',
    billingPeriod: 'monthly',
    popular: false,
    badge: null,
    buttonText: 'Start Basic Trial',
    ctaText: 'Start Basic Trial',
    maxBranches: 1,
    maxBooks: 5000,
    maxMembers: 2500,
    limits: {
      branches: 1,
      books: 5000,
      members: 2500,
      storage: '5 GB',
      digitalLibrary: false,
      aiEngine: false,
      erp: false,
      smsWhatsApp: false
    },
    features: [
      { label: 'Single Branch Isolation', included: true },
      { label: 'Up to 5,000 Book Inventory', included: true },
      { label: 'Core Issue & Return System', included: true },
      { label: 'Email Notifications Gateway', included: true },
      { label: 'SMS & WhatsApp Gateway', included: false },
      { label: 'ERP & Procurement Workflow', included: false },
      { label: 'DRM E-Book Digital Reader', included: false },
      { label: 'AI Demand Forecasting Engine', included: false }
    ],
    highlightFeatures: [
      'Single branch & up to 2,500 active members',
      'Instant ISBN metadata auto-fill & Dewey classification',
      'Barcode & QR self-checkout circulation',
      'Public OPAC search portal & digital cards',
      'Automated overdue email notifications',
      'Standard book inventory & fine tracking'
    ]
  },
  standard: {
    id: 'standard',
    tier: 'standard',
    name: 'Standard',
    subtitle: 'For modern colleges & institutions',
    description: 'Multi-branch public libraries & municipal networks',
    monthlyPrice: 299,
    annualPrice: 3499,
    priceFormatted: '₹299 / mo',
    annualPriceFormatted: '₹3,499 / yr',
    currency: 'INR',
    currencySymbol: '₹',
    billingPeriod: 'monthly',
    popular: true,
    badge: 'Most Popular',
    buttonText: 'Get Standard Access',
    ctaText: 'Get Standard Access',
    maxBranches: 5,
    maxBooks: 25000,
    maxMembers: 10000,
    limits: {
      branches: 5,
      books: 25000,
      members: 10000,
      storage: '25 GB',
      digitalLibrary: true,
      aiEngine: false,
      erp: true,
      smsWhatsApp: true
    },
    features: [
      { label: 'Up to 5 Multi-Branch Support', included: true },
      { label: 'Up to 25,000 Book Inventory', included: true },
      { label: 'Core Issue & Return System', included: true },
      { label: 'Email, SMS & WhatsApp Gateway', included: true },
      { label: 'ERP & Procurement Workflow', included: true },
      { label: 'Branch Comparison Analytics', included: true },
      { label: 'DRM E-Book Digital Reader', included: false },
      { label: 'AI Demand Forecasting Engine', included: false }
    ],
    highlightFeatures: [
      'Up to 5 connected institutional branches',
      'ERP procurement & automated purchase orders',
      'Email, SMS & WhatsApp automated gateways',
      'Branch comparison telemetry & analytics',
      '6-Tier Role-Based Access Control (RBAC) & audit logs',
      'Automated waitlist reservations & drop-box clearing'
    ]
  },
  premium: {
    id: 'premium',
    tier: 'premium',
    name: 'Premium',
    subtitle: 'For university networks & research archives',
    description: 'University systems & large multi-branch networks',
    monthlyPrice: 399,
    annualPrice: 4699,
    priceFormatted: '₹399 / mo',
    annualPriceFormatted: '₹4,699 / yr',
    currency: 'INR',
    currencySymbol: '₹',
    billingPeriod: 'monthly',
    popular: false,
    badge: null,
    buttonText: 'Start Premium Trial',
    ctaText: 'Start Premium Trial',
    maxBranches: 999,
    maxBooks: null,
    maxMembers: 50000,
    limits: {
      branches: 'Unlimited',
      books: 'Unlimited',
      members: 50000,
      storage: '100 GB',
      digitalLibrary: true,
      aiEngine: true,
      erp: true,
      smsWhatsApp: true
    },
    features: [
      { label: 'Unlimited Multi-Branch Support', included: true },
      { label: 'Unlimited Book Inventory', included: true },
      { label: 'Core Issue & Return System', included: true },
      { label: 'All Gateways (Email, SMS, WA, Push)', included: true },
      { label: 'ERP & Procurement Workflow', included: true },
      { label: 'DRM E-Book Digital Reader', included: true },
      { label: 'AI Demand Forecasting Engine', included: true },
      { label: '2FA & Encrypted Backups', included: true }
    ],
    highlightFeatures: [
      'Unlimited multi-tenant branches & global mesh sync',
      'AI Demand Forecasting & predictive procurement',
      'DRM E-Book Digital Reader & digital licenses',
      'All notification gateways (Email, SMS, WA, Push)',
      '2FA security, encrypted backups & priority SLA',
      'Real-time circulation velocity & dead-stock analytics'
    ]
  }
};

const PLANS_LIST = Object.values(SUBSCRIPTION_PLANS);

function getPlan(tierId) {
  if (!tierId) return SUBSCRIPTION_PLANS.basic;
  const key = tierId.toLowerCase().trim();
  return SUBSCRIPTION_PLANS[key] || SUBSCRIPTION_PLANS.basic;
}

module.exports = {
  SUBSCRIPTION_PLANS,
  PLANS_LIST,
  getPlan
};
