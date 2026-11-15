'use strict';
const router = require('express').Router();
const c = require('../controllers/productController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const auth = [optionalAuth, requireAuth];
const owner = [optionalAuth, requireRole('user')];

router.get('/products', ...auth, c.list);
router.get('/products/:id', ...auth, c.detail);
router.post('/products', ...owner, c.create);
router.put('/products/:id', ...owner, c.update);
router.delete('/products/:id', ...owner, c.remove);
router.post('/hpp/calculate', ...auth, c.calculateOnly);

module.exports = router;
