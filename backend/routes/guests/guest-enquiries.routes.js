/**
 * Guest Enquiries Sub-Router Facade
 * Delegates to backend/modules/guests/guests.routes.js for SRP compliance.
 */
const { guestEnquiriesRouter } = require('../../modules/guests/guests.routes');

module.exports = guestEnquiriesRouter;
