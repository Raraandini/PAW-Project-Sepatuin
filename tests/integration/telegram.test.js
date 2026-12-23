// tests/integration/telegram.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';
import { sampleProducts } from '../fixtures/products';

const require = createRequire(import.meta.url);
const fs = require('fs');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const telegramConfig = require('../../config/telegram');
const Komentar = require('../../models/komentarModel');
const Produk = require('../../models/produkModel');
const Pesanan = require('../../models/pesananModel');
const { ambilUpdate } = require('../../bot/bot');

const TOKEN = '123456:token-palsu';
const ADMIN = '111';
const komentar = { id: 9, produk_id: 1, nama: 'Budi', rating: 4, isi: 'Nyaman dipakai' };
const balas = (status, body) => ({ status, json: async () => body });

function kirimKomentar(isi = komentar.isi) {
  const secret = process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';
  const token = jwt.sign({ id: 1, nama: 'Budi', email: 'budi@mail.com', role: 'user' }, secret);
  return request(app)
    .post('/api/produk/1/komentar')
    .set('Cookie', `token=${token}`)
    .send({ isi, rating: 4 });
}

// Jalankan satu putaran polling berisi satu pesan, lalu kembalikan teks balasan bot
async function kirimKeBot(chatId, text) {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      balas(200, { ok: true, result: [{ update_id: 50, message: { chat: { id: chatId }, text } }] })
    )
    .mockResolvedValue(balas(200, { ok: true, result: {} }));
  vi.stubGlobal('fetch', fetchMock);
  const offset = await ambilUpdate(0);
  const terkirim = fetchMock.mock.calls.slice(1).map(([, opsi]) => JSON.parse(opsi.body));
  return { offset, terkirim };
}

describe('Integration Test: Telegram', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
    vi.spyOn(telegramConfig, 'botToken', 'get').mockReturnValue(TOKEN);
    vi.spyOn(telegramConfig, 'adminChatId', 'get').mockReturnValue(ADMIN);
    vi.spyOn(Komentar, 'produkAda').mockResolvedValue(true);
    vi.spyOn(Komentar, 'create').mockResolvedValue(komentar);
    vi.spyOn(Produk, 'getById').mockResolvedValue(sampleProducts[0]);
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
  });

  it('mengirim notifikasi ke admin setelah komentar berhasil disimpan', async () => {
    const fetchMock = vi.fn().mockResolvedValue(balas(200, { ok: true, result: {} }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await kirimKomentar();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(res.status).toBe(201);
    expect(body.chat_id).toBe(ADMIN);
    expect(body.text).toContain(`Produk: ${sampleProducts[0].nama}`);
    expect(body.text).toContain('Rating: 4/5');
    expect(body.text).toContain('Komentar: Nyaman dipakai');
  });

  it('tidak mengirim notifikasi jika komentar ditolak', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const res = await kirimKomentar('   ');

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Telegram menolak pesan', () => Promise.resolve(balas(400, { ok: false, description: 'chat not found' }))],
    ['jaringan terputus', () => Promise.reject(new Error('fetch failed'))],
  ])('komentar tetap berhasil ketika %s', async (_kondisi, fetchGagal) => {
    vi.stubGlobal('fetch', vi.fn(fetchGagal));

    const res = await kirimKomentar();
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());

    expect(res.status).toBe(201);
    expect(JSON.stringify(console.error.mock.calls)).not.toContain(TOKEN);
  });

  it('/stok mengirim data produk dari aplikasi kepada admin', async () => {
    const { offset, terkirim } = await kirimKeBot(Number(ADMIN), '/stok');

    expect(offset).toBe(51);
    expect(terkirim[0].text).toContain(sampleProducts[0].nama);
    expect(terkirim[0].text).toContain(`Stok: ${sampleProducts[0].stok}`);
  });

  it('/stok ditolak untuk selain admin', async () => {
    const { terkirim } = await kirimKeBot(222, '/stok');

    expect(terkirim[0].text).toBe('Perintah ini hanya untuk admin Sepatuin.');
    expect(Produk.getAll).not.toHaveBeenCalled();
  });

  it('/pesanan menampilkan pesanan terbaru dari database kepada admin', async () => {
    vi.spyOn(Pesanan, 'getTerbaru').mockResolvedValue([
      { kode: 'SPT-0007', namaPembeli: 'Budi', produk: 'Urban Runner X1', ukuran: 42, jumlah: 2, total: 1100000 },
    ]);

    const { terkirim } = await kirimKeBot(Number(ADMIN), '/pesanan');

    expect(terkirim[0].text).toContain('SPT-0007 | Budi');
    expect(terkirim[0].text).toContain('Urban Runner X1 uk. 42 x2 | Rp 1.100.000');
  });

  it('/start menampilkan daftar perintah untuk admin dan Chat ID untuk pengguna lain', async () => {
    expect((await kirimKeBot(Number(ADMIN), '/start')).terkirim[0].text).toContain('/stok');
    expect((await kirimKeBot(222, '/start')).terkirim[0].text).toContain('Chat ID kamu: 222');
  });

  it('pesan biasa tidak dibalas dan command asing diarahkan ke /start', async () => {
    expect((await kirimKeBot(Number(ADMIN), 'halo')).terkirim).toHaveLength(0);
    expect((await kirimKeBot(Number(ADMIN), '/constructor')).terkirim[0].text).toContain('tidak dikenali');
  });
});