const express = require('express');
const router = express.Router();
const proctorController = require('../controllers/proctorController');

// Test API Route
router.get('/status', proctorController.getStatus);

// Auth Routes
router.post('/auth/register', proctorController.register);
router.post('/auth/login', proctorController.login);

// Audit & Proctoring Routes
router.post('/audit/logs', proctorController.logViolation);
router.get('/audit/history', proctorController.getSessionData);

module.exports = router;
