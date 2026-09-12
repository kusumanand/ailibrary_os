const pool = require('../../db/pool');
const shelvesRepository = require('./shelves.repository');
const { logAction } = require('../../utils/audit');

/**
 * Shelves Service
 * Single Responsibility: Business logic, capacity constraints, location hierarchy aggregation, and audit logs.
 */
class ShelvesService {
  async listShelves(tenantId, query = {}) {
    const {
      search,
      q,
      branchId,
      floor,
      section,
      rackNumber,
      status: statusFilter,
      availability: availabilityFilter
    } = query;

    const rows = await shelvesRepository.listShelves(tenantId, {
      search: (search || q || '').trim(),
      branchId: (branchId || '').trim(),
      floor: (floor || '').trim(),
      section: (section || '').trim(),
      rackNumber: (rackNumber || '').trim(),
      statusFilter: (statusFilter || '').trim()
    });

    const formatted = rows.map((row) => {
      const occupied = parseInt(row.occupiedCopies, 10) || 0;
      const capacity = row.capacity || 100;
      const availableSpace = Math.max(capacity - occupied, 0);
      const occupancyPercent = Math.min(Math.round((occupied / capacity) * 100), 100);

      let computedStatus = row.status;
      if (occupied >= capacity) computedStatus = 'full';

      return {
        id: row.id,
        name: row.name,
        code: row.code,
        floor: row.floor,
        section: row.section,
        rackNumber: row.rackNumber,
        capacity,
        occupiedCopies: occupied,
        availableSpace,
        occupancyPercent,
        status: computedStatus,
        description: row.description,
        createdAt: row.createdAt,
        branchId: row.branchId,
        branchName: row.branchName,
        branchCode: row.branchCode
      };
    });

    let filtered = formatted;
    if (availabilityFilter === 'full') {
      filtered = formatted.filter((s) => s.availableSpace === 0 || s.status === 'full');
    }
    if (availabilityFilter === 'available') {
      filtered = formatted.filter((s) => s.availableSpace > 0 && s.status === 'active');
    }
    if (availabilityFilter === 'almost_full') {
      filtered = formatted.filter((s) => s.occupancyPercent >= 80 && s.availableSpace > 0);
    }
    if (availabilityFilter === 'empty') {
      filtered = formatted.filter((s) => s.occupiedCopies === 0);
    }

    return filtered;
  }

  async getHierarchy(tenantId, branchId = null) {
    const [branches, shelves] = await Promise.all([
      shelvesRepository.getBranchesForHierarchy(tenantId),
      shelvesRepository.getShelvesForHierarchy(tenantId, branchId)
    ]);

    return branches.map((branch) => {
      const branchShelves = shelves.filter((s) => s.branchId === branch.id);

      const floorsMap = {};
      branchShelves.forEach((s) => {
        const f = s.floor || 'Ground Floor';
        const sec = s.section || 'General';
        const r = s.rackNumber || 'R-01';

        if (!floorsMap[f]) floorsMap[f] = {};
        if (!floorsMap[f][sec]) floorsMap[f][sec] = {};
        if (!floorsMap[f][sec][r]) floorsMap[f][sec][r] = [];

        const occupied = parseInt(s.occupied, 10) || 0;
        const availableSpace = Math.max(s.capacity - occupied, 0);

        floorsMap[f][sec][r].push({
          id: s.id,
          name: s.name,
          code: s.code,
          capacity: s.capacity,
          occupied,
          availableSpace,
          isFull: availableSpace === 0 || s.status === 'full',
          label: `${s.name} (${s.code}) — ${availableSpace} available`
        });
      });

      return {
        id: branch.id,
        name: branch.name,
        code: branch.code,
        floors: Object.keys(floorsMap).map((fName) => ({
          name: fName,
          sections: Object.keys(floorsMap[fName]).map((sName) => ({
            name: sName,
            racks: Object.keys(floorsMap[fName][sName]).map((rName) => ({
              number: rName,
              shelves: floorsMap[fName][sName][rName]
            }))
          }))
        }))
      };
    });
  }

