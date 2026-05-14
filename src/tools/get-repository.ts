import type { Octokit } from "@octokit/rest";
import { z } from "zod";
import { transformGitHubError } from "../error-transformer.js";
import { logger } from "../logger.js";
import { withRetry } from "../retry.js";

export const getRepositorySchema = z.object({
  owner: z.string().trim().min(1, "El owner no puede estar vacío"),
  repo: z.string().trim().min(1, "El nombre del repositorio no puede estar vacío")
});

export type GetRepositoryInput = z.infer<typeof getRepositorySchema>;

export async function handleGetRepository(
  input: GetRepositoryInput,
  github: Octokit
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  logger.info("Tool get_repository ejecutado", { owner: input.owner, repo: input.repo });

  try {
    const response = await withRetry(
      () =>
        github.repos.get({
          owner: input.owner,
          repo: input.repo
        }),
      "get_repository"
    );

    const repository = {
      name: response.data.name,
      fullName: response.data.full_name,
      description: response.data.description,
      url: response.data.html_url,
      private: response.data.private,
      defaultBranch: response.data.default_branch
    };

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(repository, null, 2)
        }
      ]
    };
  } catch (error) {
    logger.error("Error en get_repository", { status: (error as { status?: number })?.status });
    return {
      content: [
        {
          type: "text",
          text: transformGitHubError(error)
        }
      ],
      isError: true
    };
  }
}
