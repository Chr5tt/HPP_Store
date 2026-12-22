'use strict';
const router = require('express').Router();
const c = require('../controllers/saleController');
const { optionalAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const owner = [optionalAuth, requireRole('user')];

router.post('/products/:id/sales', ...owner, c.create);
router.get('/sales', ...owner, c.list);
router.delete('/sales/:id', ...owner, c.remove);

module.exports = router;
