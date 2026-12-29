// Middleware logger & request tracing:
// - Menetapkan X-Request-Id unik pada tiap request & response
// - Mengukur durasi request dan mencatat metrik performa
// - Mencetak log terstruktur JSON (tanpa data sensitif) dan log per fitur ke folder logs/
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const metricsService = require('../services/metricsService');

const LOG_DIR = path.join(__dirname, '../logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

const LOG_TARGETS = [
  { prefix: '/api/komentar', file: 'logKomentar.txt', label: 'Komentar' },
  { prefix: '/api/chat', file: 'logChat.txt', label: 'Chat' },
  { prefix: '/api/produk', file: 'logProduk.txt', label: 'Produk' },
  { prefix: '/api/status', file: 'logStatus.txt', label: 'Status' },
];

/**
 * Membuat atau meneruskan identitas request (X-Request-Id) yang aman.
 * @param {import('express').Request} req - Objek request Express.
 * @returns {string} Nilai request ID unik.
 */
function buatRequestId(req) {
  const dariHeader = req.headers?.['x-request-id'];
  if (typeof dariHeader === 'string' && /^[\w-]{1,64}$/.test(dariHeader.trim())) {
    return dariHeader.trim();
  }
  return `req-${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Middleware Express untuk pencatatan request JSON, X-Request-Id, durasi, dan metrik performa.
 * Tidak mencatat body, query sensitif, password, token, atau API key.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @param {import('express').NextFunction} next - Fungsi lanjut ke middleware berikutnya.
 * @returns {void}
 */
module.exports = function logger(req, res, next) {
  const mulai = process.hrtime.bigint();
  const requestId = buatRequestId(req);
  req.requestId = requestId;
  if (typeof res.setHeader === 'function') {
    res.setHeader('X-Request-Id', requestId);
  }

  // Status & durasi baru diketahui setelah response selesai dikirim
  res.on('finish', () => {
    const durasiMs = Math.round((Number(process.hrtime.bigint() - mulai) / 1e6) * 100) / 100;
    const waktu = new Date().toISOString();
    const cleanPath = String(req.originalUrl || '/').split('?')[0];

    metricsService.catatRequest({ statusCode: res.statusCode, durationMs: durasiMs });

    const entry = {
      timestamp: waktu,
      request_id: requestId,
      method: req.method,
      path: cleanPath,
      status: res.statusCode,
      response_time_ms: durasiMs,
    };
    console.log(JSON.stringify(entry));

    const target = LOG_TARGETS.find((item) => String(req.originalUrl || '').startsWith(item.prefix));
    if (target) {
      const logLine = `[${waktu}] [${requestId}] ${req.method} ${cleanPath} "${target.label} response: ${res.statusCode}" (${durasiMs}ms)\n`;
      fs.appendFile(path.join(LOG_DIR, target.file), logLine, (err) => {
        if (err) {
          console.error(`Gagal menulis log ke ${target.file}:`, err.message);
        }
      });
    }
  });
  next();
};
