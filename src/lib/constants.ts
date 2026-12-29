export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PAYMENT_PENDING',
  'PAID',
  'PROCESSING',
  'READY_FOR_PICKUP',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
  'REFUNDED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PAYMENT_PENDING: 'Payment Pending',
  PAID: 'Paid',
  PROCESSING: 'Processing',
  READY_FOR_PICKUP: 'Ready for Pickup',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
  REFUNDED: 'Refunded',
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
  CONFIRMED: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30',
  PAYMENT_PENDING: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30',
  PAID: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  PROCESSING: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-500/30',
  READY_FOR_PICKUP: 'bg-violet-500/15 text-violet-700 dark:text-violet-400 border-violet-500/30',
  PACKED: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30',
  SHIPPED: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/30',
  OUT_FOR_DELIVERY: 'bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30',
  DELIVERED: 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/30',
  CANCELLED: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
  RETURNED: 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30',
  REFUNDED: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PAYMENT_PENDING',
  'PAID',
  'PROCESSING',
  'READY_FOR_PICKUP',
  'SHIPPED',
  'DELIVERED',
];

export const MANUFACTURERS = [
  { value: 'SUZUKI', label: 'Suzuki' },
  { value: 'BYD', label: 'BYD' },
  { value: 'BOTH', label: 'Suzuki & BYD' },
] as const;

export const PRODUCT_TYPES = [
  { value: 'GENUINE', label: 'Genuine' },
  { value: 'OEM', label: 'OEM' },
  { value: 'AFTERMARKET', label: 'Aftermarket' },
] as const;

export const PRODUCT_CONDITIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'USED', label: 'Used' },
  { value: 'REFURBISHED', label: 'Refurbished' },
] as const;

export const PRODUCT_AVAILABILITY = [
  { value: 'IN_STOCK', label: 'In Stock' },
  { value: 'LOW_STOCK', label: 'Low Stock' },
  { value: 'OUT_OF_STOCK', label: 'Out of Stock' },
  { value: 'PRE_ORDER', label: 'Pre-Order / Special Order' },
] as const;

export const POWERTRAIN_TYPES = [
  { value: 'ICE', label: 'Petrol / Diesel (ICE)' },
  { value: 'HYBRID', label: 'Hybrid (HEV)' },
  { value: 'PHEV', label: 'Plug-in Hybrid (DM-i / PHEV)' },
  { value: 'BEV', label: 'Pure Electric (BEV)' },
] as const;

export const QUOTATION_STATUSES = [
  'PENDING',
  'QUOTED',
  'ACCEPTED',
  'CONVERTED',
  'REJECTED',
  'EXPIRED',
] as const;

export const QUOTATION_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending Review',
  QUOTED: 'Quote Sent',
  ACCEPTED: 'Accepted',
  CONVERTED: 'Order Placed',
  REJECTED: 'Declined',
  EXPIRED: 'Expired',
};

export const QUOTATION_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
  QUOTED: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30',
  ACCEPTED: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  CONVERTED: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-500/30',
  REJECTED: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
  EXPIRED: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
};

export const PAYMENT_PROVIDERS = [
  {
    code: 'STRIPE',
    name: 'Credit / Debit Card (Stripe)',
    description: 'Visa, Mastercard, American Express — instant server-verified checkout.',
    regions: 'Global',
    requiresEnv: ['STRIPE_SECRET_KEY'],
    defaultEnabled: true,
  },
  {
    code: 'PAYPAL',
    name: 'PayPal',
    description: 'Pay securely with your PayPal balance or linked cards.',
    regions: 'Global',
    requiresEnv: ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET'],
    defaultEnabled: true,
  },
  {
    code: 'CHAPA',
    name: 'Chapa',
    description: 'Local cards & mobile wallets powered by Chapa.',
    regions: 'Ethiopia',
    requiresEnv: ['CHAPA_SECRET_KEY'],
    defaultEnabled: true,
  },
  {
    code: 'TELEBIRR',
    name: 'Telebirr',
    description: 'Fast mobile money payment via Ethio Telecom Telebirr.',
    regions: 'Ethiopia',
    requiresEnv: ['TELEBIRR_APP_ID', 'TELEBIRR_APP_KEY'],
    defaultEnabled: true,
  },
  {
    code: 'CBE_BIRR',
    name: 'CBE Birr',
    description: 'Commercial Bank of Ethiopia mobile wallet checkout.',
    regions: 'Ethiopia',
    requiresEnv: ['CBE_BIRR_API_KEY'],
    defaultEnabled: true,
  },
  {
    code: 'BANK_TRANSFER',
    name: 'Direct Bank Transfer',
    description: 'Transfer to our corporate account and submit reference for verification.',
    regions: 'Global',
    requiresEnv: [],
    defaultEnabled: true,
  },
  {
    code: 'COD',
    name: 'Cash on Delivery / Pickup',
    description: 'Pay in cash when your spare parts arrive or at store pickup.',
    regions: 'Local & Regional',
    requiresEnv: [],
    defaultEnabled: true,
  },
] as const;

export type PaymentProviderCode = (typeof PAYMENT_PROVIDERS)[number]['code'];

export const ARTICLE_CATEGORIES = [
  { value: 'NEWS', label: 'Automotive News' },
  { value: 'MAINTENANCE', label: 'Maintenance Guides' },
  { value: 'BUYING_GUIDE', label: 'Buying Guides' },
  { value: 'INSTALLATION', label: 'Installation Tutorials' },
  { value: 'COMPATIBILITY', label: 'Compatibility Guides' },
  { value: 'COMPARISON', label: 'Genuine vs OEM vs Aftermarket' },
  { value: 'SAFETY', label: 'EV & HV Safety Info' },
  { value: 'TIPS', label: 'Suzuki & BYD Tips' },
] as const;

