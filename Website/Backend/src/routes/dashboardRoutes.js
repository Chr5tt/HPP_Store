'use strict';
const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { optionalAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

router.get('/', optionalAuth, requireRole('user'), c.summary);
router.get('/overview', optionalAuth, requireRole('user'), c.overview);

module.exports = router;
