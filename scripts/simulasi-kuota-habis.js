// Simulasi kuota Gemini habis (Week 13). Jalankan: npm run dev:kuota-habis
// Request ke Gemini dicegat dan dibalas HTTP 429, sehingga kuota asli tidak terpakai.
// File ini hanya dimuat lewat perintah di atas, tidak pernah ikut saat npm start / npm run dev.

// API key palsu agar pengecekan konfigurasi terlewati dan key asli tidak digunakan
process.env.GEMINI_API_KEY = 'kunci-palsu-untuk-simulasi';

const fetchAsli = global.fetch;

global.fetch = async (url, options) => {
  if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) {
    return fetchAsli(url, options);
  }
  return new Response(
    JSON.stringify({
      error: {
        code: 429,
        message: 'Resource has been exhausted (e.g. check quota).',
        status: 'RESOURCE_EXHAUSTED',
      },
    }),
    { status: 429, headers: { 'Content-Type': 'application/json' } }
  );
};

console.log('[SIMULASI] Semua request ke Gemini akan dibalas 429 RESOURCE_EXHAUSTED');