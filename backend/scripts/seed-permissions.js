require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

const missingPerms = [
  { id: 'DASHBOARD_VIEW', name: 'View Admin Dashboard', domain: 'Dashboard', description: 'Access overview statistics and dashboard telemetry' },
  { id: 'BOOK_COPY_VIEW', name: 'View Physical Copies', domain: 'Books', description: 'Inspect individual physical copy barcodes and shelf locations' },
  { id: 'BOOK_COPY_CREATE', name: 'Add Physical Copies', domain: 'Books', description: 'Register additional physical copies to a book catalog entry' },
  { id: 'BOOK_COPY_UPDATE', name: 'Update Copy Status', domain: 'Books', description: 'Modify copy condition, status, and barcode' },
  { id: 'BOOK_COPY_DELETE', name: 'Delete Physical Copies', domain: 'Books', description: 'Remove damaged or discarded copies' },
  { id: 'BARCODE_VIEW', name: 'View Barcode Engine', domain: 'Barcodes', description: 'Access barcode generation and printing queue' },
  { id: 'BARCODE_CREATE', name: 'Generate Barcodes', domain: 'Barcodes', description: 'Generate Code-128 and QR barcodes for physical books' },
  { id: 'BARCODE_PRINT', name: 'Print Barcode Labels', domain: 'Barcodes', description: 'Print batch sticker sheets for book copies' },
  { id: 'BARCODE_REPLACE', name: 'Replace Damaged Barcode', domain: 'Barcodes', description: 'Reassign new barcode tags to existing copies' },
  { id: 'SHELF_VIEW', name: 'View Shelves & Aisles', domain: 'Shelves', description: 'View floor plan, aisles, racks, and shelf hierarchy' },
  { id: 'SHELF_CREATE', name: 'Create New Shelves', domain: 'Shelves', description: 'Add new aisle locations and classification shelves' },
  { id: 'SHELF_UPDATE', name: 'Update Shelves', domain: 'Shelves', description: 'Edit shelf names, capacity, and Dewey Decimal ranges' },
  { id: 'SHELF_DELETE', name: 'Delete Shelves', domain: 'Shelves', description: 'Remove decommissioned shelf locations' },
  { id: 'CIRCULATION_ISSUE', name: 'Issue Loans', domain: 'Circulation', description: 'Issue book copies to members' },
  { id: 'CIRCULATION_RETURN', name: 'Process Returns', domain: 'Circulation', description: 'Receive returned books and verify condition' },
  { id: 'CIRCULATION_RENEW', name: 'Renew Loans', domain: 'Circulation', description: 'Extend active borrowing periods' },
  { id: 'FINE_CREATE', name: 'Assess Manual Fines', domain: 'Fines', description: 'Create fines for damage or lost materials' },
  { id: 'FINE_UPDATE', name: 'Update Fine Records', domain: 'Fines', description: 'Modify fine amounts or payment status' },
  { id: 'FINE_WAIVE', name: 'Waive Library Fines', domain: 'Fines', description: 'Forgive or waive outstanding fines with audit trail' },
  { id: 'RESERVATION_CREATE', name: 'Create Member Reservation', domain: 'Reservations', description: 'Place books on hold for members' },
  { id: 'RESERVATION_UPDATE', name: 'Update Hold Queue', domain: 'Reservations', description: 'Prioritize and manage hold requests' },
  { id: 'RESERVATION_CANCEL', name: 'Cancel Reservation', domain: 'Reservations', description: 'Cancel pending hold requests' },
  { id: 'STAFF_SUSPEND', name: 'Suspend Staff Accounts', domain: 'Staff', description: 'Temporarily deactivate staff login access' },
  { id: 'TENANT_SETTINGS_UPDATE', name: 'Update Library Settings', domain: 'Settings', description: 'Modify library branding, loan policies, and operating hours' }
];

async function seed() {
  for (const p of missingPerms) {
    await pool.query(
      `INSERT INTO permissions (id, name, domain, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET name = $2, domain = $3, description = $4`,
      [p.id, p.name, p.domain, p.description]
    );
  }
  console.log(`Successfully seeded ${missingPerms.length} permissions!`);
  await pool.end();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
