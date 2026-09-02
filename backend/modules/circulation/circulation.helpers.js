/**
 * Circulation Helpers
 * Single Responsibility: Pure date calculations and smart due date algorithms.
 */
function calculateSmartDueDate(borrowDays, holidayAware) {
  const date = new Date();
  date.setDate(date.getDate() + borrowDays);
  if (holidayAware && date.getDay() === 0) {
    date.setDate(date.getDate() + 1);
  }
  return date.toISOString().split('T')[0];
}

module.exports = {
  calculateSmartDueDate
};
