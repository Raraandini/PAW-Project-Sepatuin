// Konfigurasi Telegram Bot (nilainya diisi lewat file .env, jangan ditulis di sini)
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

module.exports = {
  botToken: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
  adminChatId: (process.env.TELEGRAM_CHAT_ID || '').trim(),
  pollingDetik: 30, // lama Telegram menahan request getUpdates saat belum ada pesan
};