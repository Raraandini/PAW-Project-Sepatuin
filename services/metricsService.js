// Service: pencatatan metrik performa aplikasi di memori (latency p50/p95/p99, status HTTP, error 5xx, memory)
const MAX_SAMPLES = 10000;

let totalRequests = 0;
let error5xx = 0;
let statusCounts = {};
let durations = [];

/**
 * Menghitung nilai persentil (misal p50, p95, p99) dari kumpulan angka durasi dalam milidetik.
 * @param {number[]} nilai - Daftar durasi request dalam milidetik.
 * @param {number} persentil - Persentil yang ingin dihitung (0 sampai 100).
 * @returns {number} Nilai persentil dibulatkan hingga 2 angka desimal.
 */
function hitungPersentil(nilai, persentil) {
  if (!Array.isArray(nilai) || nilai.length === 0) return 0;
  const terurut = [...nilai].sort((a, b) => a - b);
  const index = Math.ceil((persentil / 100) * terurut.length) - 1;
  const hasil = terurut[Math.max(0, Math.min(index, terurut.length - 1))];
  return Math.round(hasil * 100) / 100;
}

/**
 * Mencatat hasil satu HTTP request ke dalam metrik performa server.
 * @param {Object} data - Informasi hasil request.
 * @param {number} data.statusCode - HTTP status code respons.
 * @param {number} data.durationMs - Lama pemrosesan request dalam milidetik.
 * @returns {void}
 */
function catatRequest({ statusCode, durationMs }) {
  totalRequests += 1;
  const kode = String(statusCode || 0);
  statusCounts[kode] = (statusCounts[kode] || 0) + 1;

  if (Number(statusCode) >= 500) {
    error5xx += 1;
  }

  if (Number.isFinite(durationMs) && durationMs >= 0) {
    if (durations.length >= MAX_SAMPLES) {
      durations.shift();
    }
    durations.push(durationMs);
  }
}

/**
 * Mengambil ringkasan metrik performa aplikasi saat ini termasuk persentil latensi dan penggunaan memori.
 * @returns {Object} Ringkasan metrik performa server.
 */
function ambilRingkasan() {
  const mem = process.memoryUsage();
  const toMb = (bytes) => Math.round((bytes / (1024 * 1024)) * 100) / 100;

  return {
    total_requests: totalRequests,
    error_5xx: error5xx,
    status_counts: { ...statusCounts },
    latency_ms: {
      p50: hitungPersentil(durations, 50),
      p95: hitungPersentil(durations, 95),
      p99: hitungPersentil(durations, 99),
    },
    memory_mb: {
      rss: toMb(mem.rss),
      heap_used: toMb(mem.heapUsed),
      heap_total: toMb(mem.heapTotal),
      external: toMb(mem.external),
    },
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Mengosongkan seluruh data metrik performa (digunakan pada pengujian otomatis).
 * @returns {void}
 */
function resetMetrics() {
  totalRequests = 0;
  error5xx = 0;
  statusCounts = {};
  durations = [];
}

module.exports = { hitungPersentil, catatRequest, ambilRingkasan, resetMetrics };
