// Routes: endpoint API (mengarahkan URL ke controller)
const express = require('express');
const router = express.Router();
const sanitizeBody = require('../middlewares/sanitizeBody');
const statusController = require('../controllers/statusController');
const monitoringController = require('../controllers/monitoringController');
const produkController = require('../controllers/produkController');
const komentarController = require('../controllers/komentarController');
const pesananController = require('../controllers/pesananController');
const { requireAuth, requireAdmin } = require('../middlewares/authMiddleware');

// Semua request body dibersihkan lebih dulu
router.use(sanitizeBody);

// CRUD produk hanya boleh diakses Admin yang sedang login
router.post('/produk', requireAuth, requireAdmin, produkController.createProduk);
router.put('/produk/:id', requireAuth, requireAdmin, produkController.updateProduk);
router.delete('/produk/:id', requireAuth, requireAdmin, produkController.deleteProduk);

router.get('/status', statusController.getStatus);
router.get('/metrics', monitoringController.getMetrics);

router.get('/produk', produkController.getAllProduk);
router.get('/produk/search', produkController.searchProduk);
router.get('/produk/:id', produkController.getProdukById);
// Komentar per produk
router.get('/produk/:id/komentar', komentarController.getKomentarByProduk);
// Komentar & rating hanya boleh dikirim oleh akun yang sedang login
router.post('/produk/:id/komentar', requireAuth, komentarController.createKomentar);
// Hapus komentar wajib login. Admin atau pemilik dicek di controller
router.delete('/komentar/:id', requireAuth, komentarController.deleteKomentar);
// Pesanan hanya boleh dibuat oleh akun yang sedang login
router.post('/pesanan', requireAuth, pesananController.createPesanan);

module.exports = router;