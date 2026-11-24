'use strict';

class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const E = {
  badRequest: (message = 'Permintaan tidak valid.', details) => new HttpError(400, 'BAD_REQUEST', message, details),
  unauthorized: (message = 'Sesi tidak valid. Silakan login kembali.') => new HttpError(401, 'UNAUTHORIZED', message),
  forbidden: (message = 'Anda tidak punya akses ke fitur ini.', code = 'FORBIDDEN') => new HttpError(403, code, message),
  notFound: (message = 'Data tidak ditemukan.') => new HttpError(404, 'NOT_FOUND', message),
  conflict: (code, message) => new HttpError(409, code, message),
  validation: (details, message = 'Data yang dikirim tidak valid.') => new HttpError(422, 'VALIDATION_ERROR', message, details),
  tooMany: (message, retryAfterSeconds) => {
    const e = new HttpError(429, 'TOO_MANY_REQUESTS', message);
    e.retryAfter = retryAfterSeconds;
    return e;
  },
};

module.exports = { HttpError, E };
