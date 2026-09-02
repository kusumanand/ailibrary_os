/**
 * Guest Requests Sub-Router Facade
 * Delegates to backend/modules/guests/guests.routes.js for SRP compliance.
 */
const { guestRequestsRouter } = require('../../modules/guests/guests.routes');

module.exports = guestRequestsRouter;
