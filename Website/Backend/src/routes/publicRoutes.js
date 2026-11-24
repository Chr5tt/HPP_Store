'use strict';
const router = require('express').Router();
const c = require('../controllers/publicController');

router.get('/health', c.health);
router.get('/public/config', c.config);

module.exports = router;
