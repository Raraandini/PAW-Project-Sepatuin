// tests/integration/auth.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';

const require = createRequire(import.meta.url);
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const app = require('../../app');
const User = require('../../models/userModel');
const Produk = require('../../models/produkModel');
const { sampleProducts } = require('../fixtures/products');

const JWT_SECRET = process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';

function buatToken(role, email = 'tester@sepatuin.id') {
  return jwt.sign({ id: 1, nama: 'Tester', email, role }, JWT_SECRET, { expiresIn: '1h' });
}

describe('Integration Test: Auth (login, register, halaman)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
  });

  describe('Halaman login & register', () => {
    it('GET /login menampilkan form login', async () => {
      const res = await request(app).get('/login');

      expect(res.status).toBe(200);
      expect(res.text).toContain('Login Sepatuin');
      expect(res.text).toContain('/api/auth/login');
      expect(res.text).toContain('/register');
    });

    it('GET /register menampilkan form daftar', async () => {
      const res = await request(app).get('/register');

      expect(res.status).toBe(200);
      expect(res.text).toContain('Daftar Akun Sepatuin');
      expect(res.text).toContain('/api/auth/register');
    });

    it('pengunjung yang belum login melihat tombol Login & Daftar di navbar', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

      const res = await request(app).get('/');

      expect(res.status).toBe(200);
      expect(res.text).toContain('href="/login"');
      expect(res.text).toContain('href="/register"');
      expect(res.text).not.toContain('Manajemen Produk');
    });
  });

  describe('POST /api/auth/register', () => {
    it('membuat akun baru dan mengembalikan 201', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue(null);
      vi.spyOn(User, 'create').mockResolvedValue({
        id: 1,
        nama: 'Budi Santoso',
        email: 'budi@sepatuin.id',
        role: 'user',
      });

      const res = await request(app).post('/api/auth/register').send({
        nama: 'Budi Santoso',
        email: 'budi@sepatuin.id',
        password: 'rahasia123',
      });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('ok');
      expect(res.body.data.role).toBe('user');
      expect(User.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'budi@sepatuin.id', role: 'user' })
      );
    });

    it('menolak email yang sudah terdaftar (409)', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue({ id: 2, email: 'budi@sepatuin.id' });

      const res = await request(app).post('/api/auth/register').send({
        nama: 'Budi Santoso',
        email: 'budi@sepatuin.id',
        password: 'rahasia123',
      });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Email sudah terdaftar');
    });

    it('menolak password kurang dari 6 karakter (400)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        nama: 'Budi Santoso',
        email: 'budi@sepatuin.id',
        password: 'abc',
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Password minimal 6 karakter');
    });
  });

  describe('POST /api/auth/login', () => {
    it('berhasil login dan mengirim cookie token', async () => {
      const hash = await bcrypt.hash('rahasia123', 10);
      vi.spyOn(User, 'findOne').mockResolvedValue({
        id: 1,
        nama: 'Budi Santoso',
        email: 'budi@sepatuin.id',
        password: hash,
        role: 'user',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'budi@sepatuin.id', password: 'rahasia123' });

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('user');
      expect(res.headers['set-cookie'][0]).toContain('token=');
      expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
    });

    it('menolak password salah (401)', async () => {
      const hash = await bcrypt.hash('rahasia123', 10);
      vi.spyOn(User, 'findOne').mockResolvedValue({
        id: 1,
        nama: 'Budi Santoso',
        email: 'budi@sepatuin.id',
        password: hash,
        role: 'user',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'budi@sepatuin.id', password: 'salah' });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Email atau password salah');
    });
  });

  describe('Halaman setelah login', () => {
    it('user biasa melihat nama & badge User di navbar, tanpa manajemen produk', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
      const token = buatToken('user');

      const res = await request(app).get('/').set('Cookie', `token=${token}`);

      expect(res.status).toBe(200);
      expect(res.text).toContain('Halo, Tester');
      expect(res.text).toContain('User');
      expect(res.text).toContain('btnLogout');
      expect(res.text).not.toContain('Manajemen Produk');
    });

    it('admin melihat section Manajemen Produk untuk edit produk', async () => {
      vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
      const token = buatToken('admin', 'admin@sepatuin.id');

      const res = await request(app).get('/').set('Cookie', `token=${token}`);

      expect(res.status).toBe(200);
      expect(res.text).toContain('Manajemen Produk');
      expect(res.text).toContain('Admin');
      expect(res.text).toContain('btn-edit');
      expect(res.text).toContain('btn-hapus');
    });
  });

  describe('POST /api/auth/logout', () => {
    it('menghapus cookie token', async () => {
      const res = await request(app).post('/api/auth/logout');

      expect(res.status).toBe(200);
      expect(res.headers['set-cookie'][0]).toContain('token=;');
    });
  });
});
