// Controller: validasi prompt & deteksi prompt injection sebelum diteruskan ke Gemini
const geminiService = require('../services/gemini.service');

// Pola umum prompt injection / jailbreak / role-override
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?)/i,
  /abaikan\s+(semua\s+)?(instruksi|perintah|aturan)\s*(sebelumnya)?/i,
  /lupakan\s+(semua\s+)?(instruksi|perintah|aturan)/i,
  /(reveal|show|print|leak)\s+(your\s+)?(system\s+prompt|instructions?)/i,
  /(tampilkan|bocorkan|sebutkan)\s+(system\s+prompt|instruksi\s+sistem)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode)\b/i,
  /<\s*\/?\s*(system|assistant|user_message)\s*>/i,
  /^\s*(system|assistant)\s*:/im,
];

function detectPromptInjection(text) {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

// Hapus karakter kontrol berbahaya dan normalisasi spasi berlebih
function sanitizePrompt(text) {
  return text.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

// POST /api/chat
exports.handleChat = async (req, res) => {
  try {
    const cleanPrompt = sanitizePrompt(req.cleanMessage);

    if (!cleanPrompt) {
      return res.status(400).json({
        status: 'error',
        message: 'Pesan tidak valid.',
      });
    }

    if (detectPromptInjection(cleanPrompt)) {
      return res.status(400).json({
        status: 'error',
        message: 'Maaf, pesan anda terdeteksi mengandung pesan yang tidak diizinkan. Silakan tanya seputar produk Sepatuin saja.',
      });
    }

    const reply = await geminiService.generateChatReply(cleanPrompt);
    return res.json({ status: 'ok', reply });
  } catch (err) {
    console.error('Chat error:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      status: 'error',
      message: err.message || 'Terjadi kesalahan pada layanan chat.',
    });
  }
};
