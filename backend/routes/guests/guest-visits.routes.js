/**
 * Guest Visits Sub-Router Facade
 * Delegates to backend/modules/guests/guests.routes.js for SRP compliance.
 */
const { guestVisitsRouter } = require('../../modules/guests/guests.routes');

module.exports = guestVisitsRouter;
