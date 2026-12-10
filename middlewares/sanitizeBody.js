// Middleware sanitasi request body: membersihkan karakter kontrol, whitespace,
// skema URI berbahaya, prototype pollution, serta menolak payload tag HTML/XSS.

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const HTML_TAG_PATTERN = /[<>]/;
const EVENT_HANDLER_PATTERN = /\bon\w+\s*=/i;
const DANGEROUS_URI_PATTERN = /\b(javascript|vbscript|data\s*:\s*text\/html)\s*:/gi;

function sanitizeString(value) {
  return value
    // Hapus null byte & karakter kontrol (pertahankan \t, \n, \r)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Hapus skema URI berbahaya (mis. javascript:, vbscript:, data:text/html)
    .replace(DANGEROUS_URI_PATTERN, '')
    .trim();
}

function containsUnsafeMarkup(value) {
  if (typeof value === 'string') {
    return HTML_TAG_PATTERN.test(value) || EVENT_HANDLER_PATTERN.test(value);
  }
  if (Array.isArray(value)) {
    return value.some(containsUnsafeMarkup);
  }
  if (value !== null && typeof value === 'object') {
    return Object.keys(value).some((key) => !DANGEROUS_KEYS.has(key) && containsUnsafeMarkup(value[key]));
  }
  return false;
}

function sanitizeValue(value) {
  if (typeof value === 'string') {
    return sanitizeString(value);
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value !== null && typeof value === 'object') {
    const cleanObj = {};
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      cleanObj[key] = sanitizeValue(value[key]);
    }
    return cleanObj;
  }

  return value;
}

function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
    if (containsUnsafeMarkup(req.body)) {
      return res.status(400).json({
        status: 'error',
        message: 'Input tidak boleh mengandung tag HTML atau atribut event berbahaya',
      });
    }
  }
  next();
}

module.exports = sanitizeBody;
module.exports.sanitizeValue = sanitizeValue;
module.exports.sanitizeString = sanitizeString;
module.exports.containsUnsafeMarkup = containsUnsafeMarkup;
