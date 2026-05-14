import { describe, expect, it } from "vitest";
import { z } from "zod";
import { transformGitHubError, transformToolError } from "../../src/error-transformer";

describe("transformGitHubError - lenguaje natural seguro", () => {
  it("traduce 401 a un mensaje accionable sobre token", () => {
    const result = transformGitHubError({ status: 401, message: "Bad credentials" });

    expect(result).toMatch(/token|GITHUB_TOKEN|válido/i);
    expect(result).not.toContain("Bad credentials");
    expect(result).not.toContain("stack");
  });

  it("detecta rate limit en 403 por header x-ratelimit-remaining", () => {
    const result = transformGitHubError({
      status: 403,
      response: { headers: { "x-ratelimit-remaining": "0" } }
    });

    expect(result).toMatch(/límite|rate.?limit/i);
    expect(result).toMatch(/esper|reintent/i);
  });

  it("distingue 403 genérico de rate limit", () => {
    const result = transformGitHubError({
      status: 403,
      response: { headers: {} }
    });

    expect(result).not.toMatch(/rate.?limit/i);
    expect(result).toMatch(/permiso|scope/i);
  });

  it("traduce 404 a verificar owner, repo o path", () => {
    const result = transformGitHubError({ status: 404, message: "Not Found" });

    expect(result).toMatch(/no existe|owner|repositorio|path/i);
    expect(result).toMatch(/verific/i);
  });

  it("traduce 422 a datos inválidos o recurso existente", () => {
    const result = transformGitHubError({ status: 422, message: "Validation Failed" });

    expect(result).toMatch(/inválid|existe|diferente/i);
  });

  it("detecta errores de red", () => {
    const result = transformGitHubError(new Error("connect ECONNREFUSED 140.82.114.4:443"));

    expect(result).toMatch(/conectar|conexión|internet/i);
  });

  it("usa fallback seguro sin exponer detalles internos", () => {
    const result = transformGitHubError(new Error("ghp_1234567890SUPERSECRETO stack interno"));

    expect(result).toMatch(/error inesperado/i);
    expect(result).not.toContain("ghp_");
    expect(result).not.toContain("stack interno");
  });

  it("transforma errores Zod en ValidationError accionable", () => {
    const schema = z.object({
      owner: z.string(),
      title: z.string().min(1)
    });
    const parsed = schema.safeParse({ title: "" });
    if (parsed.success) {
      throw new Error("El test necesita un input inválido");
    }

    const result = transformToolError(parsed.error);

    expect(result).toMatch(/input inválido|campos|required|requeridos/i);
    expect(result).toMatch(/owner|title/i);
    expect(result).not.toContain("ZodError");
    expect(result).not.toContain("stack");
  });
});
