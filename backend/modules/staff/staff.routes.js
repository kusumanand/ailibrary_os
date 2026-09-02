const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const staffController = require('./staff.controller');

const router = express.Router();
router.use(authenticate, requireTenant);

// Staff Dashboard & Analytics
router.get('/dashboard', requirePermission('STAFF_VIEW'), (req, res) => staffController.getDashboard(req, res));
router.get('/activity', requirePermission('STAFF_VIEW'), (req, res) => staffController.getActivity(req, res));
router.get('/export/csv', requirePermission('STAFF_VIEW'), (req, res) => staffController.exportCsv(req, res));

// Roles & Permissions Matrix
router.get('/roles-permissions', requirePermission('STAFF_VIEW'), (req, res) => staffController.getRolesPermissions(req, res));
router.put('/roles-permissions', requirePermission('STAFF_PERMISSION_MANAGE', 'STAFF_UPDATE', 'TENANT_SETTINGS_MANAGE'), (req, res) => staffController.updateRolesPermissions(req, res));
router.post('/roles-permissions/reset', requirePermission('STAFF_PERMISSION_MANAGE', 'STAFF_UPDATE', 'TENANT_SETTINGS_MANAGE'), (req, res) => staffController.resetRolesPermissions(req, res));

// Staff Invitations Lifecycle
router.get('/invitations', requirePermission('STAFF_VIEW'), (req, res) => staffController.listInvitations(req, res));
router.post('/invite', requirePermission('STAFF_CREATE'), (req, res) => staffController.inviteStaff(req, res));
router.post('/invitations/:id/resend', requirePermission('STAFF_CREATE'), (req, res) => staffController.resendInvitation(req, res));
router.post('/invitations/:id/revoke', requirePermission('STAFF_DELETE'), (req, res) => staffController.revokeInvitation(req, res));

// Staff Directory CRUD
router.get('/', requirePermission('STAFF_VIEW'), (req, res) => staffController.listStaff(req, res));
router.get('/:id', requirePermission('STAFF_VIEW'), (req, res) => staffController.getStaffDetails(req, res));
router.post('/', requirePermission('STAFF_CREATE'), (req, res) => staffController.createStaff(req, res));
router.put('/:id', requirePermission('STAFF_UPDATE'), (req, res) => staffController.updateStaff(req, res));
router.post('/:id/suspend', requirePermission('STAFF_SUSPEND'), (req, res) => staffController.suspendStaff(req, res));
router.delete('/:id', requirePermission('STAFF_DELETE'), (req, res) => staffController.deactivateStaff(req, res));

module.exports = router;
