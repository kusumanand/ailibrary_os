/**
 * Pure helper functions for the Books module.
 * Separates string parsing, rack location formatting, and CSV generation
 * from the HTTP routing and database queries.
 */

function parseRackString(rackStr) {
  const parts = (rackStr || '').split('/').map((s) => s.trim()).filter(Boolean);
  const stripPrefix = (value, prefix) =>
    value && value.toLowerCase().startsWith(prefix.toLowerCase())
      ? value.slice(prefix.length).trim()
      : value;

  return {
    floor: parts[0] || 'Unassigned',
    rack_number: stripPrefix(parts[1], 'Rack') || 'N/A',
    shelf_number: stripPrefix(parts[2], 'Shelf') || 'N/A'
  };
}

function formatCatalogExportCsv(rows) {
  let csvContent = 'ISBN,Title,Author,Publisher,Publish Year,Category,Edition,Language,Price,Total Copies,Available Copies\n';
  rows.forEach(r => {
    csvContent += `"${r.isbn || ''}","${(r.title || '').replace(/"/g, '""')}","${(r.author || '').replace(/"/g, '""')}","${(r.publisher || '').replace(/"/g, '""')}","${r.publish_year || ''}","${r.category || ''}","${r.edition || ''}","${r.language || ''}","${r.price || 0}","${r.total_copies}","${r.available_copies}"\n`;
  });
  return csvContent;
}

module.exports = {
  parseRackString,
  formatCatalogExportCsv
};
