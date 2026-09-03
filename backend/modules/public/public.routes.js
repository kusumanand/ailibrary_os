const express = require('express');
const publicController = require('./public.controller');

/**
 * Public Router
 * Single Responsibility: Defines public unauthenticated discovery endpoints for library visitors.
 */
const router = express.Router();

router.get('/info', (req, res) => publicController.getInfo(req, res));
router.get('/dashboard', (req, res) => publicController.getDashboard(req, res));

// Catalog & Books
router.get('/books', (req, res) => publicController.getBooks(req, res));
router.get('/books/popular', (req, res) => publicController.getPopularBooks(req, res));
router.get('/books/new-arrivals', (req, res) => publicController.getNewArrivals(req, res));
router.get('/books/:id', (req, res) => publicController.getBookById(req, res));
router.get('/categories', (req, res) => publicController.getCategories(req, res));

// Information & Community
router.get('/events', (req, res) => publicController.getEvents(req, res));
router.get('/announcements', (req, res) => publicController.getAnnouncements(req, res));
router.get('/branches', (req, res) => publicController.getBranches(req, res));
router.get('/membership-plans', (req, res) => publicController.getMembershipPlans(req, res));
router.get('/faqs', (req, res) => publicController.getFaqs(req, res));

// Interactivity
router.post('/contact', (req, res) => publicController.submitContact(req, res));
router.post('/ai-assistant', (req, res) => publicController.askAiAssistant(req, res));
router.post('/ai-search', (req, res) => publicController.searchAi(req, res));

module.exports = router;
