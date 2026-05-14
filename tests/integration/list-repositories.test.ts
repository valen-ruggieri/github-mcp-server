import { Octokit } from "@octokit/rest";
import { describe, expect, it, vi } from "vitest";
import { handleListRepositories } from "../../src/tools/list-repositories";

function createMockGitHub(overrides: Partial<Octokit["repos"]> = {}): Octokit {
  return {
    repos: {
      listForAuthenticatedUser: vi.fn().mockResolvedValue({
        data: [
          {
            name: "repo-test",
            description: "Test repository",
            html_url: "https://github.com/user/repo-test",
            private: false,
            updated_at: "2024-01-01T00:00:00Z"
          }
        ]
      }),
      ...overrides
    }
  } as unknown as Octokit;
}

describe("handleListRepositories - casos felices", () => {
  it("retorna lista de repos con estructura correcta", async () => {
    const github = createMockGitHub();
    const result = await handleListRepositories({ type: "all", sort: "updated" }, github);

    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe("text");

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed[0]).toHaveProperty("name", "repo-test");
    expect(parsed[0]).toHaveProperty("url");
  });

  it("llama a la API con los parámetros correctos", async () => {
    const mockFn = vi.fn().mockResolvedValue({ data: [] });
    const github = createMockGitHub({ listForAuthenticatedUser: mockFn });

    await handleListRepositories({ type: "public", sort: "created" }, github);

    expect(mockFn).toHaveBeenCalledWith(
      expect.objectContaining({ type: "public", sort: "created", per_page: 100 })
    );
  });
});

describe("handleListRepositories - error 401 token inválido", () => {
  it("transforma error 401 en mensaje accionable para el LLM", async () => {
    const error401 = Object.assign(new Error("Bad credentials"), {
      status: 401,
      name: "HttpError"
    });

    const github = createMockGitHub({
      listForAuthenticatedUser: vi.fn().mockRejectedValue(error401)
    });

    const result = await handleListRepositories({ type: "all", sort: "updated" }, github);

    expect(result.content[0].text).toMatch(/token|credencial|autenticaci/i);
    expect(result.content[0].text).not.toContain("HttpError");
    expect(result.content[0].text).not.toContain("stack");
    expect(result.content[0].text).not.toMatch(/ghp_[a-zA-Z0-9]+/);
  });

  it("el mensaje 401 le indica al usuario qué hacer", async () => {
    const error401 = Object.assign(new Error("Bad credentials"), { status: 401 });
    const github = createMockGitHub({
      listForAuthenticatedUser: vi.fn().mockRejectedValue(error401)
    });

    const result = await handleListRepositories({ type: "all", sort: "updated" }, github);
    const text = result.content[0].text.toLowerCase();

    const tieneAccion =
      text.includes("verif") ||
      text.includes("configur") ||
      text.includes("renuev") ||
      text.includes("válido");

    expect(tieneAccion).toBe(true);
  });
});

describe("handleListRepositories - error 403 rate limit", () => {
  it("transforma rate limit en mensaje con instrucción de espera", async () => {
    const errorRateLimit = Object.assign(new Error("API rate limit exceeded"), {
      status: 403,
      response: {
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 3600)
        }
      }
    });

    const github = createMockGitHub({
      listForAuthenticatedUser: vi.fn().mockRejectedValue(errorRateLimit)
    });

    const result = await handleListRepositories({ type: "all", sort: "updated" }, github);
    const text = result.content[0].text.toLowerCase();

    expect(text).toMatch(/rate.?limit|límite|limite/i);
    const sugiere = text.includes("esper") || text.includes("reintent") || text.includes("minut");
    expect(sugiere).toBe(true);
  });

  it("distingue rate limit de forbidden genérico", async () => {
    const errorForbidden = Object.assign(new Error("Forbidden"), {
      status: 403,
      response: { headers: {} }
    });

    const github = createMockGitHub({
      listForAuthenticatedUser: vi.fn().mockRejectedValue(errorForbidden)
    });

    const result = await handleListRepositories({ type: "all", sort: "updated" }, github);
    const text = result.content[0].text.toLowerCase();

    expect(text).not.toMatch(/rate.?limit/i);
    expect(text).toMatch(/permiso|acceso|autoriza|forbidden/i);
  });
});
