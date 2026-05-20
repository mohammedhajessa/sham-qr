import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = req.requestId ?? null;

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Invalid request',
      details: err.flatten(),
      requestId,
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.name,
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
      requestId,
    });
    return;
  }

  console.error('[unhandled]', err);
  res.status(500).json({
    error: 'InternalServerError',
    message: 'Something went wrong',
    requestId,
  });
};

// Must be a 3-arg RequestHandler so Express does not treat it as an error handler.
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: 'NotFound',
    message: 'Route not found',
    requestId: req.requestId ?? null,
  });
};
