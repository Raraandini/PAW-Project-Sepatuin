// tests/unit/utils/formatRupiah.test.js
import { describe, it, expect } from 'vitest';
import formatRupiah from '../../../utils/formatRupiah';

describe('Unit Test: formatRupiah', () => {
  it('memformat angka menjadi format Rupiah Indonesia', () => {
    const result = formatRupiah(550000);
    expect(result).toContain('Rp');
    expect(result).toContain('550.000');
  });

  it('memformat angka 0 dengan benar', () => {
    const result = formatRupiah(0);
    expect(result).toContain('Rp');
    expect(result).toContain('0');
  });
});
