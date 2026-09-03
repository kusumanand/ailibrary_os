const { VALID_RANGES } = require('./dashboard.types');
function activityRange(value) { return VALID_RANGES[value] ? value : '30d'; }
function page(value) { return Math.max(1, Math.min(Number.parseInt(value, 10) || 1, 10000)); }
function limit(value) { return Math.max(1, Math.min(Number.parseInt(value, 10) || 10, 100)); }
module.exports = { activityRange, page, limit };
