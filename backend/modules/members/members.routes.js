const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const membersController = require('./members.controller');

const router = express.Router();
router.use(authenticate, requireTenant);

// Guard to prevent IDOR if a member accesses an :id parameter route
function enforceMemberSelfAccess(req, res, next) {
  if (req.user?.role === 'member' && req.params.id && req.params.id !== req.user.userId) {
    return res.status(403).json({ error: 'Access denied: Members can only access their own record' });
  }
  next();
}

// 1. Dashboard & Profile
router.get('/dashboard', requirePermission('MEMBER_VIEW'), (req, res) => membersController.getDashboard(req, res));
router.get('/me/profile', requirePermission('MY_PROFILE'), (req, res) => membersController.getMyProfile(req, res));
router.patch('/me/profile', requirePermission('MY_PROFILE'), (req, res) => membersController.updateMyProfile(req, res));
router.get('/export/csv', requirePermission('MEMBER_VIEW'), (req, res) => membersController.exportCsv(req, res));

// 2. Member Directory CRUD
router.get('/', requirePermission('MEMBER_VIEW'), (req, res) => membersController.listMembers(req, res));
router.get('/:id', enforceMemberSelfAccess, requirePermission('MEMBER_VIEW'), (req, res) => membersController.getMemberDetail(req, res));
router.post('/', requirePermission('MEMBER_CREATE'), requireFeature('MEMBER_MANAGEMENT'), (req, res) => membersController.registerMember(req, res));
router.put('/:id', enforceMemberSelfAccess, requirePermission('MEMBER_UPDATE'), (req, res) => membersController.updateMember(req, res));
router.delete('/:id', enforceMemberSelfAccess, requirePermission('MEMBER_DELETE'), (req, res) => membersController.deactivateMember(req, res));

// 3. Lifecycle & Cards
router.post('/:id/renew', requirePermission('MEMBER_UPDATE'), (req, res) => membersController.renewMembership(req, res));
router.post('/:id/suspend', requirePermission('MEMBER_UPDATE'), (req, res) => membersController.suspendMember(req, res));
router.post('/:id/activate', requirePermission('MEMBER_UPDATE'), (req, res) => membersController.activateMember(req, res));
router.post('/:id/card/replace', requirePermission('MEMBER_UPDATE'), (req, res) => membersController.replaceCard(req, res));
router.post('/:id/notes', requirePermission('MEMBER_UPDATE'), (req, res) => membersController.addNote(req, res));

// 4. Bulk Import & Wallet
router.post('/bulk-import', requirePermission('MEMBER_CREATE'), (req, res) => membersController.bulkImport(req, res));
router.post(['/:id/wallet', '/:id/wallet-deposit'], requirePermission('MEMBER_UPDATE', 'MEMBER_VIEW'), (req, res) => membersController.topupWallet(req, res));

// 5. Member Communications (Email & SMS)
router.get('/communications/history', requirePermission('MEMBER_VIEW'), (req, res) => membersController.getMemberCommunications(req, res));
router.post('/communicate/broadcast', requirePermission('MEMBER_UPDATE', 'MEMBER_VIEW'), (req, res) => membersController.sendBroadcastCommunication(req, res));
router.get('/:id/communications', requirePermission('MEMBER_VIEW'), (req, res) => membersController.getMemberCommunications(req, res));
router.post('/:id/communicate', requirePermission('MEMBER_UPDATE', 'MEMBER_VIEW'), (req, res) => membersController.sendMemberCommunication(req, res));

module.exports = router;

