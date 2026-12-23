// tests/integration/pesanan.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';

const require = createRequire(import.meta.url);
const fs = require('fs');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const telegramConfig = require('../../config/telegram');
const Pesanan = require('../../models/pesananModel');

const TOKEN_BOT = '123456:token-palsu';
const ADMIN = '111';
const pesananBaru = {
  id: 7, kode: 'SPT-0007', namaPembeli: 'Budi', produk: 'Urban Runner X1',
  ukuran: 42, jumlah: 2, hargaSatuan: 550000, total: 1100000, status: 'Dibuat', sisaStok: 10,
};
const balas = (status, body) => ({ status, json: async () => body });

function pesan(body, login = true) {
  const secret = process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';
  const req = request(app).post('/api/pesanan');
  if (login) {
    req.set('Cookie', `token=${jwt.sign({ id: 3, nama: 'Budi', email: 'budi@mail.com', role: 'user' }, secret)}`);
  }
  return req.send(body);
}

describe('Integration Test: Pesanan (/api/pesanan)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
    vi.spyOn(telegramConfig, 'botToken', 'get').mockReturnValue(TOKEN_BOT);
    vi.spyOn(telegramConfig, 'adminChatId', 'get').mockReturnValue(ADMIN);
  });

  it('membuat pesanan atas nama akun yang login lalu mengirim notifikasi ke admin', async () => {
    vi.spyOn(Pesanan, 'create').mockResolvedValue(pesananBaru);
    const fetchMock = vi.fn().mockResolvedValue(balas(200, { ok: true, result: {} }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await pesan({ produk_id: 1, ukuran: 42, jumlah: 2, namaPembeli: 'Orang Lain' });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const teks = JSON.parse(fetchMock.mock.calls[0][1].body).text;
    expect(res.status).toBe(201);
    expect(res.body.data.kode).toBe('SPT-0007');
    expect(Pesanan.create).toHaveBeenCalledWith({ userId: 3, namaPembeli: 'Budi', produkId: 1, ukuran: 42, jumlah: 2 });
    expect(teks).toContain('PESANAN BARU');
    expect(teks).toContain('Nomor Pesanan: SPT-0007');
    expect(teks).toContain('Total: Rp 1.100.000');
    expect(teks).toContain('Sisa Stok: 10');
    expect(teks).not.toContain('stok hampir habis');
  });

  it('menandai stok hampir habis pada notifikasi', async () => {
    vi.spyOn(Pesanan, 'create').mockResolvedValue({ ...pesananBaru, sisaStok: 2 });
    const fetchMock = vi.fn().mockResolvedValue(balas(200, { ok: true, result: {} }));
    vi.stubGlobal('fetch', fetchMock);

    await pesan({ produk_id: 1, ukuran: 42, jumlah: 2 });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body).text).toContain('Perhatian: stok hampir habis');
  });

  it('pesanan tetap berhasil ketika notifikasi Telegram gagal', async () => {
    vi.spyOn(Pesanan, 'create').mockResolvedValue(pesananBaru);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('fetch failed')));

    const res = await pesan({ produk_id: 1, ukuran: 42, jumlah: 2 });
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());

    expect(res.status).toBe(201);
    expect(JSON.stringify(console.error.mock.calls)).toContain('pesanan SPT-0007 gagal');
    expect(JSON.stringify(console.error.mock.calls)).not.toContain(TOKEN_BOT);
  });

  it('menolak pesanan tanpa login', async () => {
    vi.spyOn(Pesanan, 'create');

    const res = await pesan({ produk_id: 1, ukuran: 42, jumlah: 2 }, false);

    expect(res.status).toBe(401);
    expect(Pesanan.create).not.toHaveBeenCalled();
  });

  it.each([
    [{ produk_id: 1, ukuran: 42 }, 'wajib diisi'],
    [{ produk_id: 'abc', ukuran: 42, jumlah: 1 }, 'wajib diisi'],
    [{ produk_id: 1, ukuran: 42.5, jumlah: 1 }, 'wajib diisi'],
    [{ produk_id: 1, ukuran: 42, jumlah: 0 }, 'minimal 1'],
    [{ produk_id: 1, ukuran: 42, jumlah: 11 }, 'maksimal 10'],
  ])('menolak input tidak valid %j', async (body, pesanError) => {
    vi.spyOn(Pesanan, 'create');

    const res = await pesan(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain(pesanError);
    expect(Pesanan.create).not.toHaveBeenCalled();
  });

  it('meneruskan penolakan dari model tanpa mengirim notifikasi', async () => {
    const err = new Error('Stok tidak cukup. Sisa stok: 1');
    err.statusCode = 409;
    vi.spyOn(Pesanan, 'create').mockRejectedValue(err);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const res = await pesan({ produk_id: 1, ukuran: 42, jumlah: 2 });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Stok tidak cukup. Sisa stok: 1');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('mengembalikan 500 jika terjadi error database', async () => {
    vi.spyOn(Pesanan, 'create').mockRejectedValue(new Error('DB down'));

    const res = await pesan({ produk_id: 1, ukuran: 42, jumlah: 2 });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Server error');
  });
});