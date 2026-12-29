// Router command bot Telegram: menggabungkan tiap command terpisah
const telegramConfig = require('../../config/telegram');
const startCommand = require('./start');
const stokCommand = require('./stok');
const pesananCommand = require('./pesanan');

function isAdmin(chatId) {
  return telegramConfig.adminChatId !== '' && String(chatId) === telegramConfig.adminChatId;
}

const commands = {
  [startCommand.nama]: startCommand,
  [stokCommand.nama]: stokCommand,
  [pesananCommand.nama]: pesananCommand,
};

// Tentukan balasan untuk satu pesan. Return null jika pesan bukan command
async function prosesCommand(chatId, teks) {
  const nama = String(teks || '').trim().split(/[\s@]/)[0].toLowerCase();
  if (!nama.startsWith('/')) return null;

  const command = Object.hasOwn(commands, nama) ? commands[nama] : null;
  if (command?.khususAdmin && !isAdmin(chatId)) return 'Perintah ini hanya untuk admin Sepatuin.';
  if (!command) return 'Perintah tidak dikenali. Ketik /start untuk melihat daftar perintah.';

  try {
    return await command.jalankan(chatId, { isAdmin });
  } catch (err) {
    console.error(`[TELEGRAM] Command ${nama} gagal:`, err.message);
    return 'Data gagal diambil. Silakan coba lagi.';
  }
}

module.exports = { prosesCommand, isAdmin, commands };
