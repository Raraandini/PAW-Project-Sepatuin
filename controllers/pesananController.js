// Controller: request pesanan -> panggil pesananService -> kirim response JSON -> notifikasi admin
const pesananService = require('../services/pesananService');
const telegramService = require('../services/telegramService');
const AppError = require('../utils/appError');
const { sendError, handleError } = require('../utils/httpHelper');

// POST /api/pesanan
exports.createPesanan = async (req, res) => {
  try {
    const pesanan = await pesananService.buatPesanan(req.body, req.user);
    res.status(201).json({ status: 'ok', message: `Pesanan ${pesanan.kode} berhasil dibuat`, data: pesanan });

    // Dikirim setelah pesanan tersimpan, tanpa membuat pembeli menunggu Telegram
    telegramService.notifikasiPesananBaru(pesanan);
  } catch (err) {
    // AppError / error dari model pesanan sudah membawa statusCode & pesan yang aman
    if (err instanceof AppError || err.statusCode) {
      return sendError(res, err.statusCode, err.message);
    }
    handleError(res, err);
  }
};
