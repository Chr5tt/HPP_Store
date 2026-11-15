'use strict';
const router = require('express').Router();
const c = require('../controllers/categoryController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, requireAuth, c.list);

module.exports = router;
