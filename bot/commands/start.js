// Command /start: menampilkan panduan untuk admin atau Chat ID untuk pengguna lain
module.exports = {
  nama: '/start',
  khususAdmin: false,
  jalankan: async (chatId, { isAdmin }) =>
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
};
