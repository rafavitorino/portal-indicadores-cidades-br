export class AppError extends Error {
  public readonly statusCode: number;
  public readonly error: string;

  constructor(statusCode: number, error: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.error = error;
    this.name = 'AppError';
    // Restore prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function invalidCodigoIbge(): AppError {
  return new AppError(
    400,
    'INVALID_CODIGO_IBGE',
    'O Código IBGE deve conter exatamente 7 dígitos numéricos.'
  );
}

export function invalidQuery(): AppError {
  return new AppError(
    400,
    'INVALID_QUERY',
    "O parâmetro 'q' deve ter no mínimo 3 caracteres."
  );
}

export function municipioNotFound(codigoIbge: string): AppError {
  return new AppError(
    404,
    'MUNICIPIO_NOT_FOUND',
    `Nenhum município encontrado com o Código IBGE '${codigoIbge}'.`
  );
}

export function databaseUnavailable(): AppError {
  return new AppError(
    503,
    'DATABASE_UNAVAILABLE',
    'Banco de dados indisponível.'
  );
}
