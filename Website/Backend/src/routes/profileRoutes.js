'use strict';
const router = require('express').Router();
const c = require('../controllers/profileController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const auth = [optionalAuth, requireAuth];
const owner = [optionalAuth, requireRole('user')];

router.get('/profile', ...auth, c.getProfile);
router.put('/profile', ...auth, c.updateProfile);
router.get('/store', ...owner, c.getStore);
router.put('/store', ...owner, c.updateStore);
router.get('/settings', ...auth, c.getSettings);
router.put('/settings', ...auth, c.updateSettings);

module.exports = router;
