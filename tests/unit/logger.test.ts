import { describe, expect, it, vi } from "vitest";

describe("logger - stderr y sanitización", () => {
  it("usa console.error y redacta tokens de GitHub en strings", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { logger } = await import("../../src/logger");

    logger.error("Error con token", "ghp_AbCdEfGhIjKlMnOpQrStUvWxYz12345678");

    const loggedOutput = consoleSpy.mock.calls.flat().join(" ");
    expect(loggedOutput).toContain("[REDACTED_TOKEN]");
    expect(loggedOutput).not.toMatch(/ghp_[A-Za-z0-9_]+/);

    consoleSpy.mockRestore();
  });

  it("redacta campos sensibles en objetos", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { logger } = await import("../../src/logger");

    logger.error("Error con auth", {
      authorization: "Bearer secreto",
      token: "abc123",
      status: 401
    });

    const loggedOutput = consoleSpy.mock.calls.flat().join(" ");
    expect(loggedOutput).toContain("[REDACTED]");
    expect(loggedOutput).not.toContain("Bearer secreto");
    expect(loggedOutput).not.toContain("abc123");

    consoleSpy.mockRestore();
  });
});