  async createShelf({ tenantId, userId, data, ipAddress }) {
    let { branchId, code, name, capacity } = data;

    if (!branchId) {
      const bRes = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
      branchId = bRes.rows[0]?.id;
    }

    if (!code) {
      code = `SH-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    data = { ...data, branchId, code };

    const codeExists = await shelvesRepository.checkShelfCodeExists(tenantId, code);
    if (codeExists) {
      return {
        error: 'DUPLICATE_SHELF_CODE',
        message: `Shelf code ${code} already exists in your library.`
      };
    }

    const branchExists = await shelvesRepository.verifyBranchExists(tenantId, branchId);
    if (!branchExists) {
      return { error: 'BRANCH_NOT_FOUND' };
    }

    const shelf = await shelvesRepository.insertShelf(tenantId, data);

    await logAction({
      tenantId,
      userId,
      action: 'SHELF_CREATE',
      resourceType: 'shelves',
      resourceId: shelf.id,
      details: { name: shelf.name, code: shelf.code, capacity: shelf.capacity },
      ipAddress
    });

    return {
      data: {
        ...shelf,
        occupiedCopies: 0,
        availableSpace: shelf.capacity,
        occupancyPercent: 0
      }
    };
  }

  async getShelfById(tenantId, shelfId) {
    const shelf = await shelvesRepository.getShelfById(tenantId, shelfId);
    if (!shelf) return null;

    const copies = await shelvesRepository.getShelfCopies(tenantId, shelfId);
    const occupiedCopies = copies.length;
    const availableSpace = Math.max(shelf.capacity - occupiedCopies, 0);
    const occupancyPercent = Math.min(Math.round((occupiedCopies / shelf.capacity) * 100), 100);

    return {
      ...shelf,
      occupiedCopies,
      availableSpace,
      occupancyPercent,
      copies
    };
  }

  async updateShelf({ tenantId, userId, shelfId, data, ipAddress }) {
    const { code, name, capacity, status } = data;

    if (code) {
      const codeExists = await shelvesRepository.checkShelfCodeExists(tenantId, code, shelfId);
      if (codeExists) {
        return {
          error: 'DUPLICATE_SHELF_CODE',
          message: `Shelf code ${code} is already assigned to another shelf.`
        };
      }
    }

    const updated = await shelvesRepository.updateShelf(tenantId, shelfId, data);
    if (!updated) {
      return { error: 'NOT_FOUND' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'SHELF_UPDATE',
      resourceType: 'shelves',
      resourceId: shelfId,
      details: { name, code, capacity, status },
      ipAddress
    });

    return { data: updated };
  }

  async deactivateShelf({ tenantId, userId, shelfId, ipAddress }) {
    const result = await shelvesRepository.deactivateShelf(tenantId, shelfId);
    if (!result) {
      return { error: 'NOT_FOUND' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'SHELF_DEACTIVATE',
      resourceType: 'shelves',
      resourceId: shelfId,
      details: {},
      ipAddress
    });

    return { data: { id: shelfId, status: 'inactive' } };
  }

  async moveCopy({ tenantId, userId, copyId, targetShelfId, ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const copy = await shelvesRepository.findCopyById(tenantId, copyId, client);
      if (!copy) {
        await client.query('ROLLBACK');
        return { error: 'COPY_NOT_FOUND' };
      }

      const targetShelf = await shelvesRepository.findShelfWithOccupancy(tenantId, targetShelfId, client);
      if (!targetShelf) {
        await client.query('ROLLBACK');
        return { error: 'SHELF_NOT_FOUND' };
      }

      if (copy.branch_id && copy.branch_id !== targetShelf.branch_id) {
        await client.query('ROLLBACK');
        return {
          error: 'CROSS_BRANCH_SHELF_MISMATCH',
          message: 'Cannot place a book copy onto a shelf belonging to a different branch. Initiate an inter-branch transfer first.'
        };
      }

      if (targetShelf.status === 'inactive') {
        await client.query('ROLLBACK');
        return {
          error: 'SHELF_INACTIVE',
          message: 'Target shelf is currently inactive and cannot accept book copies.'
        };
      }

      const occupied = parseInt(targetShelf.occupied, 10) || 0;
      if (occupied >= targetShelf.capacity && copy.shelf_id !== targetShelfId) {
        await client.query('ROLLBACK');
        return {
          error: 'SHELF_FULL',
          message: `Shelf ${targetShelf.name} (${targetShelf.code}) has reached its full capacity of ${targetShelf.capacity} copies.`
        };
      }

      const rackStr = `${targetShelf.floor} / Rack ${targetShelf.rack_number} / Shelf ${targetShelf.code}`;

      await shelvesRepository.updateCopyShelf(tenantId, copyId, targetShelfId, targetShelf.branch_id, client);

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'LOCATION_MOVE',
        resourceType: 'book_copies',
        resourceId: copyId,
        details: { targetShelfId, shelfCode: targetShelf.code, branchId: targetShelf.branch_id },
        ipAddress
      });

      return {
        data: {
          copyId,
          shelfId: targetShelfId,
          shelfName: targetShelf.name,
          shelfCode: targetShelf.code,
          rack: rackStr
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new ShelvesService();
