import { describe, expect, it, vi } from "vitest";
import type { Octokit } from "@octokit/rest";
import { handleCreateRepository } from "../../src/tools/create-repository";
import { handleGetRepository } from "../../src/tools/get-repository";

function createMockGitHub(): Octokit {
  return {
    repos: {
      createForAuthenticatedUser: vi.fn().mockResolvedValue({
        data: {
          name: "test-mcp",
          description: "Repo de prueba",
          html_url: "https://github.com/user/test-mcp",
          private: false
        }
      }),
      get: vi.fn().mockResolvedValue({
        data: {
          name: "test-mcp",
          full_name: "user/test-mcp",
          description: "Repo de prueba",
          html_url: "https://github.com/user/test-mcp",
          private: false,
          default_branch: "main"
        }
      })
    }
  } as unknown as Octokit;
}

describe("repository tools", () => {
  it("create_repository crea un repo usando Octokit mockeado", async () => {
    const github = createMockGitHub();

    const result = await handleCreateRepository(
      { name: "test-mcp", private: false, autoInit: true },
      github
    );

    expect(github.repos.createForAuthenticatedUser).toHaveBeenCalledWith(
      expect.objectContaining({ name: "test-mcp", private: false, auto_init: true })
    );
    expect(result.content[0].text).toContain("test-mcp");
  });

  it("get_repository obtiene un repo usando Octokit mockeado", async () => {
    const github = createMockGitHub();

    const result = await handleGetRepository({ owner: "user", repo: "test-mcp" }, github);

    expect(github.repos.get).toHaveBeenCalledWith(
      expect.objectContaining({ owner: "user", repo: "test-mcp" })
    );
    expect(result.content[0].text).toContain("user/test-mcp");
  });
});
