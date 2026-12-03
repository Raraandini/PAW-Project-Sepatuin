// tests/unit/utils/formatRupiah.test.js
import { describe, it, expect } from 'vitest';
import formatRupiah from '../../../utils/formatRupiah';

describe('Unit Test: formatRupiah', () => {
  it('memformat angka menjadi format Rupiah Indonesia', () => {
    const result = formatRupiah(550000);
    expect(result).toBe('Rp 550.000');
  });

  it('memformat angka 0 dengan benar', () => {
    const result = formatRupiah(0);
    expect(result).toBe('Rp 0');
  });

  it('memformat string numerik menjadi format Rupiah', () => {
    const result = formatRupiah('1250000');
    expect(result).toBe('Rp 1.250.000');
  });

  it('memformat angka negatif dengan tanda minus', () => {
    const result = formatRupiah(-50000);
    expect(result).toBe('Rp -50.000');
  });

  it('mengembalikan Rp NaN jika input bukan angka valid', () => {
    const result = formatRupiah('bukan-angka');
    expect(result).toBe('Rp NaN');
  });
});
