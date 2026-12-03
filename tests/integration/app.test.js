// tests/integration/app.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import request from 'supertest';
import { sampleProducts } from '../fixtures/products';

const require = createRequire(import.meta.url);
const fs = require('fs');
const app = require('../../app');
const Produk = require('../../models/produkModel');

describe('Integration Test: App, Status, Web Routes, dan Error Handler', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb?.(null));
  });

  it('GET /api/status mengembalikan status server berjalan', async () => {
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.message).toBe('Server Sepatuin berjalan');
    expect(typeof res.body.uptime).toBe('number');
  });

  it('GET / merender halaman beranda HTML dengan daftar produk', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.text).toContain('Urban Runner X1');
    expect(res.text).toContain('Rp 550.000');
  });

  it('GET /info-jurnal merender halaman info jurnal', async () => {
    const res = await request(app).get('/info-jurnal');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.text).toContain('Info Jurnal');
  });

  it('GET endpoint /api yang tidak ada mengembalikan 404 JSON', async () => {
    const res = await request(app).get('/api/tidak-ada');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ status: 'error', message: 'Endpoint tidak ditemukan' });
  });

  it('GET halaman web yang tidak ada mengembalikan 404 HTML', async () => {
    const res = await request(app).get('/halaman-tidak-ditemukan');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toContain('text/html');
  });

  it('mengembalikan 500 JSON jika body JSON pada /api tidak valid', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .post('/api/chat')
      .set('Content-Type', 'application/json')
      .send('{json-rusak');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ status: 'error', message: 'Server error' });
  });

  it('mengembalikan 500 text jika route web melempar error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'getAll').mockRejectedValue(new Error('DB gagal'));

    const res = await request(app).get('/');

    expect(res.status).toBe(500);
    expect(res.text).toBe('Terjadi kesalahan di server');
  });
});
