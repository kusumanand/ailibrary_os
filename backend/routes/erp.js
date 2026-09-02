/**
 * ERP & Procurement Routes Facade
 * Delegates directly to modular architecture under backend/modules/erp/
 * Enforces strict Single Responsibility Principle (SRP)
 */
const erpRouter = require('../modules/erp/erp.routes');

module.exports = erpRouter;
