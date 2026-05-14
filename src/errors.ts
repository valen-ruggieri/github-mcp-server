export class MCPError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly actionable: string
  ) {
    super(message);
    this.name = "MCPError";
  }
}

export class ValidationError extends MCPError {
  constructor(message = "Input inválido para la tool.") {
    super(
      message,
      "VALIDATION_ERROR",
      "Revisá los campos requeridos, los tipos de datos y los valores permitidos antes de volver a ejecutar la tool."
    );
    this.name = "ValidationError";
  }
}

export class GitHubAPIError extends MCPError {
  constructor(
    message: string,
    code: string,
    actionable: string,
    public readonly status?: number
  ) {
    super(message, code, actionable);
    this.name = "GitHubAPIError";
  }
}

export class AuthenticationError extends GitHubAPIError {
  constructor() {
    super(
      "Token de GitHub inválido o expirado.",
      "AUTHENTICATION_ERROR",
      "Verificá que GITHUB_TOKEN esté configurado correctamente y sea un token válido con los scopes necesarios.",
      401
    );
    this.name = "AuthenticationError";
  }
}

export class RateLimitError extends GitHubAPIError {
  constructor(resetAt?: number) {
    const resetMessage = resetAt
      ? ` Podés reintentar después de ${new Date(resetAt * 1000).toLocaleTimeString("es-AR")}.`
      : " Esperá unos minutos antes de reintentar.";

    super(
      "Límite de requests de GitHub alcanzado.",
      "RATE_LIMIT_ERROR",
      `Alcanzaste el límite de la API de GitHub.${resetMessage}`,
      403
    );
    this.name = "RateLimitError";
  }
}

export class NetworkError extends MCPError {
  constructor(message = "No se pudo conectar con la API de GitHub.") {
    super(
      message,
      "NETWORK_ERROR",
      "Verificá tu conexión a internet y volvé a intentarlo."
    );
    this.name = "NetworkError";
  }
}
