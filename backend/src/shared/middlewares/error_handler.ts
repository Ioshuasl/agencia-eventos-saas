import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { UniqueConstraintError, ValidationError as SequelizeValidationError } from 'sequelize';
import { AppError } from '../utils/app_error.js';

function formatZodErrors(error: ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

function formatSequelizeValidation(error: SequelizeValidationError): { path: string; message: string }[] {
  return error.errors.map((e) => ({
    path: e.path ?? 'campo',
    message: e.message,
  }));
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.errors !== undefined ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Dados inválidos',
      errors: formatZodErrors(err),
    });
    return;
  }

  if (err instanceof SequelizeValidationError) {
    res.status(400).json({
      message: 'Dados inválidos',
      errors: formatSequelizeValidation(err),
    });
    return;
  }

  if (err instanceof UniqueConstraintError) {
    res.status(409).json({
      message: 'Registro duplicado',
      errors: err.errors?.map((e) => ({
        path: e.path ?? 'campo',
        message: e.message,
      })),
    });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Erro interno do servidor' });
};
