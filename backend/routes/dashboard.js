const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { dashboardFor } = require('../features/dashboard/dashboard.service');
const { activityRange, page, limit } = require('../features/dashboard/dashboard.validators');
const router = express.Router();
router.use(authenticate, requireTenant);
router.get('/', async (req,res) => { try { const role=req.user.role; if (role === 'super_admin') return res.json(await dashboardFor(req.user, '30d', 1, 10)); if (role === 'member') return res.json(await dashboardFor(req.user, '30d', 1, 10)); if (!['tenant_admin','librarian','assistant_librarian'].includes(role)) return res.status(403).json({error:'Dashboard access is not available for this role'}); res.json(await dashboardFor(req.user, activityRange(req.query.range), page(req.query.page), limit(req.query.limit))); } catch (err) { console.error('Dashboard error:',err); res.status(500).json({error:'Unable to load dashboard information'}); }});
router.get('/ai-insights', requirePermission('AI_INSIGHTS_VIEW'), requireFeature('AI_ENGINE'), async (req,res) => { try { const data=await dashboardFor(req.user,'30d',1,10); res.json(data.aiInsights || {highDemandCategories:[],potentialDeadStock:[]}); } catch { res.status(500).json({error:'Unable to load AI insights'}); }});
module.exports = router;
