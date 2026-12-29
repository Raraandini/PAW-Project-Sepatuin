// Routes: halaman frontend
const express = require('express');
const router = express.Router();
const halamanController = require('../controllers/halamanController');
const monitoringController = require('../controllers/monitoringController');

router.get('/health', monitoringController.getHealth);
router.get('/ready', monitoringController.getReady);
router.get('/', halamanController.beranda);
router.get('/info-jurnal', halamanController.infoJurnal);

module.exports = router;
