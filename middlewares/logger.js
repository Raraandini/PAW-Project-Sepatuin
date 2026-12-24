// Middleware logger: mencatat method, path, status response, dan timestamp
// Log per fitur ditulis ke folder logs/ di root proyek
const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '../logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

const LOG_TARGETS = [
  { prefix: '/api/komentar', file: 'logKomentar.txt', label: 'Komentar' },
  { prefix: '/api/chat', file: 'logChat.txt', label: 'Chat' },
  { prefix: '/api/produk', file: 'logProduk.txt', label: 'Produk' },
  { prefix: '/api/status', file: 'logStatus.txt', label: 'Status' },
];

module.exports = function logger(req, res, next) {
  // Status baru diketahui setelah response selesai dikirim
  res.on('finish', () => {
    const waktu = new Date().toISOString();
    console.log(`[${waktu}] ${req.method} ${req.originalUrl} ${res.statusCode}`);

    const target = LOG_TARGETS.find((item) => req.originalUrl.startsWith(item.prefix));
    if (target) {
      const logLine = `[${waktu}] ${req.method} ${req.originalUrl} "${target.label} response: ${res.statusCode}"\n`;
      fs.appendFile(path.join(LOG_DIR, target.file), logLine, (err) => {
        if (err) {
          console.error(`Gagal menulis log ke ${target.file}:`, err.message);
        }
      });
    }
  });
  next();
};
