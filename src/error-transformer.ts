import { z } from "zod";
import {
  AuthenticationError,
  GitHubAPIError,
  NetworkError,
  RateLimitError,
  ValidationError
} from "./errors.js";

interface GitHubLikeError {
  status?: number;
  message?: string;
  response?: {
    headers?: Record<string, string | undefined>;
  };
}

export function transformToolError(error: unknown): string {
  if (error instanceof z.ZodError) {
    const validationError = new ValidationError();
    const fields = error.issues.map((issue) => issue.path.join(".") || "input").join(", ");
    return `${validationError.message} ${validationError.actionable} Campos con problemas: ${fields}.`;
  }

  return transformGitHubError(error);
}

export function transformGitHubError(error: unknown): string {
  const err = error as GitHubLikeError;

  if (err?.status === 401) {
    const authError = new AuthenticationError();
    return `${authError.message} ${authError.actionable}`;
  }

  if (err?.status === 403) {
    const remaining = err.response?.headers?.["x-ratelimit-remaining"];
    const reset = err.response?.headers?.["x-ratelimit-reset"];

    if (remaining === "0") {
      const rateLimitError = new RateLimitError(reset ? Number.parseInt(reset, 10) : undefined);
      return `${rateLimitError.message} ${rateLimitError.actionable}`;
    }

    const forbiddenError = new GitHubAPIError(
      "Sin permisos para realizar esta acción.",
      "FORBIDDEN_ERROR",
      "Verificá los scopes de tu token de GitHub. Necesitás permisos suficientes para esta operación.",
      403
    );
    return `${forbiddenError.message} ${forbiddenError.actionable}`;
  }

  if (err?.status === 404) {
    return "El recurso solicitado no existe en GitHub. Verificá que owner, repositorio y path sean correctos.";
  }

  if (err?.status === 422) {
    return "GitHub rechazó la solicitud por datos inválidos. Si el recurso ya existe, elegí un nombre diferente o ajustá los datos enviados.";
  }

  if (error instanceof Error && isNetworkErrorMessage(error.message)) {
    const networkError = new NetworkError();
    return `${networkError.message} ${networkError.actionable}`;
  }

  return "Ocurrió un error inesperado al comunicarse con GitHub. Intentá nuevamente en unos momentos.";
}

function isNetworkErrorMessage(message: string) {
  return ["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "ECONNRESET"].some((code) =>
    message.includes(code)
  );
}
