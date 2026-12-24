// Service: komunikasi ke Telegram Bot API, dipakai bersama oleh notifikasi web dan bot (DRY)
const telegramConfig = require('../config/telegram');
const Produk = require('../models/produkModel');
const formatRupiah = require('../utils/formatRupiah');

const BATAS_PESAN = 4000; // batas Telegram 4096 karakter per pesan
const BATAS_STOK_MENIPIS = 3;

// Token dari BotFather berbentuk angka:huruf. Teks contoh di .env.example dianggap belum diisi
function tokenSiap() {
  return /^\d+:[\w-]+$/.test(telegramConfig.botToken);
}

// Kirim request ke Telegram Bot API. Token ada di URL, jadi URL tidak boleh masuk ke log
async function panggilTelegram(method, body, batasWaktuMs = 10000) {
  const response = await fetch(
    `https://api.telegram.org/bot${telegramConfig.botToken}/${method}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(batasWaktuMs),
    }
  );
  const payload = await response.json().catch(() => null);

  if (!payload?.ok) {
    const err = new Error(`Telegram HTTP ${response.status}: ${payload?.description || 'tanpa detail'}`);
    err.statusCode = response.status;
    throw err;
  }
  return payload.result;
}

async function kirimPesan(chatId, teks) {
  for (const bagian of teks.match(new RegExp(`[\\s\\S]{1,${BATAS_PESAN}}`, 'g')) || []) {
    await panggilTelegram('sendMessage', { chat_id: chatId, text: bagian });
  }
}

// Dipakai semua notifikasi admin. Kegagalan hanya dicatat di log, supaya proses di web tetap berhasil
async function kirimKeAdmin(label, buatBaris) {
  if (!tokenSiap() || !telegramConfig.adminChatId) return;

  try {
    const baris = await buatBaris();
    await kirimPesan(telegramConfig.adminChatId, baris.join('\n'));
    console.log(`[TELEGRAM] Notifikasi ${label} terkirim`);
  } catch (err) {
    console.error(`[TELEGRAM] Notifikasi ${label} gagal:`, err.message);
  }
}

function notifikasiPesananBaru(pesanan) {
  return kirimKeAdmin(`pesanan ${pesanan.kode}`, async () => [
    'PESANAN BARU',
    '',
    `Nomor Pesanan: ${pesanan.kode}`,
    `Nama Pelanggan: ${pesanan.namaPembeli}`,
    `Produk: ${pesanan.produk}`,
    `Ukuran: ${pesanan.ukuran}`,
    `Jumlah: ${pesanan.jumlah}`,
    `Total: ${formatRupiah(pesanan.total)}`,
    `Sisa Stok: ${pesanan.sisaStok}`,
    ...(pesanan.sisaStok <= BATAS_STOK_MENIPIS ? ['Perhatian: stok hampir habis'] : []),
    '',
    'Status: Berhasil dibuat',
  ]);
}

function notifikasiKomentarBaru(komentar) {
  return kirimKeAdmin(`komentar #${komentar.id}`, async () => {
    const produk = await Produk.getById(komentar.produk_id);
    return [
      'KOMENTAR BARU',
      '',
      `Produk: ${produk?.nama || `ID ${komentar.produk_id}`}`,
      `Nama: ${komentar.nama}`,
      `Rating: ${komentar.rating}/5`,
      `Komentar: ${komentar.isi}`,
      '',
      'Status: Berhasil disimpan',
    ];
  });
}

module.exports = { tokenSiap, panggilTelegram, kirimPesan, notifikasiPesananBaru, notifikasiKomentarBaru };