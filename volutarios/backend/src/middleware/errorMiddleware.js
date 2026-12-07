import { logger } from '../config/logger.js';

export function notFound(req, _res, next) {
  const error = new Error(`Rota não encontrada: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(error, req, res, _next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Erro interno do servidor.';
  let details = error.details;

  if (error.code === 'ER_DUP_ENTRY' || error.code === 'P2002') {
    statusCode = 409;
    message = 'Já existe um registro com um dos valores informados.';
  }

  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'P2003') {
    statusCode = 422;
    message = 'O registro relacionado não existe.';
  }

  if (statusCode >= 500) {
    message = 'Erro interno do servidor.';
    details = undefined;
  }

  const logMessage = res.locals.logAction
    ? `Falha ao ${res.locals.logAction}.`
    : `Falha ao processar a requisição ${req.method} ${req.path} com HTTP ${statusCode}.`;
  res.locals.logMessage = logMessage;
  logger[statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info'](logMessage, {
    requestId: req.id,
    method: req.method,
    path: req.path,
    statusCode,
    errorName: error.name,
    errorMessage: error.message,
    ...(statusCode >= 500 ? { errorStack: error.stack } : {}),
  });

  res.status(statusCode).json({
    error: message,
    ...(details ? { details } : {}),
  });
}
