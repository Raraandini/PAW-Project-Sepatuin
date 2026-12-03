// tests/unit/middlewares/validateChatInput.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const validateChatInput = require('../../../middlewares/validateChatInput');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: validateChatInput middleware', () => {
  it('meneruskan request jika message valid dan membersihkan spasi tepi', () => {
    const req = { body: { message: '  Apakah stok Urban Runner X1 masih ada?  ' } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(req.cleanMessage).toBe('Apakah stok Urban Runner X1 masih ada?');
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('menerima message tepat 500 karakter setelah di-trim', () => {
    const message500 = `  ${'a'.repeat(500)}  `;
    const req = { body: { message: message500 } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(req.cleanMessage).toHaveLength(500);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([
    { label: 'body kosong', body: undefined },
    { label: 'message angka', body: { message: 12345 } },
    { label: 'message null', body: { message: null } },
    { label: 'message array', body: { message: ['halo'] } },
  ])('mengembalikan 400 jika $label (bukan teks)', ({ body }) => {
    const req = { body };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Field "message" wajib berupa teks.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('mengembalikan 400 jika message kosong atau hanya spasi', () => {
    const req = { body: { message: '   \n\t  ' } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Pesan tidak boleh kosong.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('mengembalikan 400 jika message melebihi 500 karakter', () => {
    const req = { body: { message: 'x'.repeat(501) } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Pesan terlalu panjang (maksimal 500 karakter).',
    });
    expect(next).not.toHaveBeenCalled();
  });
});
