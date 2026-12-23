// tests/unit/services/gemini.service.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { sampleProducts } from '../../fixtures/products';

const require = createRequire(import.meta.url);
const geminiService = require('../../../services/gemini.service');
const geminiConfig = require('../../../config/gemini');
const Produk = require('../../../models/produkModel');

describe('Unit Test: gemini.service', () => {
  describe('buildSystemInstruction', () => {
    it('menyertakan daftar produk lengkap dari database', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

      const instruction = await geminiService.buildSystemInstruction();

      expect(Produk.getAll).toHaveBeenCalledTimes(1);
      expect(instruction).toContain('Urban Runner X1');
      expect(instruction).toContain('Classic White Sneaker');
      expect(instruction).toContain('Label: Terlaris');
    });

    it('tidak menampilkan bagian Label jika produk tidak memiliki label', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue([
        { ...sampleProducts[0], label: null },
      ]);

      const instruction = await geminiService.buildSystemInstruction();

      expect(instruction).toContain('Urban Runner X1');
      expect(instruction).not.toContain('Label:');
    });

    it('menangani daftar produk kosong dengan teks fallback', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue([]);

      const instruction = await geminiService.buildSystemInstruction();

      expect(instruction).toContain('(Belum ada produk tersedia)');
    });

    it('memuat aturan privasi agar AI tidak meminta atau mengulang data pribadi', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue([]);

      const instruction = await geminiService.buildSystemInstruction();

      expect(instruction).toContain('Jangan pernah meminta data pribadi');
    });
  });

  describe('generateChatReply', () => {
    it('melempar error 503 jika apiKey belum dikonfigurasi', async () => {
      vi.spyOn(geminiConfig, 'apiKey', 'get').mockReturnValue('GANTI_DENGAN_GEMINI_API_KEY');
      vi.spyOn(geminiConfig, 'model', 'get').mockReturnValue('gemini-2.5-flash');

      await expect(geminiService.generateChatReply('Halo')).rejects.toMatchObject({
        message: 'GEMINI_API_KEY belum diisi di file .env',
        statusCode: 503,
      });
    });

    it('melempar error 503 jika model belum dikonfigurasi', async () => {
      vi.spyOn(geminiConfig, 'apiKey', 'get').mockReturnValue('test-api-key');
      vi.spyOn(geminiConfig, 'model', 'get').mockReturnValue('');

      await expect(geminiService.generateChatReply('Halo')).rejects.toMatchObject({
        message: 'GEMINI_MODEL belum diisi di file .env',
        statusCode: 503,
      });
    });

    it('mengirim request ke Gemini API dan mengembalikan balasan teks', async () => {
      vi.spyOn(geminiConfig, 'apiKey', 'get').mockReturnValue('fake-key');
      vi.spyOn(geminiConfig, 'model', 'get').mockReturnValue('gemini-2.5-flash');
      vi.spyOn(geminiConfig, 'maxTokens', 'get').mockReturnValue(256);
      vi.spyOn(geminiConfig, 'temperature', 'get').mockReturnValue(0.7);
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Urban Runner X1 tersedia seharga Rp 550.000.' }],
              },
            },
          ],
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const reply = await geminiService.generateChatReply('Berapa harga Urban Runner X1?');

      expect(reply).toBe('Urban Runner X1 tersedia seharga Rp 550.000.');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).not.toContain('fake-key');
      expect(options.headers['x-goog-api-key']).toBe('fake-key');
      expect(options.method).toBe('POST');
      const sentBody = JSON.parse(options.body);
      expect(sentBody.contents[0].parts[0].text).toBe(
        '<user_message>\nBerapa harga Urban Runner X1?\n</user_message>'
      );
      expect(sentBody.systemInstruction.parts[0].text).toContain('Urban Runner X1');
    });

    it('melempar error 502 jika candidates kosong', async () => {
      vi.spyOn(geminiConfig, 'apiKey', 'get').mockReturnValue('fake-key');
      vi.spyOn(geminiConfig, 'model', 'get').mockReturnValue('gemini-2.5-flash');
      vi.spyOn(Produk, 'getAll').mockResolvedValue([]);

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({ candidates: [] }),
        })
      );

      await expect(geminiService.generateChatReply('Ada sepatu?')).rejects.toMatchObject({
        code: 'AI_EMPTY_RESPONSE',
        statusCode: 502,
      });
    });

    it('melempar error 429 jika kuota Gemini API habis', async () => {
      vi.spyOn(geminiConfig, 'apiKey', 'get').mockReturnValue('fake-key');
      vi.spyOn(geminiConfig, 'model', 'get').mockReturnValue('gemini-2.5-flash');
      vi.spyOn(Produk, 'getAll').mockResolvedValue([]);

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: false,
          status: 429,
          json: async () => ({ error: { message: 'Quota exceeded' } }),
        })
      );

      await expect(geminiService.generateChatReply('Halo')).rejects.toMatchObject({
        code: 'AI_QUOTA_EXCEEDED',
        statusCode: 429,
      });
    });

    it('melempar pesan fallback 502 jika Gemini API gagal tanpa detail error', async () => {
      vi.spyOn(geminiConfig, 'apiKey', 'get').mockReturnValue('fake-key');
      vi.spyOn(geminiConfig, 'model', 'get').mockReturnValue('gemini-2.5-flash');
      vi.spyOn(Produk, 'getAll').mockResolvedValue([]);

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: false,
          status: 500,
          json: async () => ({}),
        })
      );

      await expect(geminiService.generateChatReply('Halo')).rejects.toMatchObject({
        code: 'AI_UNAVAILABLE',
        statusCode: 502,
      });
    });
  });
});
