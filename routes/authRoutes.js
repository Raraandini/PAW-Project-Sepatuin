const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Halaman View
router.get('/login', authController.showLogin);
router.get('/register', authController.showRegister);

// Endpoint API
router.post('/api/auth/register', authController.register);
router.post('/api/auth/login', authController.login);
router.post('/api/auth/logout', authController.logout);

module.exports = router;