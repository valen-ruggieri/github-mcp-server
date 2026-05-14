import { logger } from "./logger.js";

interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}

interface RetryableError {
  status?: number;
  response?: {
    headers?: Record<string, string | undefined>;
  };
}

function isRetryable(error: unknown): boolean {
  const err = error as RetryableError;

  if (!err?.status) {
    return true;
  }

  const isRateLimit =
    err.status === 403 &&
    err.response?.headers?.["x-ratelimit-remaining"] === "0";

  if (isRateLimit) {
    return true;
  }

  if ([401, 403, 404, 422].includes(err.status)) {
    return false;
  }

  return err.status >= 500;
}

function getRetryDelay(attempt: number, baseDelayMs: number, maxDelayMs: number): number {
  return Math.min(baseDelayMs * 2 ** (attempt - 1), maxDelayMs);
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  operationName: string,
  options: RetryOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 4;
  const baseDelayMs =
    options.baseDelayMs ?? (process.env.NODE_ENV === "test" ? 1 : 1000);
  const maxDelayMs = options.maxDelayMs ?? 10000;

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const result = await operation();

      if (attempt > 1) {
        logger.info(`${operationName} exitoso en intento ${attempt}`);
      }

      return result;
    } catch (error) {
      lastError = error;

      if (!isRetryable(error)) {
        logger.warn(`${operationName} falló con error no reintentable`, {
          status: (error as RetryableError)?.status,
          attempt,
        });
        throw error;
      }

      if (attempt === maxAttempts) {
        logger.error(`${operationName} falló después de ${maxAttempts} intentos`, {
          status: (error as RetryableError)?.status,
        });
        break;
      }

      const delay = getRetryDelay(attempt, baseDelayMs, maxDelayMs);
      logger.warn(`${operationName} falló en intento ${attempt}/${maxAttempts}. Reintentando.`, {
        status: (error as RetryableError)?.status,
        delayMs: delay,
      });
      await sleep(delay);
    }
  }

  throw lastError;
}
