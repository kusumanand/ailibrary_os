const express = require('express');
const { authenticate, requireTenant } = require('../../middleware/rbac');
const controller = require('./kiosk.controller');

const router = express.Router();

// Optional Auth for Session Start / Public Kiosk Catalog Search, Protected Auth for Tenant Operations
router.use((req, res, next) => {
  if (req.headers.authorization) {
    return authenticate(req, res, () => {
      requireTenant(req, res, next);
    });
  }
  next();
});

// 1. POST /session/start — Initialize or lookup kiosk session
router.post('/session/start', (req, res) => controller.startSession(req, res));

// 2. POST /member/identify — Member Identification & Eligibility Check
router.post('/member/identify', (req, res) => controller.identifyMember(req, res));

// 3. POST /barcode/scan — Barcode Scanner Lookup with Full Location Path
router.post('/barcode/scan', (req, res) => controller.scanBarcode(req, res));

// 4. POST /issue — Confirm Multi-Book Issue Transaction
router.post('/issue', (req, res) => controller.issueBooks(req, res));

// 5. POST /return — Confirm Multi-Book Return Transaction
router.post('/return', (req, res) => controller.returnBooks(req, res));

// 6. POST /renew — Self-Service Renewal
router.post('/renew', (req, res) => controller.renewBook(req, res));

// 7. GET /member/loans — Fetch member's current active loans
router.get('/member/loans', (req, res) => controller.getMemberLoans(req, res));

// 8. GET /catalog/search — Kiosk Search Catalog
router.get('/catalog/search', (req, res) => controller.searchCatalog(req, res));

// 9. POST /staff-override — Staff Authentication to Override Kiosk
router.post('/staff-override', (req, res) => controller.staffOverride(req, res));

module.exports = router;
