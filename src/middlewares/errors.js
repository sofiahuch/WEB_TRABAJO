// Error con código HTTP asociado
export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFound(req, res) {
  res.status(404).json({ data: null, message: null, error: { code: 404, message: 'Recurso no encontrado' } });
}

// Middleware de error: nunca exponemos trazas ni mensajes internos al cliente
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // JSON mal formado en el body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ data: null, message: null, error: { code: 400, message: 'JSON inválido' } });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      data: null,
      message: null,
      error: { code: err.status, message: err.message, ...(err.details && { details: err.details }) },
    });
  }

  // Violación de unicidad en PostgreSQL
  if (err.code === '23505') {
    return res.status(409).json({ data: null, message: null, error: { code: 409, message: 'El recurso ya existe' } });
  }

  console.error(err);
  res.status(500).json({ data: null, message: null, error: { code: 500, message: 'Error interno del servidor' } });
}
