// tests/unit/controllers/komentarController.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { sampleComments, newCommentPayload } from '../../fixtures/comments';

const require = createRequire(import.meta.url);
const komentarController = require('../../../controllers/komentarController');
const Komentar = require('../../../models/komentarModel');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: komentarController', () => {
  describe('getKomentarByProduk', () => {
    it('mengembalikan 400 jika ID produk bukan angka', async () => {
      const res = createMockRes();

      await komentarController.getKomentarByProduk({ params: { id: 'abc' } }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'ID harus berupa angka',
      });
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Komentar, 'produkAda').mockResolvedValue(false);
      const res = createMockRes();

      await komentarController.getKomentarByProduk({ params: { id: '99' } }, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Produk tidak ditemukan',
      });
    });

    it('mengembalikan daftar komentar produk jika ditemukan', async () => {
      vi.spyOn(Komentar, 'produkAda').mockResolvedValue(true);
      vi.spyOn(Komentar, 'getByProduk').mockResolvedValue(sampleComments);
      const res = createMockRes();

      await komentarController.getKomentarByProduk({ params: { id: '1' } }, res);

      expect(Komentar.getByProduk).toHaveBeenCalledWith(1);
      expect(res.json).toHaveBeenCalledWith(sampleComments);
    });

    it('mengembalikan 500 jika terjadi error database', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(Komentar, 'produkAda').mockRejectedValue(new Error('DB fail'));
      const res = createMockRes();

      await komentarController.getKomentarByProduk({ params: { id: '1' } }, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
    });
  });

  describe('createKomentar', () => {
    it('mengembalikan 400 jika ID produk bukan angka', async () => {
      const res = createMockRes();

      await komentarController.createKomentar(
        { params: { id: 'xyz' }, body: newCommentPayload },
        res
      );

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'ID harus berupa angka',
      });
    });

    it('mengembalikan 400 jika isi komentar kosong atau spasi saja', async () => {
      const res = createMockRes();

      await komentarController.createKomentar(
        { params: { id: '1' }, body: { nama: 'Sari', isi: '   ' } },
        res
      );

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Isi komentar wajib diisi',
      });
    });

    it('mengembalikan 400 jika isi komentar melebihi 500 karakter', async () => {
      const res = createMockRes();

      await komentarController.createKomentar(
        { params: { id: '1' }, body: { isi: 'a'.repeat(501) } },
        res
      );

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Komentar maksimal 500 karakter',
      });
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(Komentar, 'produkAda').mockResolvedValue(false);
      const res = createMockRes();

      await komentarController.createKomentar(
        { params: { id: '999' }, body: newCommentPayload },
        res
      );

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Produk tidak ditemukan',
      });
    });

    it('mengembalikan 201 dan memakai nama akun yang sedang login', async () => {
      const created = { id: 11, produk_id: 1, nama: 'Sari', rating: 5, isi: newCommentPayload.isi };
      vi.spyOn(Komentar, 'produkAda').mockResolvedValue(true);
      vi.spyOn(Komentar, 'create').mockResolvedValue(created);
      const res = createMockRes();

      await komentarController.createKomentar(
        {
          params: { id: '1' },
          body: { ...newCommentPayload, nama: 'Nama Palsu' },
          user: { id: 2, nama: 'Sari', email: 'sari@sepatuin.id', role: 'user' },
        },
        res
      );

      // Nama diambil dari akun login, nama dari body diabaikan
      expect(Komentar.create).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ nama: 'Sari', rating: newCommentPayload.rating, isi: newCommentPayload.isi })
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        status: 'ok',
        message: 'Komentar berhasil ditambahkan',
        data: created,
      });
    });

    it('memakai nama Anonim jika request tidak membawa data user', async () => {
      vi.spyOn(Komentar, 'produkAda').mockResolvedValue(true);
      const createSpy = vi.spyOn(Komentar, 'create').mockResolvedValue({ id: 13 });
      const res = createMockRes();

      await komentarController.createKomentar(
        { params: { id: '1' }, body: { isi: 'Lumayan' }, user: null },
        res
      );

      expect(createSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ nama: 'Anonim', isi: 'Lumayan' })
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it('mengembalikan 500 jika gagal menyimpan komentar', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(Komentar, 'produkAda').mockResolvedValue(true);
      vi.spyOn(Komentar, 'create').mockRejectedValue(new Error('Insert fail'));
      const res = createMockRes();

      await komentarController.createKomentar(
        { params: { id: '1' }, body: newCommentPayload },
        res
      );

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
    });
  });

  describe('deleteKomentar', () => {
    const pemilik = { id: 2, nama: 'Sari', role: 'user' };
    const komentarSari = { id: 10, produk_id: 1, user_id: 2, nama: 'Sari', rating: 5, isi: 'Nyaman' };

    it('mengembalikan 400 jika ID komentar bukan angka', async () => {
      const res = createMockRes();

      await komentarController.deleteKomentar({ params: { id: 'abc' }, user: pemilik }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'ID harus berupa angka',
      });
    });

    it('mengembalikan 404 jika komentar tidak ditemukan', async () => {
      vi.spyOn(Komentar, 'getById').mockResolvedValue(null);
      const res = createMockRes();

      await komentarController.deleteKomentar({ params: { id: '999' }, user: pemilik }, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Komentar tidak ditemukan',
      });
    });

    it('mengembalikan 200 jika pemilik menghapus komentarnya', async () => {
      vi.spyOn(Komentar, 'getById').mockResolvedValue(komentarSari);
      vi.spyOn(Komentar, 'remove').mockResolvedValue(true);
      const res = createMockRes();

      await komentarController.deleteKomentar({ params: { id: '10' }, user: pemilik }, res);

      expect(Komentar.remove).toHaveBeenCalledWith(10);
      expect(res.json).toHaveBeenCalledWith({
        status: 'ok',
        message: 'Komentar berhasil dihapus',
      });
    });

    it('mengembalikan 403 jika bukan admin dan bukan pemilik', async () => {
      vi.spyOn(Komentar, 'getById').mockResolvedValue(komentarSari);
      const removeSpy = vi.spyOn(Komentar, 'remove').mockResolvedValue(true);
      removeSpy.mockClear();
      const res = createMockRes();

      await komentarController.deleteKomentar(
        { params: { id: '10' }, user: { id: 3, nama: 'Budi', role: 'user' } },
        res
      );

      expect(res.status).toHaveBeenCalledWith(403);
      expect(removeSpy).not.toHaveBeenCalled();
    });

    it('mengembalikan 500 jika penghapusan gagal', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(Komentar, 'getById').mockResolvedValue(komentarSari);
      vi.spyOn(Komentar, 'remove').mockRejectedValue(new Error('Delete fail'));
      const res = createMockRes();

      await komentarController.deleteKomentar({ params: { id: '10' }, user: pemilik }, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Server error' });
    });
  });
});
