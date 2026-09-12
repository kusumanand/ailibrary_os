const shelvesService = require('./shelves.service');
const { shelfCreateSchema, shelfUpdateSchema, moveCopySchema } = require('./shelves.schemas');

/**
 * Shelves Controller
 * Single Responsibility: Request schema parsing, parameter extraction, and HTTP status code dispatch.
 */
class ShelvesController {
  async listShelves(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const shelves = await shelvesService.listShelves(req.tenantId, { ...req.query, branchId });
      res.json(shelves);
    } catch (err) {
      console.error('List shelves error:', err);
      res.status(500).json({ error: 'Internal server error while fetching shelves' });
    }
  }

  async getHierarchy(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const hierarchy = await shelvesService.getHierarchy(req.tenantId, branchId);
      res.json(hierarchy);
    } catch (err) {
      console.error('Get shelf hierarchy error:', err);
      res.status(500).json({ error: 'Internal server error building location hierarchy' });
    }
  }

  async createShelf(req, res) {
    const parsed = shelfCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Invalid input',
        details: parsed.error.flatten().fieldErrors
      });
    }

    try {
      const shelfData = { ...parsed.data };
      if (!shelfData.branchId && req.branchId) {
        shelfData.branchId = req.branchId;
      }

      const result = await shelvesService.createShelf({
        tenantId: req.tenantId,
        userId: req.user.userId,
        data: shelfData,
        ipAddress: req.ip
      });

      if (result.error === 'DUPLICATE_SHELF_CODE') {
        return res.status(409).json({ code: 'DUPLICATE_SHELF_CODE', error: result.message });
      }
      if (result.error === 'BRANCH_NOT_FOUND') {
        return res.status(404).json({ error: 'Branch not found' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create shelf error:', err);
      res.status(500).json({ error: 'Internal server error while creating shelf' });
    }
  }

  async getShelfById(req, res) {
    try {
      const shelf = await shelvesService.getShelfById(req.tenantId, req.params.id);
      if (!shelf) {
        return res.status(404).json({ error: 'Shelf not found' });
      }
      res.json(shelf);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Shelf not found' });
      console.error('Get shelf error:', err);
      res.status(500).json({ error: 'Internal server error fetching shelf details' });
    }
  }

  async updateShelf(req, res) {
    const parsed = shelfUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Invalid input',
        details: parsed.error.flatten().fieldErrors
      });
    }

    try {
      const result = await shelvesService.updateShelf({
        tenantId: req.tenantId,
        userId: req.user.userId,
        shelfId: req.params.id,
        data: parsed.data,
        ipAddress: req.ip
      });

      if (result.error === 'DUPLICATE_SHELF_CODE') {
        return res.status(409).json({ code: 'DUPLICATE_SHELF_CODE', error: result.message });
      }
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Shelf not found' });
      }

      res.json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Shelf not found' });
      console.error('Update shelf error:', err);
      res.status(500).json({ error: 'Internal server error while updating shelf' });
    }
  }

  async deactivateShelf(req, res) {
    try {
      const result = await shelvesService.deactivateShelf({
        tenantId: req.tenantId,
        userId: req.user.userId,
        shelfId: req.params.id,
        ipAddress: req.ip
      });

      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Shelf not found' });
      }

      res.json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Shelf not found' });
      console.error('Deactivate shelf error:', err);
      res.status(500).json({ error: 'Internal server error while deactivating shelf' });
    }
  }

  async moveCopy(req, res) {
    const parsed = moveCopySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Invalid input',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const { copyId, targetShelfId } = parsed.data;

    try {
      const result = await shelvesService.moveCopy({
        tenantId: req.tenantId,
        userId: req.user.userId,
        copyId,
        targetShelfId,
        ipAddress: req.ip
      });

      if (result.error === 'COPY_NOT_FOUND') {
        return res.status(404).json({ error: 'Physical copy not found' });
      }
      if (result.error === 'SHELF_NOT_FOUND') {
        return res.status(404).json({ error: 'Target shelf not found' });
      }
      if (result.error === 'CROSS_BRANCH_SHELF_MISMATCH') {
        return res.status(400).json({ code: 'CROSS_BRANCH_SHELF_MISMATCH', error: result.message });
      }
      if (result.error === 'SHELF_INACTIVE') {
        return res.status(400).json({ error: result.message });
      }
      if (result.error === 'SHELF_FULL') {
        return res.status(409).json({ code: 'SHELF_FULL', error: result.message });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Move copy error:', err);
      res.status(500).json({ error: 'Internal server error while moving copy to new shelf' });
    }
  }
}

module.exports = new ShelvesController();
