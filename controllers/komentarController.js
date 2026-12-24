// Controller: request komentar -> panggil komentarService -> kirim response JSON
const komentarService = require('../services/komentarService');
const telegramService = require('../services/telegramService');
const AppError = require('../utils/appError');
const { parseId, sendError, handleError } = require('../utils/httpHelper');

// GET /api/produk/:id/komentar
exports.getKomentarByProduk = async (req, res) => {
  try {
    const produkId = parseId(req.params.id);
    if (produkId === null) {
      return sendError(res, 400, 'ID harus berupa angka');
    }

    const items = await komentarService.daftarKomentar(produkId);
    res.json(items);
  } catch (err) {
    if (err instanceof AppError) return sendError(res, err.statusCode, err.message);
    handleError(res, err);
  }
};

// POST /api/produk/:id/komentar
exports.createKomentar = async (req, res) => {
  try {
    const produkId = parseId(req.params.id);
    if (produkId === null) {
      return sendError(res, 400, 'ID harus berupa angka');
    }

    const item = await komentarService.tambahKomentar(produkId, req.body, req.user);
    res.status(201).json({ status: 'ok', message: 'Komentar berhasil ditambahkan', data: item });

    // Dikirim setelah komentar tersimpan, tanpa membuat pengguna menunggu Telegram
    telegramService.notifikasiKomentarBaru(item);
  } catch (err) {
    if (err instanceof AppError) return sendError(res, err.statusCode, err.message);
    handleError(res, err);
  }
};

// DELETE /api/komentar/:id
exports.deleteKomentar = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return sendError(res, 400, 'ID harus berupa angka');
    }

    await komentarService.hapusKomentar(id, req.user);
    res.json({ status: 'ok', message: 'Komentar berhasil dihapus' });
  } catch (err) {
    if (err instanceof AppError) return sendError(res, err.statusCode, err.message);
    handleError(res, err);
  }
};
