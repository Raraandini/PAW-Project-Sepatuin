// tests/unit/services/gemini.service.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { sampleProducts } from '../../fixtures/products';

// Gunakan require (CommonJS) agar vi.spyOn mengarah ke objek module.exports yang sama
// dengan yang di-require di dalam services/gemini.service.js
const require = createRequire(import.meta.url);
const geminiService = require('../../../services/gemini.service');
const Produk = require('../../../models/produkModel');

describe('Unit Test: gemini.service', () => {
  it('buildSystemInstruction menyertakan daftar produk dari database', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

    const instruction = await geminiService.buildSystemInstruction();

    expect(Produk.getAll).toHaveBeenCalledTimes(1);
    expect(instruction).toContain('Urban Runner X1');
    expect(instruction).toContain('Classic White Sneaker');
  });
});
