// Middleware: validasi dasar input chat dari client
const MAX_MESSAGE_LENGTH = 500;

module.exports = function validateChatInput(req, res, next) {
  const { message } = req.body || {};

  if (typeof message !== 'string') {
    return res.status(400).json({
      status: 'error',
      message: 'Field "message" wajib berupa teks.',
    });
  }

  const trimmed = message.trim();
  if (trimmed.length === 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Pesan tidak boleh kosong.',
    });
  }

  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({
      status: 'error',
      message: `Pesan terlalu panjang (maksimal ${MAX_MESSAGE_LENGTH} karakter).`,
    });
  }

  // Simpan pesan yang sudah dibersihkan untuk dipakai controller
  req.cleanMessage = trimmed;
  next();
};
