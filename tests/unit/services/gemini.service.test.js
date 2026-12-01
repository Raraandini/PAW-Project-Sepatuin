// tests/unit/services/gemini.service.test.js
import { describe, it, expect, vi } from 'vitest';
import geminiService from '../../../services/gemini.service';
import Produk from '../../../models/produkModel';
import { sampleProducts } from '../../fixtures/products';

describe('Unit Test: gemini.service', () => {
  it('buildSystemInstruction menyertakan daftar produk dari database', async () => {
    vi.spyOn(Produk, 'getAll').mockResolvedValue(sampleProducts);

    const instruction = await geminiService.buildSystemInstruction();

    expect(Produk.getAll).toHaveBeenCalledTimes(1);
    expect(instruction).toContain('Urban Runner X1');
    expect(instruction).toContain('Classic White Sneaker');
  });
});
