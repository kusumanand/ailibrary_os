const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const rolesController = require('./roles.controller');

/**
 * Permissions Router
 * Single Responsibility: Defines permissions catalog HTTP endpoints.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/', requirePermission('STAFF_VIEW'), (req, res) => rolesController.getPermissions(req, res));

module.exports = router;
