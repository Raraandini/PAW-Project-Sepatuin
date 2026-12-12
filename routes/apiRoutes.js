// Routes: endpoint API (mengarahkan URL ke controller)
const express = require('express');
const router = express.Router();
const sanitizeBody = require('../middlewares/sanitizeBody');
const statusController = require('../controllers/statusController');
const produkController = require('../controllers/produkController');
const komentarController = require('../controllers/komentarController');
const { requireAuth, requireAdmin } = require('../middlewares/authMiddleware');

// Contoh pemasangan pada route produk:
router.post('/produk', requireAuth, requireAdmin, produkController.createProduk);
router.put('/produk/:id', requireAuth, requireAdmin, produkController.updateProduk);
router.delete('/produk/:id', requireAuth, requireAdmin, produkController.deleteProduk);

router.use(sanitizeBody);

router.get('/status', statusController.getStatus);

router.get('/produk', produkController.getAllProduk);
router.get('/produk/search', produkController.searchProduk);
router.get('/produk/:id', produkController.getProdukById);
router.post('/produk', produkController.createProduk);
router.put('/produk/:id', produkController.updateProduk);
router.delete('/produk/:id', produkController.deleteProduk);
// Komentar per produk
router.get('/produk/:id/komentar', komentarController.getKomentarByProduk);
router.post('/produk/:id/komentar', komentarController.createKomentar);
router.delete('/komentar/:id', komentarController.deleteKomentar);

module.exports = router;