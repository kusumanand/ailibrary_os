const express = require('express');
const { authenticate, requireTenant } = require('../../middleware/rbac');
const reservationsController = require('./reservations.controller');

/**
 * Reservations Router
 * Single Responsibility: Defines reservation HTTP routes and attaches tenant authentication.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.post('/', (req, res) => reservationsController.createReservation(req, res));
router.get('/', (req, res) => reservationsController.listReservations(req, res));
router.patch('/:id', (req, res) => reservationsController.updateReservation(req, res));
router.delete('/:id', (req, res) => reservationsController.cancelReservation(req, res));
router.post('/:id/approve', (req, res) => reservationsController.approveReservation(req, res));
router.post('/:id/reject', (req, res) => reservationsController.rejectReservation(req, res));
router.post('/:id/ready', (req, res) => reservationsController.readyReservation(req, res));
router.post('/:id/fulfill', (req, res) => reservationsController.fulfillReservation(req, res));
router.post('/:id/notify', (req, res) => reservationsController.notifyReservation(req, res));

module.exports = router;
