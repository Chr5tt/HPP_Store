'use strict';
const router = require('express').Router();
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');
const { stream } = require('../lib/realtime');

router.get('/events', optionalAuth, requireAuth, stream);

module.exports = router;
