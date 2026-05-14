const isDevelopment = process.env.NODE_ENV === "development";

export const logger = {
  debug(message: string, data?: unknown) {
    if (isDevelopment) {
      console.error(`[DEBUG] ${message}`, data !== undefined ? JSON.stringify(sanitize(data)) : "");
    }
  },

  info(message: string, data?: unknown) {
    console.error(`[INFO] ${message}`, data !== undefined ? JSON.stringify(sanitize(data)) : "");
  },

  warn(message: string, data?: unknown) {
    console.error(`[WARN] ${message}`, data !== undefined ? JSON.stringify(sanitize(data)) : "");
  },

  error(message: string, data?: unknown) {
    console.error(`[ERROR] ${message}`, data !== undefined ? JSON.stringify(sanitize(data)) : "");
  }
};

function sanitize(data: unknown): unknown {
  if (typeof data === "string") {
    return data
      .replace(/gh[pousr]_[A-Za-z0-9_]+/g, "[REDACTED_TOKEN]")
      .replace(/github_pat_[A-Za-z0-9_]+/g, "[REDACTED_TOKEN]");
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitize(item));
  }

  if (data && typeof data === "object") {
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).map(([key, value]) => {
        if (["token", "password", "secret", "key", "auth", "authorization"].includes(key.toLowerCase())) {
          return [key, "[REDACTED]"];
        }

        return [key, sanitize(value)];
      })
    );
  }

  return data;
}
