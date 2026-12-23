// Daftar command bot Telegram. Setiap command mengembalikan teks balasan
const { buatTeksKatalog } = require('../services/produk.service');
const Pesanan = require('../models/pesananModel');
const formatRupiah = require('../utils/formatRupiah');
const telegramConfig = require('../config/telegram');

function isAdmin(chatId) {
  return telegramConfig.adminChatId !== '' && String(chatId) === telegramConfig.adminChatId;
}

const commands = {
  '/start': {
    khususAdmin: false,
    jalankan: async (chatId) =>
      isAdmin(chatId)
        ? [
            'Halo Admin! Bot Sepatuin aktif.',
            '',
            'Perintah yang tersedia:',
            '/start - menampilkan pesan ini',
            '/stok - melihat stok produk saat ini',
            '/pesanan - melihat 5 pesanan terbaru',
            '',
            'Notifikasi otomatis dikirim ke sini setiap ada pesanan atau komentar baru di web.',
          ].join('\n')
        : `Bot ini khusus admin Sepatuin.\nChat ID kamu: ${chatId}`,
  },
  '/stok': {
    khususAdmin: true,
    jalankan: async () => {
      const teks = await buatTeksKatalog('\n   ');
      return teks ? `STOK PRODUK SEPATUIN\n\n${teks}` : 'Belum ada produk tersedia.';
    },
  },
  '/pesanan': {
    khususAdmin: true,
    jalankan: async () => {
      const daftar = await Pesanan.getTerbaru(5);
      if (daftar.length === 0) return 'Belum ada pesanan.';
      const baris = daftar.map(
        (p) => `${p.kode} | ${p.namaPembeli}\n   ${p.produk} uk. ${p.ukuran} x${p.jumlah} | ${formatRupiah(p.total)}`
      );
      return `5 PESANAN TERBARU\n\n${baris.join('\n')}`;
    },
  },
};

// Tentukan balasan untuk satu pesan. Return null jika pesan bukan command
async function prosesCommand(chatId, teks) {
  const nama = String(teks || '').trim().split(/[\s@]/)[0].toLowerCase();
  if (!nama.startsWith('/')) return null;

  const command = Object.hasOwn(commands, nama) ? commands[nama] : null;
  if (command?.khususAdmin && !isAdmin(chatId)) return 'Perintah ini hanya untuk admin Sepatuin.';
  if (!command) return 'Perintah tidak dikenali. Ketik /start untuk melihat daftar perintah.';

  try {
    return await command.jalankan(chatId);
  } catch (err) {
    console.error(`[TELEGRAM] Command ${nama} gagal:`, err.message);
    return 'Data gagal diambil. Silakan coba lagi.';
  }
}

module.exports = { prosesCommand };