'use strict';
const router = require('express').Router();
const c = require('../controllers/notificationController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');

const auth = [optionalAuth, requireAuth];

router.get('/', ...auth, c.list);
router.post('/read-all', ...auth, c.readAll);
router.post('/:id/read', ...auth, c.readOne);
router.delete('/:id', ...auth, c.remove);

module.exports = router;
