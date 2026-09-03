/**
 * Analytics Helpers
 * Single Responsibility: Date range SQL snippet mapping and date utility functions.
 */
function getDateRangeSql(dateRange) {
  switch (dateRange) {
    case 'today':
      return "CURRENT_DATE";
    case 'yesterday':
      return "CURRENT_DATE - INTERVAL '1 day'";
    case '7days':
      return "CURRENT_DATE - INTERVAL '7 days'";
    case '30days':
      return "CURRENT_DATE - INTERVAL '30 days'";
    case 'this_month':
      return "date_trunc('month', CURRENT_DATE)";
    case 'last_month':
      return "date_trunc('month', CURRENT_DATE - INTERVAL '1 month')";
    case 'quarter':
      return "date_trunc('quarter', CURRENT_DATE)";
    case 'year':
      return "date_trunc('year', CURRENT_DATE)";
    default:
      return "CURRENT_DATE - INTERVAL '30 days'";
  }
}

module.exports = {
  getDateRangeSql
};
