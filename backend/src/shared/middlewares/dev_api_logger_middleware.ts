import type { NextFunction, Request, Response } from 'express';
import {
  extractErrorDetail,
  isDevApiLoggingEnabled,
  logDevApiRequest,
  parseResponseBody,
  sanitizeBodyForLog,
} from '../utils/dev_api_logger.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Registra cada requisição HTTP quando `NODE_ENV=development`.
 * Exibe método, path, status, duração e detalhe de erro (4xx/5xx).
 */
export function devApiLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!isDevApiLoggingEnabled()) {
    next();
    return;
  }

  const startedAt = Date.now();
  let responseBody: unknown;

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    responseBody = body;
    return originalJson(body);
  }) as Response['json'];

  const originalSend = res.send.bind(res);
  res.send = ((body?: unknown) => {
    if (body !== undefined) {
      responseBody = parseResponseBody(body);
    }
    return originalSend(body);
  }) as Response['send'];

  res.on('finish', () => {
    const status = res.statusCode;
    const ok = status >= 200 && status < 400;
    const parsedBody = parseResponseBody(responseBody);

    logDevApiRequest({
      method: req.method,
      path: req.originalUrl || req.url,
      status,
      durationMs: Date.now() - startedAt,
      ok,
      userId: req.user?.id,
      requestBody:
        MUTATING_METHODS.has(req.method) && req.body && Object.keys(req.body).length > 0
          ? sanitizeBodyForLog(req.body)
          : undefined,
      responseBody: ok ? undefined : parsedBody,
      error: ok ? undefined : extractErrorDetail(parsedBody),
    });
  });

  next();
}
