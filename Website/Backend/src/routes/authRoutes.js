'use strict';
const router = require('express').Router();
const c = require('../controllers/authController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');
const { limit, loginLimiter, registerLimiter, forgotLimiter } = require('../middleware/rateLimit');

router.post('/login', limit(loginLimiter, 'Terlalu banyak percobaan login. Coba lagi nanti.'), c.login);
router.post('/register', limit(registerLimiter, 'Terlalu banyak pendaftaran dari alamat ini. Coba lagi nanti.'), c.register);
router.post('/forgot-password', limit(forgotLimiter, 'Terlalu banyak permintaan reset password. Coba lagi nanti.'), c.forgotPassword);
router.post('/reset-password', limit(forgotLimiter, 'Terlalu banyak percobaan. Coba lagi nanti.'), c.resetPassword);
router.post('/logout', optionalAuth, requireAuth, c.logout);
router.get('/me', optionalAuth, requireAuth, c.me);
router.post('/change-password', optionalAuth, requireAuth, c.changePassword);

module.exports = router;
