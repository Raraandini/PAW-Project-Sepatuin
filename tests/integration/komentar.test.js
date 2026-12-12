// tests/integration/komentar.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';
import { sampleComments, newCommentPayload } from '../fixtures/comments';

const require = createRequire(import.meta.url);
const fs = require('fs');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const dbModel = require('../../models/db_model');

const JWT_SECRET = process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';

// Token login pengguna biasa (komentar wajib dari akun yang login)
const tokenLogin = `Bearer ${jwt.sign(
  { id: 2, nama: 'Sari', email: 'sari@sepatuin.id', role: 'user' },
  JWT_SECRET,
  { expiresIn: '1h' }
)}`;

describe('Integration Test: Komentar Produk (/api/produk/:id/komentar & /api/komentar/:id)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
  });

  describe('GET /api/produk/:id/komentar', () => {
    it('mengembalikan 200 dan daftar komentar untuk produk yang ada', async () => {
      vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({ id: 1 });
      vi.spyOn(dbModel.Komentar, 'findAll').mockResolvedValue(sampleComments);

      const res = await request(app).get('/api/produk/1/komentar');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].nama).toBe('Budi');
    });

    it('mengembalikan 400 jika ID produk bukan angka', async () => {
      const res = await request(app).get('/api/produk/abc/komentar');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ status: 'error', message: 'ID harus berupa angka' });
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue(null);

      const res = await request(app).get('/api/produk/999/komentar');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ status: 'error', message: 'Produk tidak ditemukan' });
    });
  });

  describe('POST /api/produk/:id/komentar', () => {
    it('menambahkan komentar baru dan mengembalikan 201', async () => {
      vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({ id: 1 });
      vi.spyOn(dbModel.Komentar, 'create').mockResolvedValue({
        id: 11,
        produk_id: 1,
        nama: newCommentPayload.nama,
        rating: newCommentPayload.rating,
        isi: newCommentPayload.isi,
        createdAt: '2026-12-03T07:00:00.000Z',
      });

      const res = await request(app)
        .post('/api/produk/1/komentar')
        .set('Authorization', tokenLogin)
        .send(newCommentPayload);

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('ok');
      expect(res.body.data).toMatchObject({
        id: 11,
        produk_id: 1,
        nama: 'Sari',
        rating: 5,
      });
    });

    it('mengambil nama pengomentar dari akun login, mengabaikan nama dari form', async () => {
      vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue({ id: 1 });
      const createSpy = vi.spyOn(dbModel.Komentar, 'create').mockResolvedValue({
        id: 12,
        produk_id: 1,
        nama: 'Sari',
        rating: 5,
        isi: 'Nyaman dipakai',
        createdAt: '2026-12-03T07:05:00.000Z',
      });

      const res = await request(app)
        .post('/api/produk/1/komentar')
        .set('Authorization', tokenLogin)
        .send({ isi: 'Nyaman dipakai', nama: 'Nama Palsu' });

      expect(res.status).toBe(201);
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({ nama: 'Sari', rating: 5, isi: 'Nyaman dipakai' })
      );
    });

    it('menolak dengan 401 jika pengunjung belum login', async () => {
      const res = await request(app)
        .post('/api/produk/1/komentar')
        .send(newCommentPayload);

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Silakan login terlebih dahulu');
    });

    it('mengembalikan 400 jika isi komentar kosong', async () => {
      const res = await request(app)
        .post('/api/produk/1/komentar')
        .set('Authorization', tokenLogin)
        .send({ isi: '   ' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ status: 'error', message: 'Isi komentar wajib diisi' });
    });

    it('mengembalikan 400 jika isi komentar melebihi 500 karakter', async () => {
      const res = await request(app)
        .post('/api/produk/1/komentar')
        .set('Authorization', tokenLogin)
        .send({ isi: 'k'.repeat(501) });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Komentar maksimal 500 karakter',
      });
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(dbModel.Produk, 'findByPk').mockResolvedValue(null);

      const res = await request(app)
        .post('/api/produk/999/komentar')
        .set('Authorization', tokenLogin)
        .send(newCommentPayload);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ status: 'error', message: 'Produk tidak ditemukan' });
    });
  });

  describe('DELETE /api/komentar/:id', () => {
    it('menghapus komentar dan mengembalikan 200', async () => {
      vi.spyOn(dbModel.Komentar, 'destroy').mockResolvedValue(1);

      const res = await request(app).delete('/api/komentar/10');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', message: 'Komentar berhasil dihapus' });
    });

    it('mengembalikan 400 jika ID komentar bukan angka', async () => {
      const res = await request(app).delete('/api/komentar/abc');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ status: 'error', message: 'ID harus berupa angka' });
    });

    it('mengembalikan 404 jika komentar tidak ditemukan', async () => {
      vi.spyOn(dbModel.Komentar, 'destroy').mockResolvedValue(0);

      const res = await request(app).delete('/api/komentar/999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ status: 'error', message: 'Komentar tidak ditemukan' });
    });
  });
});
