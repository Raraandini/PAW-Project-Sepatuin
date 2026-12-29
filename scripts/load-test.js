// Script uji beban (Load Testing) melalui HTTP ke server aplikasi yang sedang berjalan.
// Jalankan: npm run test:load
// Opsi CLI / ENV:
//   --target=http://localhost:3000  (atau LOAD_TARGET)
//   --requests=200                  (atau LOAD_REQUESTS)
//   --concurrency=20                (atau LOAD_CONCURRENCY)
//   --timeout=5000                  (atau LOAD_TIMEOUT_MS)
//   --endpoints=/health,/,/ready,/api/produk  (atau LOAD_ENDPOINTS)

const { hitungPersentil } = require('../services/metricsService');

/**
 * Membaca argumen baris perintah berformat --key=value.
 * @param {string[]} argv - Daftar argumen CLI (process.argv.slice(2)).
 * @returns {Object<string, string>} Pasangan key-value argumen.
 */
function parseArgs(argv) {
  const hasil = {};
  for (const arg of argv) {
    if (!arg.startsWith('--')) continue;
    const eqIndex = arg.indexOf('=');
    if (eqIndex === -1) {
      hasil[arg.slice(2)] = 'true';
    } else {
      hasil[arg.slice(2, eqIndex)] = arg.slice(eqIndex + 1);
    }
  }
  return hasil;
}

/**
 * Menjalankan load testing terhadap satu endpoint dengan jumlah request dan concurrency tertentu.
 * @param {Object} opsi - Konfigurasi pengujian satu endpoint.
 * @param {string} opsi.target - Base URL server (misal http://localhost:3000).
 * @param {string} opsi.endpoint - Path endpoint (misal /health).
 * @param {number} opsi.totalRequests - Jumlah total request yang dikirim.
 * @param {number} opsi.concurrency - Jumlah worker paralel.
 * @param {number} opsi.timeoutMs - Batas waktu tunggu per request dalam ms.
 * @returns {Promise<Object>} Ringkasan hasil pengujian endpoint.
 */
async function ujiEndpoint({ target, endpoint, totalRequests, concurrency, timeoutMs }) {
  const url = `${target.replace(/\/$/, '')}${endpoint}`;
  const durations = [];
  const statusCounts = {};
  let success2xx = 0;
  let error4xx = 0;
  let error5xx = 0;
  let timeoutCount = 0;
  let networkErrorCount = 0;
  let selesai = 0;

  const mulaiTotal = performance.now();

  async function worker() {
    while (true) {
      const idx = selesai;
      if (idx >= totalRequests) break;
      selesai += 1;

      const mulai = performance.now();
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
        await res.arrayBuffer(); // pastikan seluruh body selesai diterima
        const durasi = performance.now() - mulai;
        durations.push(durasi);

        const kode = String(res.status);
        statusCounts[kode] = (statusCounts[kode] || 0) + 1;

        if (res.status >= 200 && res.status < 300) success2xx += 1;
        else if (res.status >= 400 && res.status < 500) error4xx += 1;
        else if (res.status >= 500) error5xx += 1;
      } catch (err) {
        const durasi = performance.now() - mulai;
        durations.push(durasi);
        if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
          timeoutCount += 1;
          statusCounts.TIMEOUT = (statusCounts.TIMEOUT || 0) + 1;
        } else {
          networkErrorCount += 1;
          statusCounts.NETWORK_ERR = (statusCounts.NETWORK_ERR || 0) + 1;
        }
      }
    }
  }

  const jumlahWorker = Math.min(concurrency, totalRequests);
  await Promise.all(Array.from({ length: jumlahWorker }, () => worker()));

  const totalDetik = (performance.now() - mulaiTotal) / 1000;
  const rps = totalDetik > 0 ? Math.round((totalRequests / totalDetik) * 100) / 100 : 0;
  const statusRingkas = Object.entries(statusCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([kode, jumlah]) => `${kode}: ${jumlah}`)
    .join(', ');

  return {
    endpoint,
    totalRequests,
    durationSec: Math.round(totalDetik * 100) / 100,
    p50: hitungPersentil(durations, 50),
    p95: hitungPersentil(durations, 95),
    p99: hitungPersentil(durations, 99),
    rps,
    success2xx,
    error4xx,
    error5xx,
    timeoutCount,
    networkErrorCount,
    statusCounts,
    statusRingkas,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const target = args.target || process.env.LOAD_TARGET || 'http://localhost:3000';
  const totalRequests = Number(args.requests || process.env.LOAD_REQUESTS || 200);
  const concurrency = Number(args.concurrency || process.env.LOAD_CONCURRENCY || 20);
  const timeoutMs = Number(args.timeout || process.env.LOAD_TIMEOUT_MS || 5000);
  const endpointsRaw = args.endpoints || process.env.LOAD_ENDPOINTS || '/health,/,/ready,/api/produk';
  const endpoints = endpointsRaw
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  console.log('=== KONFIGURASI LOAD TESTING SEPATUIN ===');
  console.log(`Target         : ${target}`);
  console.log(`Jumlah request : ${totalRequests} per endpoint`);
  console.log(`Concurrency    : ${concurrency}`);
  console.log(`Timeout        : ${timeoutMs} ms`);
  console.log(`Endpoint       : ${endpoints.join(', ')}\n`);

  const hasilSemua = [];
  for (const endpoint of endpoints) {
    const hasil = await ujiEndpoint({ target, endpoint, totalRequests, concurrency, timeoutMs });
    hasilSemua.push(hasil);
  }

  console.log('=== HASIL LOAD TESTING ===');
  console.table(
    hasilSemua.map((h) => ({
      Endpoint: h.endpoint,
      p50: `${h.p50} ms`,
      p95: `${h.p95} ms`,
      p99: `${h.p99} ms`,
      RPS: h.rps,
      'HTTP Status': h.statusRingkas,
    }))
  );

  const rekap = hasilSemua.reduce(
    (acc, h) => {
      acc.ok2xx += h.success2xx;
      acc.err4xx += h.error4xx;
      acc.err5xx += h.error5xx;
      acc.timeout += h.timeoutCount;
      acc.network += h.networkErrorCount;
      return acc;
    },
    { ok2xx: 0, err4xx: 0, err5xx: 0, timeout: 0, network: 0 }
  );

  console.log('=== REKAPITULASI STATUS & ERROR ===');
  console.table([
    { Status: '2xx (OK)', Jumlah: rekap.ok2xx, Keterangan: 'Request berhasil.' },
    { Status: '4xx', Jumlah: rekap.err4xx, Keterangan: 'Client error.' },
    { Status: '5xx', Jumlah: rekap.err5xx, Keterangan: 'Server error.' },
    { Status: 'Timeout', Jumlah: rekap.timeout, Keterangan: 'Request melewati batas waktu.' },
    { Status: 'Network Error', Jumlah: rekap.network, Keterangan: 'Gagal terhubung ke server.' },
  ]);

  // Ambil snapshot metrik dari server jika tersedia
  try {
    const res = await fetch(`${target.replace(/\/$/, '')}/api/metrics`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) {
      const metrics = await res.json();
      console.log('=== SNAPSHOT GET /api/metrics ===');
      console.log(JSON.stringify(metrics, null, 2));
    }
  } catch {
    console.warn('Tidak dapat mengambil snapshot GET /api/metrics.');
  }

  if (rekap.network === totalRequests * endpoints.length) {
    console.error('\nSemua request gagal terhubung. Pastikan server berjalan terlebih dahulu (npm start).');
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Load testing gagal:', err.message);
    process.exit(1);
  });
}

module.exports = { parseArgs, ujiEndpoint };
