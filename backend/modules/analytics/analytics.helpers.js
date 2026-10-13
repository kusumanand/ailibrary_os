/**
 * Analytics Helpers
 * Single Responsibility: Date range SQL snippet mapping and date utility functions.
 */
function getDateRangeSql(dateRange, startDate = null) {
  if (startDate && /^\d{4}-\d{2}-\d{2}/.test(startDate)) {
    const cleanDate = startDate.slice(0, 10);
    return `'${cleanDate}'::timestamp`;
  }

  switch (dateRange) {
    case 'today':
      return "CURRENT_DATE";
    case 'this_week':
    case 'week':
      return "date_trunc('week', CURRENT_DATE)";
    case 'this_month':
      return "date_trunc('month', CURRENT_DATE)";
    case 'this_academic_year':
    case 'academic_year':
      return "CASE WHEN EXTRACT(MONTH FROM CURRENT_DATE) >= 4 THEN make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 4, 1)::timestamp ELSE make_date((EXTRACT(YEAR FROM CURRENT_DATE) - 1)::int, 4, 1)::timestamp END";
    case 'all_time':
    case 'all':
      return "'1970-01-01'::timestamp";
    case 'yesterday':
      return "CURRENT_DATE - INTERVAL '1 day'";
    case '7days':
      return "CURRENT_DATE - INTERVAL '7 days'";
    case '30days':
      return "CURRENT_DATE - INTERVAL '30 days'";
    case 'last_month':
      return "date_trunc('month', CURRENT_DATE - INTERVAL '1 month')";
    case 'quarter':
      return "date_trunc('quarter', CURRENT_DATE)";
    case 'year':
    case 'this_year':
      return "date_trunc('year', CURRENT_DATE)";
    default:
      return "CURRENT_DATE - INTERVAL '30 days'";
  }
}

function getDateFilterClause(column, dateRange, startDate = null, endDate = null) {
  if (startDate && /^\d{4}-\d{2}-\d{2}/.test(startDate)) {
    const cleanStart = startDate.slice(0, 10);
    if (endDate && /^\d{4}-\d{2}-\d{2}/.test(endDate)) {
      const cleanEnd = endDate.slice(0, 10);
      return `${column} >= '${cleanStart}'::timestamp AND ${column} <= '${cleanEnd} 23:59:59'::timestamp`;
    }
    return `${column} >= '${cleanStart}'::timestamp`;
  }

  switch (dateRange) {
    case 'today':
      return `${column} >= CURRENT_DATE`;
    case 'yesterday':
      return `${column} >= CURRENT_DATE - INTERVAL '1 day' AND ${column} < CURRENT_DATE`;
    case '7days':
      return `${column} >= CURRENT_DATE - INTERVAL '7 days'`;
    case '30days':
      return `${column} >= CURRENT_DATE - INTERVAL '30 days'`;
    case 'this_week':
    case 'week':
      return `${column} >= date_trunc('week', CURRENT_DATE)`;
    case 'this_month':
      return `${column} >= date_trunc('month', CURRENT_DATE)`;
    case 'last_month':
      return `${column} >= date_trunc('month', CURRENT_DATE - INTERVAL '1 month') AND ${column} < date_trunc('month', CURRENT_DATE)`;
    case 'quarter':
      return `${column} >= date_trunc('quarter', CURRENT_DATE)`;
    case 'year':
    case 'this_year':
      return `${column} >= date_trunc('year', CURRENT_DATE)`;
    case 'all_time':
    case 'all':
      return `${column} >= '1970-01-01'::timestamp`;
    default:
      return `${column} >= CURRENT_DATE - INTERVAL '30 days'`;
  }
}

module.exports = {
  getDateRangeSql,
  getDateFilterClause
};

