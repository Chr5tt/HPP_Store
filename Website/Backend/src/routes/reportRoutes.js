'use strict';
const router = require('express').Router();
const c = require('../controllers/reportController');
const { optionalAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const owner = [optionalAuth, requireRole('user', 'admin')]; // user: laporannya sendiri; admin: semua pengguna atau satu pengguna (?user_id=)

router.get('/summary', ...owner, c.summary);
router.get('/export', ...owner, c.exportReport);

module.exports = router;
