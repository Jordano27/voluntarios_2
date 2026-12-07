import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger.js';

export function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);

  res.once('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const log = {
      requestId: req.id,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    };
    const message =
      res.locals.logMessage || `Requisição ${req.method} ${req.path} respondida com HTTP ${res.statusCode}.`;

    if (res.statusCode >= 500) logger.error(message, log);
    else if (res.statusCode >= 400) logger.warn(message, log);
    else logger.info(message, log);
  });

  next();
}
