// tests/unit/middlewares/logger.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import { EventEmitter } from 'events';

const require = createRequire(import.meta.url);
const fs = require('fs');
const path = require('path');
const logger = require('../../../middlewares/logger');
const metricsService = require('../../../services/metricsService');

describe('Unit Test: logger middleware', () => {
  beforeEach(() => {
    metricsService.resetMetrics();
  });

  it('memanggil next, memasang X-Request-Id, mencatat JSON log, dan menulis log file untuk route API', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const appendSpy = vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) => cb(null));

    const headers = {};
    const req = { method: 'GET', originalUrl: '/api/produk?token=rahasia', headers: {} };
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = vi.fn((k, v) => {
      headers[k] = v;
    });
    const next = vi.fn();

    logger(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(headers['X-Request-Id']).toMatch(/^req-[a-f0-9]{8}$/);
    expect(req.requestId).toBe(headers['X-Request-Id']);

    res.emit('finish');

    expect(logSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(logSpy.mock.calls[0][0]);
    expect(parsed).toMatchObject({
      request_id: req.requestId,
      method: 'GET',
      path: '/api/produk',
      status: 200,
    });
    expect(typeof parsed.timestamp).toBe('string');
    expect(typeof parsed.response_time_ms).toBe('number');
    expect(logSpy.mock.calls[0][0]).not.toContain('rahasia');

    expect(appendSpy).toHaveBeenCalledTimes(1);
    expect(appendSpy.mock.calls[0][0]).toBe(
      path.resolve(__dirname, '../../../logs/logProduk.txt')
    );
    expect(appendSpy.mock.calls[0][1]).toContain('"Produk response: 200"');

    const ringkasan = metricsService.ambilRingkasan();
    expect(ringkasan.total_requests).toBe(1);
    expect(ringkasan.status_counts['200']).toBe(1);
  });

  it('tidak menulis file log untuk route non-target', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const appendSpy = vi.spyOn(fs, 'appendFile').mockImplementation(() => {});

    const req = { method: 'GET', originalUrl: '/info-jurnal', headers: { 'x-request-id': 'req-custom123' } };
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = vi.fn();
    const next = vi.fn();

    logger(req, res, next);
    res.emit('finish');

    expect(req.requestId).toBe('req-custom123');
    expect(console.log).toHaveBeenCalledTimes(1);
    expect(appendSpy).not.toHaveBeenCalled();
  });

  it('mencatat error ke console.error jika penulisan log gagal', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((_file, _data, cb) =>
      cb(new Error('Disk penuh'))
    );

    const req = { method: 'POST', originalUrl: '/api/chat', headers: {} };
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = vi.fn();

    logger(req, res, vi.fn());
    res.emit('finish');

    expect(errorSpy).toHaveBeenCalledWith(
      'Gagal menulis log ke logChat.txt:',
      'Disk penuh'
    );
  });
});
