// tests/integration/products.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';
import { sampleProducts, newProductPayload } from '../fixtures/products';

const require = createRequire(import.meta.url);
const fs = require('fs');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const Produk = require('../../models/produkModel');
const dbModel = require('../../models/db_model');

const JWT_SECRET = process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';

// Token login untuk simulasi request dari browser admin / user biasa
function buatToken(role) {
  return jwt.sign(
    { id: 1, nama: 'Tester', email: 'tester@sepatuin.id', role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
}
const sebagaiAdmin = () => `Bearer ${buatToken('admin')}`;
const sebagaiUser = () => `Bearer ${buatToken('user')}`;

describe('Integration Test: CRUD /api/produk', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
  });

  describe('GET /api/produk', () => {
    it('mengembalikan status 200 dan daftar produk', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

      const res = await request(app).get('/api/produk');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].nama).toBe('Urban Runner X1');
    });

    it('mengembalikan status 500 jika terjadi kesalahan database', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(Produk, 'getAll').mockRejectedValue(new Error('DB connection lost'));

      const res = await request(app).get('/api/produk');

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ status: 'error', message: 'Server error' });
    });

    it('memfilter produk lewat Produk.search saat query ?q=Urban diisi', async () => {
      vi.spyOn(Produk, 'search').mockResolvedValue([sampleProducts[0]]);

      const res = await request(app).get('/api/produk?q=Urban');

      expect(res.status).toBe(200);
      expect(Produk.search).toHaveBeenCalledWith('Urban');
      expect(res.body).toHaveLength(1);
      expect(res.body[0].nama).toBe('Urban Runner X1');
    });
  });

  describe('GET /api/produk/search', () => {
    it('mengembalikan hasil pencarian produk dari Produk.search', async () => {
      vi.spyOn(Produk, 'search').mockResolvedValue([sampleProducts[0]]);

      const res = await request(app).get('/api/produk/search?q=Lari');

      expect(res.status).toBe(200);
      expect(Produk.search).toHaveBeenCalledWith('Lari');
      expect(res.body).toHaveLength(1);
    });
  });

  describe('GET /api/produk/:id', () => {
    it('mengembalikan detail produk berdasarkan ID', async () => {
      vi.spyOn(Produk, 'getById').mockResolvedValue(sampleProducts[0]);

      const res = await request(app).get('/api/produk/1');

      expect(res.status).toBe(200);
      expect(res.body.nama).toBe('Urban Runner X1');
    });

    it('mengembalikan 400 jika ID bukan angka', async () => {
      const res = await request(app).get('/api/produk/abc');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ status: 'error', message: 'ID harus berupa angka' });
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Produk, 'getById').mockResolvedValue(null);

      const res = await request(app).get('/api/produk/999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ status: 'error', message: 'Produk tidak ditemukan' });
    });
  });

  describe('POST /api/produk', () => {
    it('membuat produk baru melalui route -> controller -> model -> DB mock', async () => {
      vi.spyOn(dbModel.Kategori, 'findOne').mockResolvedValue({ id: 1 });
      vi.spyOn(dbModel.Produk, 'create').mockResolvedValue({ id: 3 });
      vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({
        id: 3,
        nama: newProductPayload.nama,
        Kategori: { namaKategori: newProductPayload.kategori },
        harga: String(newProductPayload.harga),
        ukuran: '40,41,42',
        stok: newProductPayload.stok,
        label: newProductPayload.label,
        gambar: '',
      });

      const res = await request(app)
        .post('/api/produk')
        .set('Authorization', sebagaiAdmin())
        .send(newProductPayload);

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('ok');
      expect(res.body.data).toMatchObject({
        id: 3,
        nama: 'Speed Pro 2026',
        kategori: 'Lari',
        harga: 650000,
        ukuran: [40, 41, 42],
      });
    });

    it('mengembalikan 400 jika field wajib tidak lengkap', async () => {
      const res = await request(app)
        .post('/api/produk')
        .set('Authorization', sebagaiAdmin())
        .send({ nama: 'Sepatu Tanpa Kategori' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'nama, kategori, dan harga wajib diisi',
      });
    });
  });

  describe('PUT /api/produk/:id', () => {
    it('memperbarui data produk dan mengembalikan 200', async () => {
      const updated = { ...sampleProducts[0], harga: 575000 };
      vi.spyOn(Produk, 'update').mockResolvedValue(updated);

      const res = await request(app)
        .put('/api/produk/1')
        .set('Authorization', sebagaiAdmin())
        .send({ harga: 575000 });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'ok',
        message: 'Berhasil diupdate',
        data: updated,
      });
    });

    it('mengembalikan 400 jika ID bukan angka', async () => {
      const res = await request(app)
        .put('/api/produk/bukan-angka')
        .set('Authorization', sebagaiAdmin())
        .send({ harga: 500000 });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ status: 'error', message: 'ID harus berupa angka' });
    });

    it('mengembalikan 404 jika produk yang akan diperbarui tidak ditemukan', async () => {
      vi.spyOn(Produk, 'update').mockResolvedValue(null);

      const res = await request(app)
        .put('/api/produk/999')
        .set('Authorization', sebagaiAdmin())
        .send({ harga: 500000 });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ status: 'error', message: 'Produk tidak ditemukan' });
    });
  });

  describe('DELETE /api/produk/:id', () => {
    it('menghapus produk dan mengembalikan 200', async () => {
      vi.spyOn(Produk, 'remove').mockResolvedValue(true);

      const res = await request(app)
        .delete('/api/produk/1')
        .set('Authorization', sebagaiAdmin());

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', message: 'Berhasil dihapus' });
    });

    it('mengembalikan 400 jika ID bukan angka', async () => {
      const res = await request(app)
        .delete('/api/produk/abc')
        .set('Authorization', sebagaiAdmin());

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ status: 'error', message: 'ID harus berupa angka' });
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Produk, 'remove').mockResolvedValue(false);

      const res = await request(app)
        .delete('/api/produk/999')
        .set('Authorization', sebagaiAdmin());

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ status: 'error', message: 'Produk tidak ditemukan' });
    });
  });

  describe('Otorisasi CRUD produk (khusus admin)', () => {
    it('menolak dengan 401 jika belum login', async () => {
      const res = await request(app).post('/api/produk').send(newProductPayload);

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Silakan login terlebih dahulu');
    });

    it('menolak dengan 403 jika login sebagai user biasa', async () => {
      const res = await request(app)
        .put('/api/produk/1')
        .set('Authorization', sebagaiUser())
        .send({ harga: 100000 });

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('Akses ditolak. Khusus Admin.');
    });

    it('menolak hapus produk jika login sebagai user biasa', async () => {
      const res = await request(app)
        .delete('/api/produk/1')
        .set('Authorization', sebagaiUser());

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('Akses ditolak. Khusus Admin.');
    });

    it('membaca produk tetap terbuka untuk pengunjung yang belum login', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

      const res = await request(app).get('/api/produk');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });
  });
});
