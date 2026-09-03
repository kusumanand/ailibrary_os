const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const membershipPlansController = require('./membership-plans.controller');

/**
 * Membership Plans Router
 * Single Responsibility: Defines membership plan endpoints with RBAC checks.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => membershipPlansController.listPlans(req, res));
router.get('/:id', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => membershipPlansController.getPlan(req, res));
router.post('/', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => membershipPlansController.createPlan(req, res));
router.put('/:id', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => membershipPlansController.updatePlan(req, res));
router.delete('/:id', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => membershipPlansController.deletePlan(req, res));

module.exports = router;
