// tests/keamanan/xss.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import express from 'express';
import request from 'supertest';

const require = createRequire(import.meta.url);
const apiRoutes = require('../../routes/apiRoutes');
const Komentar = require('../../models/komentarModel');
const { securityHeaders, KEBIJAKAN_CSP } = require('../../middlewares/securityHeaders');

function buildApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use(securityHeaders);
  app.use('/api', apiRoutes);
  return app;
}

describe('Keamanan XSS & Output', () => {
  it("komentar berisi <script>alert('XSS dari ' + document.cookie)</script> ditolak 400", async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/produk/1/komentar')
      .send({ isi: "<script>alert('XSS dari ' + document.cookie)</script>", rating: 5 });

    expect(res.status).toBe(400);
  });

  it('komentar berisi atribut onerror ditolak 400 oleh server', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/produk/1/komentar')
      .send({ isi: '<img src=x onerror=alert(1)>', rating: 5 });

    expect(res.status).toBe(400);
  });

  it('komentar berisi atribut onmouseover ditolak 400 oleh server', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/produk/1/komentar')
      .send({ isi: '<div onmouseover="alert(1)">tes</div>', rating: 5 });

    expect(res.status).toBe(400);
  });

  it('tes statis: views/homepage.ejs memakai textContent untuk data dinamis dan tidak assign innerHTML dari data server', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'views/homepage.ejs'), 'utf8');
    expect(html).toContain('isi.textContent = k.isi');
    expect(html).toContain('bubble.textContent = text');
    expect(html).not.toMatch(/\.innerHTML\s*=\s*(k\.|p\.|data\.)/);
  });

  it('respons membawa header Content-Security-Policy dan X-Content-Type-Options', async () => {
    vi.spyOn(Komentar, 'produkAda').mockResolvedValue(true);
    vi.spyOn(Komentar, 'getByProduk').mockResolvedValue([]);
    const app = buildApp();

    const res = await request(app).get('/api/produk/1/komentar');

    expect(res.headers['content-security-policy']).toBe(KEBIJAKAN_CSP);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
