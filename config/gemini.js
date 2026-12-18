// env path
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Konfigurasi Gemini API (isi langsung API key dan model di bawah ini)
module.exports = {
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL, // contoh: 'gemini-2.5-flash'
  maxTokens: process.env.GEMINI_MAX_TOKENS,
  temperature: process.env.GEMINI_TEMPERATURE,
  timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 30000,
};
