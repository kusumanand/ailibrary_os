export const INITIAL_TENANTS = [
  {
    id: 'tnt-premium-01',
    name: 'Metro University Central System',
    subdomain: 'metrouni',
    tier: 'premium',
    branches: 8,
    maxBooks: 50000,
    logo: '🎓',
    accentColor: '#6366f1'
  },
  {
    id: 'tnt-standard-02',
    name: 'City Public Library Network',
    subdomain: 'citylib',
    tier: 'standard',
    branches: 3,
    maxBooks: 15000,
    logo: '🏛️',
    accentColor: '#06b6d4'
  },
  {
    id: 'tnt-basic-03',
    name: 'Oakridge Community Library',
    subdomain: 'oakridge',
    tier: 'basic',
    branches: 1,
    maxBooks: 2500,
    logo: '🌲',
    accentColor: '#10b981'
  }
];

export const DEMO_ACCOUNTS = [
  { label: 'Super Admin', role: 'super_admin', email: 'super_admin@demo-library.com', password: 'Demo@12345' },
  { label: 'Tenant Admin', role: 'tenant_admin', email: 'admin.standard@demo-library.com', password: 'Demo@12345' },
  { label: 'Librarian', role: 'librarian', email: 'librarian@demo-library.com', password: 'Demo@12345' },
  { label: 'Assistant Librarian', role: 'assistant_librarian', email: 'assistant@demo-library.com', password: 'Demo@12345' },
  { label: 'Member', role: 'member', email: 'member@demo-library.com', password: 'Demo@12345' },
  { label: 'Guest', role: 'guest', email: 'guest@demo-library.com', password: 'Demo@12345' }
];

export const USER_ROLES = [
  { id: 'super_admin', label: 'Super Admin', desc: 'Platform Owner - Global SaaS Management' },
  { id: 'tenant_admin', label: 'Tenant Admin', desc: 'Library Owner - Full Tenant Control' },
  { id: 'librarian', label: 'Librarian', desc: 'Manage Catalog, Issue/Return & ERP' },
  { id: 'assistant_librarian', label: 'Assistant Librarian', desc: 'Daily Circulation & Member Desk' },
  { id: 'member', label: 'Member', desc: 'Borrower & Digital Reader' },
  { id: 'guest', label: 'Guest User', desc: 'Read-only Search Catalog' }
];

export const INITIAL_BOOKS = [
  {
    id: 'bk-101',
    tenant_id: 'tnt-premium-01',
    isbn: '9780131103627',
    title: 'The C Programming Language',
    author: 'Brian W. Kernighan, Dennis M. Ritchie',
    category: 'Computer Science',
    publishYear: 1988,
    publisher: 'Prentice Hall',
    isDigital: true,
    pdfAssetUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    drmProtected: true,
    copies: [
      { id: 'cp-101a', barcode: 'BAR-MET-9901', rfidTag: 'RFID-88102-A', rack: 'Floor 2 / Rack A-1 / Shelf 3', condition: 'good', status: 'issued' },
      { id: 'cp-101b', barcode: 'BAR-MET-9902', rfidTag: 'RFID-88102-B', rack: 'Floor 2 / Rack A-1 / Shelf 3', condition: 'new', status: 'available' },
      { id: 'cp-101c', barcode: 'BAR-MET-9903', rfidTag: 'RFID-88102-C', rack: 'Floor 2 / Rack A-1 / Shelf 3', condition: 'damaged', status: 'in_repair' }
    ]
  },
  {
    id: 'bk-102',
    tenant_id: 'tnt-premium-01',
    isbn: '9780201633610',
    title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
    author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
    category: 'Software Engineering',
    publishYear: 1994,
    publisher: 'Addison-Wesley',
    isDigital: true,
    pdfAssetUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    drmProtected: true,
    copies: [
      { id: 'cp-102a', barcode: 'BAR-MET-8841', rfidTag: 'RFID-99210-X', rack: 'Floor 3 / Rack CS-4 / Shelf 1', condition: 'good', status: 'available' },
      { id: 'cp-102b', barcode: 'BAR-MET-8842', rfidTag: 'RFID-99210-Y', rack: 'Floor 3 / Rack CS-4 / Shelf 1', condition: 'new', status: 'issued' }
    ]
  },
  {
    id: 'bk-103',
    tenant_id: 'tnt-premium-01',
    isbn: '9780132350884',
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    category: 'Software Engineering',
    publishYear: 2008,
    publisher: 'Prentice Hall',
    isDigital: false,
    copies: [
      { id: 'cp-103a', barcode: 'BAR-MET-7711', rfidTag: 'RFID-11200-Z', rack: 'Floor 1 / Rack B-2 / Shelf 4', condition: 'good', status: 'available' }
    ]
  },
  {
    id: 'bk-201',
    tenant_id: 'tnt-standard-02',
    isbn: '9780061120084',
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    category: 'Fiction',
    publishYear: 1960,
    publisher: 'Harper Perennial',
    isDigital: false,
    copies: [
      { id: 'cp-201a', barcode: 'BAR-CTY-1001', rfidTag: null, rack: 'Main Hall / Rack F-3 / Shelf 2', condition: 'good', status: 'available' }
    ]
  },
  {
    id: 'bk-301',
    tenant_id: 'tnt-basic-03',
    isbn: '9780451524935',
    title: '1984',
    author: 'George Orwell',
    category: 'Classics',
    publishYear: 1949,
    publisher: 'Signet Classic',
    isDigital: false,
    copies: [
      { id: 'cp-301a', barcode: 'BAR-OAK-5001', rfidTag: null, rack: 'Shelf A', condition: 'good', status: 'available' }
    ]
  }
];

