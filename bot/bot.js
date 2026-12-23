// Bot Telegram dengan long polling: aplikasi terus bertanya ke Telegram apakah ada pesan baru
const telegramConfig = require('../config/telegram');
const telegramService = require('../services/telegram.service');
const { prosesCommand } = require('./commands');

const JEDA_GAGAL_MS = 5000;
let sedangPolling = false;

const tunggu = (ms) => new Promise((selesai) => setTimeout(selesai, ms));

async function tanganiPesan(message) {
  if (!message?.text) return;
  try {
    const balasan = await prosesCommand(message.chat.id, message.text);
    if (balasan) await telegramService.kirimPesan(message.chat.id, balasan);
  } catch (err) {
    console.error('[TELEGRAM] Gagal membalas pesan:', err.message);
  }
}

// Ambil satu kelompok update, proses, lalu kembalikan offset berikutnya
async function ambilUpdate(offset) {
  const { pollingDetik } = telegramConfig;
  const updates = await telegramService.panggilTelegram(
    'getUpdates',
    { offset, timeout: pollingDetik, allowed_updates: ['message'] },
    (pollingDetik + 10) * 1000
  );
  for (const update of updates) {
    await tanganiPesan(update.message);
    offset = update.update_id + 1; // agar pesan yang sama tidak diproses lagi
  }
  return offset;
}

async function startBot() {
  if (!telegramService.tokenSiap()) {
    console.warn('[TELEGRAM] Bot tidak aktif: TELEGRAM_BOT_TOKEN belum diisi di file .env');
    return;
  }
  if (sedangPolling) return; // satu token hanya boleh punya satu polling
  sedangPolling = true;

  console.log('[TELEGRAM] Bot aktif (long polling)');
  if (!telegramConfig.adminChatId) {
    console.warn('[TELEGRAM] TELEGRAM_CHAT_ID belum diisi. Kirim /start ke bot untuk melihat Chat ID');
  }

  let offset = 0;
  while (sedangPolling) {
    try {
      offset = await ambilUpdate(offset);
    } catch (err) {
      console.error('[TELEGRAM] Polling gagal:', err.message);
      if (err.statusCode === 401 || err.statusCode === 404) {
        console.error('[TELEGRAM] Bot dihentikan. Periksa TELEGRAM_BOT_TOKEN di file .env');
        sedangPolling = false;
      } else {
        await tunggu(JEDA_GAGAL_MS);
      }
    }
  }
}

module.exports = { startBot, ambilUpdate };