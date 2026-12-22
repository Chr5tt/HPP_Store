'use strict';
const router = require('express').Router();
const c = require('../controllers/productController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const auth = [optionalAuth, requireAuth];
const owner = [optionalAuth, requireRole('user')];
const ownerOrAdmin = [optionalAuth, requireRole('user', 'admin')];

router.get('/products', ...auth, c.list);
router.get('/products/:id', ...auth, c.detail);
router.post('/products', ...owner, c.create);
router.put('/products/:id', ...ownerOrAdmin, c.update);
router.delete('/products/:id', ...ownerOrAdmin, c.remove);
router.post('/products/:id/stock', ...owner, c.addStock);
router.post('/hpp/calculate', ...auth, c.calculateOnly);

module.exports = router;
