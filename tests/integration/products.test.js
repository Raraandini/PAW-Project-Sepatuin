// tests/integration/products.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import apiRoutes from '../../routes/apiRoutes';
import Produk from '../../models/produkModel';
import { sampleProducts, newProductPayload } from '../fixtures/products';

function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api', apiRoutes);
  return app;
}

describe('Integration Test: /api/produk', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/produk mengembalikan status 200 dan array produk', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);
    const app = buildTestApp();

    const res = await request(app).get('/api/produk');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);
  });

  it('GET /api/produk/:id mengembalikan detail produk', async () => {
    vi.spyOn(Produk, 'getById').mockResolvedValue(sampleProducts[0]);
    const app = buildTestApp();

    const res = await request(app).get('/api/produk/1');

    expect(res.status).toBe(200);
    expect(res.body.nama).toBe('Urban Runner X1');
  });

  it('POST /api/produk membuat produk baru', async () => {
    const created = { id: 3, ...newProductPayload };
    vi.spyOn(Produk, 'create').mockResolvedValue(created);
    const app = buildTestApp();

    const res = await request(app).post('/api/produk').send(newProductPayload);

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('ok');
    expect(res.body.data.nama).toBe('Speed Pro 2026');
  });

  it('DELETE /api/produk/:id menghapus produk', async () => {
    vi.spyOn(Produk, 'remove').mockResolvedValue(true);
    const app = buildTestApp();

    const res = await request(app).delete('/api/produk/1');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
