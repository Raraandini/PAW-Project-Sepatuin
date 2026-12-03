// tests/unit/middlewares/logger.test.js
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { EventEmitter } from 'events';

const require = createRequire(import.meta.url);
const fs = require('fs');
const path = require('path');
const logger = require('../../../middlewares/logger');

describe('Unit Test: logger middleware', () => {
  it('memanggil next dan menulis log file saat response API selesai', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const appendSpy = vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb(null));

    const req = { method: 'GET', originalUrl: '/api/produk' };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    logger(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    res.emit('finish');

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('GET /api/produk 200'));
    expect(appendSpy).toHaveBeenCalledTimes(1);
    expect(appendSpy.mock.calls[0][0]).toBe(
      path.resolve(__dirname, '../../../middlewares/logProduk.txt')
    );
    expect(appendSpy.mock.calls[0][1]).toContain('"Produk response: 200"');
  });

  it('tidak menulis file log untuk route non-target', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const appendSpy = vi.spyOn(fs, 'appendFile').mockImplementation(() => {});

    const req = { method: 'GET', originalUrl: '/info-jurnal' };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    logger(req, res, next);
    res.emit('finish');

    expect(console.log).toHaveBeenCalledTimes(1);
    expect(appendSpy).not.toHaveBeenCalled();
  });

  it('mencatat error ke console.error jika penulisan log gagal', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) =>
      cb(new Error('Disk penuh'))
    );

    const req = { method: 'POST', originalUrl: '/api/chat' };
    const res = new EventEmitter();
    res.statusCode = 200;

    logger(req, res, vi.fn());
    res.emit('finish');

    expect(errorSpy).toHaveBeenCalledWith(
      'Gagal menulis log ke logChat.txt:',
      'Disk penuh'
    );
  });
});
