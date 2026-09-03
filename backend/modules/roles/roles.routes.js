const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const rolesController = require('./roles.controller');

/**
 * Roles Router
 * Single Responsibility: Defines role management HTTP endpoints and permissions.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/', requirePermission('STAFF_VIEW'), (req, res) => rolesController.listRoles(req, res));
router.get('/:id', requirePermission('STAFF_VIEW'), (req, res) => rolesController.getRole(req, res));
router.put('/:id/permissions', requirePermission('STAFF_PERMISSION_MANAGE'), (req, res) => rolesController.updateRolePermissions(req, res));
router.delete('/:id', requirePermission('STAFF_PERMISSION_MANAGE'), (req, res) => rolesController.resetRolePermissions(req, res));

module.exports = router;
