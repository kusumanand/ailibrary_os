/**
 * Kiosk Routes Facade
 * Delegates directly to modular architecture under backend/modules/kiosk/
 * Enforces strict Single Responsibility Principle (SRP)
 */
const kioskRouter = require('../modules/kiosk/kiosk.routes');

module.exports = kioskRouter;
