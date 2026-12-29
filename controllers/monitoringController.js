// Controller: endpoint monitoring kesehatan, kesiapan database, dan metrik performa aplikasi
const sequelize = require('../config/db');
const metricsService = require('../services/metricsService');

/**
 * Memeriksa apakah proses aplikasi masih berjalan dan dapat merespons request (GET /health).
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {void}
 */
exports.getHealth = (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Sepatuin',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

/**
 * Memeriksa kesiapan aplikasi dan koneksi database MySQL (GET /ready).
 * Mengembalikan 200 jika siap, atau 503 jika database tidak dapat dihubungi.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {Promise<void>}
 */
exports.getReady = async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'not_ready',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Menampilkan ringkasan metrik performa aplikasi (GET /api/metrics).
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {void}
 */
exports.getMetrics = (req, res) => {
  res.status(200).json(metricsService.ambilRingkasan());
};
