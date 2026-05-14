import { describe, expect, it, vi } from "vitest";
import { withRetry } from "../../src/retry";

describe("withRetry - éxito inmediato", () => {
  it("retorna resultado sin reintentar si el primer intento funciona", async () => {
    const fn = vi.fn().mockResolvedValue("resultado");

    const result = await withRetry(fn, "test-op", { baseDelayMs: 1 });

    expect(result).toBe("resultado");
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("withRetry - errores transitorios", () => {
  it("reintenta errores de red sin status", async () => {
    const networkError = new Error("ECONNREFUSED");
    const fn = vi.fn()
      .mockRejectedValueOnce(networkError)
      .mockRejectedValueOnce(networkError)
      .mockResolvedValueOnce("ok");

    const result = await withRetry(fn, "test-op", { baseDelayMs: 1 });

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("reintenta errores 5xx", async () => {
    const error500 = Object.assign(new Error("Internal Server Error"), { status: 500 });
    const fn = vi.fn().mockRejectedValueOnce(error500).mockResolvedValueOnce("ok");

    const result = await withRetry(fn, "test-op", { baseDelayMs: 1 });

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("reintenta rate limit 403 con header remaining 0", async () => {
    const rateLimit = Object.assign(new Error("rate limit"), {
      status: 403,
      response: { headers: { "x-ratelimit-remaining": "0" } }
    });
    const fn = vi.fn().mockRejectedValueOnce(rateLimit).mockResolvedValueOnce("ok");

    const result = await withRetry(fn, "test-op", { baseDelayMs: 1 });

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("falla después de maxAttempts", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("siempre falla"));

    await expect(withRetry(fn, "test-op", { maxAttempts: 3, baseDelayMs: 1 })).rejects.toThrow(
      "siempre falla"
    );
    expect(fn).toHaveBeenCalledTimes(3);
  });
});

describe("withRetry - errores no reintentables", () => {
  it.each([401, 403, 404, 422])("no reintenta status %s", async (status) => {
    const error = Object.assign(new Error(`status ${status}`), { status });
    const fn = vi.fn().mockRejectedValue(error);

    await expect(withRetry(fn, "test-op", { baseDelayMs: 1 })).rejects.toMatchObject({
      status
    });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