export const INITIAL_MEMBERS = [
  {
    id: 'mbr-201',
    tenant_id: 'tnt-premium-01',
    name: 'Alex Rivera',
    email: 'alex.rivera@student.metrouni.edu',
    phone: '+1 (555) 234-5678',
    membershipPlan: 'Premium Scholar',
    allowedBooks: 5,
    currentBorrowed: 2,
    walletBalance: 45.50,
    qrCodeId: 'QR-MBR-MET-20199',
    expiryDate: '2027-12-31',
    status: 'active'
  },
  {
    id: 'mbr-202',
    tenant_id: 'tnt-premium-01',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@metrouni.edu',
    phone: '+1 (555) 876-5432',
    membershipPlan: 'Faculty Research',
    allowedBooks: 10,
    currentBorrowed: 1,
    walletBalance: 120.00,
    qrCodeId: 'QR-MBR-MET-20200',
    expiryDate: '2028-06-15',
    status: 'active'
  },
  {
    id: 'mbr-203',
    tenant_id: 'tnt-standard-02',
    name: 'Marcus Vance',
    email: 'marcus.v@citynet.org',
    phone: '+1 (555) 345-6789',
    membershipPlan: 'Standard Resident',
    allowedBooks: 3,
    currentBorrowed: 1,
    walletBalance: 10.00,
    qrCodeId: 'QR-MBR-CTY-8841',
    expiryDate: '2026-11-20',
    status: 'active'
  }
];

export const INITIAL_CIRCULATION = [
  {
    id: 'circ-501',
    tenant_id: 'tnt-premium-01',
    bookTitle: 'The C Programming Language',
    barcode: 'BAR-MET-9901',
    memberName: 'Alex Rivera',
    memberId: 'mbr-201',
    issueDate: '2026-08-01',
    dueDate: '2026-08-15',
    returnDate: null,
    dailyFineRate: 2.50,
    accruedFine: 0.00,
    status: 'issued'
  },
  {
    id: 'circ-502',
    tenant_id: 'tnt-premium-01',
    bookTitle: 'Design Patterns',
    barcode: 'BAR-MET-8842',
    memberName: 'Alex Rivera',
    memberId: 'mbr-201',
    issueDate: '2026-07-20',
    dueDate: '2026-08-03',
    returnDate: null,
    dailyFineRate: 2.50,
    accruedFine: 27.50,
    status: 'overdue'
  }
];

export const INITIAL_ERP_VENDORS = [
  { id: 'vnd-1', name: 'Global Academic Press Ltd.', contact: 'David Miller', email: 'orders@gapress.com', rating: 4.9, activeOrders: 2 },
  { id: 'vnd-2', name: 'TechMedia Book Distributors', contact: 'Sarah Lin', email: 'sales@techmedia.io', rating: 4.7, activeOrders: 1 },
  { id: 'vnd-3', name: 'RFID Hardware & Tags Corp', contact: 'Robert Chen', email: 'support@rfidhardware.com', rating: 4.8, activeOrders: 0 }
];

export const INITIAL_PURCHASE_ORDERS = [
  { id: 'po-9901', vendor: 'Global Academic Press Ltd.', items: '25x AI & Robotics Handbooks', amount: 3450.00, status: 'approved', date: '2026-08-10' },
  { id: 'po-9902', vendor: 'TechMedia Book Distributors', items: '10x Cloud Architecture 2nd Ed', amount: 1200.00, status: 'pending_approval', date: '2026-08-12' }
];

export const AI_FORECAST_DATA = {
  trendingCategories: [
    { category: 'Artificial Intelligence', growth: '+142%', demandScore: 98 },
    { category: 'Cybersecurity & Quantum', growth: '+85%', demandScore: 89 },
    { category: 'Data Science & Python', growth: '+64%', demandScore: 84 },
    { category: 'Bioinformatics', growth: '+41%', demandScore: 72 }
  ],
  deadStockAlerts: [
    { id: 'ds-1', title: 'Legacy Fortran 77 Manuals', lastBorrowedDays: 450, copies: 4, action: 'Recommended Archiving / Digitalization' },
    { id: 'ds-2', title: 'Desktop Publishing (1998 Edition)', lastBorrowedDays: 820, copies: 6, action: 'Procurement Swap / Salvage' }
  ],
  procurementSuggestions: [
    { title: 'Generative AI & LLM Systems (2026)', recommendedCopies: 12, reasoning: 'High reserve queue (19 students waiting)' },
    { title: 'Rust Systems Programming 2nd Ed', recommendedCopies: 8, reasoning: 'Borrow velocity increased by 300% in 14 days' }
  ]
};

export const NOTIFICATION_LOGS = [
  { id: 'ntf-1', user: 'Alex Rivera', channel: 'sms', type: 'Overdue Warning', sentAt: '2026-08-14 09:15', status: 'delivered' },
  { id: 'ntf-2', user: 'Dr. Elena Rostova', channel: 'email', type: 'Reservation Available', sentAt: '2026-08-14 11:30', status: 'delivered' },
  { id: 'ntf-3', user: 'Marcus Vance', channel: 'whatsapp', type: 'Due Date Reminder', sentAt: '2026-08-13 16:45', status: 'delivered' }
];
