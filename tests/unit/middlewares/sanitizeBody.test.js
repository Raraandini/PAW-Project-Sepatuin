// tests/unit/middlewares/sanitizeBody.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sanitizeBody = require('../../../middlewares/sanitizeBody');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: sanitizeBody middleware', () => {
  it('membersihkan spasi tepi, karakter kontrol, skema URI berbahaya, dan key prototype pollution', () => {
    const req = {
      body: JSON.parse(`{
        "nama": "  Sepatu Keren\\u0000  ",
        "gambar": "javascript:alert(1)",
        "ukuran": [" 40 ", "41"],
        "harga": 250000,
        "aktif": true,
        "__proto__": {"polluted": true},
        "nested": {"isi": "  halo dunia  "}
      }`),
    };
    const res = createMockRes();
    const next = vi.fn();

    sanitizeBody(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(req.body.nama).toBe('Sepatu Keren');
    expect(req.body.gambar).toBe('alert(1)');
    expect(req.body.ukuran).toEqual(['40', '41']);
    expect(req.body.harga).toBe(250000);
    expect(req.body.aktif).toBe(true);
    expect(Object.prototype.hasOwnProperty.call(req.body, '__proto__')).toBe(false);
    expect(req.body.nested.isi).toBe('halo dunia');
  });

  it('meneruskan request jika req.body kosong atau undefined', () => {
    const req = { body: undefined };
    const res = createMockRes();
    const next = vi.fn();

    sanitizeBody(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it.each([
    { label: 'tag script', body: { isi: '<script>alert(1)</script>' } },
    { label: 'tag img', body: { nama: '<img src=x onerror=alert(1)>' } },
    { label: 'atribut event handler', body: { isi: 'tes onerror=alert(1)' } },
  ])('mengembalikan 400 jika mengandung $label', ({ body }) => {
    const req = { body };
    const res = createMockRes();
    const next = vi.fn();

    sanitizeBody(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Input tidak boleh mengandung tag HTML atau atribut event berbahaya',
    });
    expect(next).not.toHaveBeenCalled();
  });
});
