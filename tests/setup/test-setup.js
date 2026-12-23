// tests/setup/test-setup.js
import { vi, beforeEach } from 'vitest';
// Kosongkan token agar tes tidak mengirim pesan sungguhan ke Telegram
process.env.TELEGRAM_BOT_TOKEN = '';


beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