export const INSTALLATION_TYPES = [
  { value: 'BOLT_ON', label: 'Bolt-On Direct Fit' },
  { value: 'PLUG_AND_PLAY', label: 'Plug & Play' },
  { value: 'PROFESSIONAL', label: 'Professional / Certified HV Install' },
  { value: 'UNIVERSAL_CLIP', label: 'Universal Clip / Mount' },
  { value: 'ADHESIVE', label: 'Adhesive Mount' },
] as const;

export const ROLE_PERMISSIONS_MAP = {
  SUPER_ADMIN: [
    'dashboard.view',
    'products.manage',
    'categories.manage',
    'vehicles.manage',
    'orders.manage',
    'quotations.manage',
    'inventory.manage',
    'customers.manage',
    'payments.manage',
    'shipping.manage',
    'promotions.manage',
    'reviews.manage',
    'support.manage',
    'content.manage',
    'telegram.manage',
    'settings.manage',
    'users.manage',
    'analytics.export',
  ],
  STORE_MANAGER: [
    'dashboard.view',
    'products.manage',
    'categories.manage',
    'vehicles.manage',
    'orders.manage',
    'quotations.manage',
    'inventory.manage',
    'customers.manage',
    'shipping.manage',
    'promotions.manage',
    'reviews.manage',
    'content.manage',
    'analytics.export',
  ],
  ORDER_MANAGER: [
    'dashboard.view',
    'orders.manage',
    'quotations.manage',
    'inventory.manage',
    'shipping.manage',
    'payments.manage',
  ],
  SUPPORT_AGENT: [
    'dashboard.view',
    'orders.manage',
    'quotations.manage',
    'customers.manage',
    'reviews.manage',
    'support.manage',
  ],
  CONTENT_EDITOR: [
    'dashboard.view',
    'content.manage',
    'promotions.manage',
    'reviews.manage',
  ],
} as const;

export const DEFAULT_STORE_SETTINGS: Record<string, { value: string; group: string }> = {
  store_name: { value: 'SELI SUZUKI AND BYD SPARE PARTS', group: 'GENERAL' },
  store_tagline: {
    value: 'Genuine, OEM & EV Spare Parts Specialist for Suzuki and BYD Vehicles.',
    group: 'GENERAL',
  },
  store_email: { value: 'owner@selispareparts.com', group: 'GENERAL' },
  store_phone: { value: '+251 911 000 000', group: 'GENERAL' },
  store_whatsapp: { value: '+251 911 000 000', group: 'GENERAL' },
  store_address: { value: 'Bole Sub-City, Auto Parts Commercial District, Addis Ababa', group: 'GENERAL' },
  store_hours: { value: 'Mon – Sat: 8:30 AM – 6:30 PM | Sun: By Appointment', group: 'GENERAL' },
  store_about: {
    value:
      'SELI SUZUKI AND BYD SPARE PARTS supplies verified genuine, OEM, and quality aftermarket spare parts for Suzuki passenger cars, SUVs, and BYD electric & plug-in hybrid vehicles. Every part number and vehicle compatibility listing is maintained directly by our technical team.',
    group: 'GENERAL',
  },
  default_currency: { value: 'USD', group: 'GENERAL' },
  tax_rate_percent: { value: '0', group: 'GENERAL' },
  announcement_bar_text: {
    value:
      'Official Suzuki & BYD Spare Parts Specialist • Code SELI10 for 10% Off • Upload a Part Photo for a Fast Price Quote',
    group: 'HOMEPAGE',
  },
  announcement_bar_enabled: { value: 'true', group: 'HOMEPAGE' },
  homepage_sections_json: {
    value: JSON.stringify({
      hero: true,
      vehicleFinder: true,
      brandSplit: true,
      vehicleShowcase: true,
      categories: true,
      bestSellers: true,
      specialOffers: true,
      newArrivals: true,
      quoteBanner: true,
      testimonials: true,
      guides: true,
      faqs: true,
      newsletter: true,
    }),
    group: 'HOMEPAGE',
  },
  enabled_payment_methods_json: {
    value: JSON.stringify([
      'STRIPE',
      'PAYPAL',
      'CHAPA',
      'TELEBIRR',
      'CBE_BIRR',
      'BANK_TRANSFER',
      'COD',
    ]),
    group: 'PAYMENTS',
  },
  bank_transfer_instructions: {
    value:
      'Bank: Commercial Bank of Ethiopia / International Wire\nAccount Name: SELI SUZUKI AND BYD SPARE PARTS\nAccount No: 1000-5200-8841-09\nInclude your Order Number or Quote Number as the payment reference.',
    group: 'PAYMENTS',
  },
  seo_default_title: {
    value: 'SELI SUZUKI AND BYD SPARE PARTS | Verified OEM & EV Parts Catalog',
    group: 'SEO',
  },
  seo_default_description: {
    value:
      'Official spare parts e-commerce and vehicle compatibility catalog for Suzuki and BYD vehicles including EV Blade battery, charging, engine, suspension, brake, and body parts.',
    group: 'SEO',
  },
  telegram_bot_username: { value: 'SeliSparePartsBot', group: 'TELEGRAM' },
  telegram_notify_new_user: { value: 'false', group: 'TELEGRAM' },
  telegram_notify_reviews: { value: 'true', group: 'TELEGRAM' },
};
