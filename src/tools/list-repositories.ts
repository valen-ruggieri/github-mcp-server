import type { Octokit } from "@octokit/rest";
import { z } from "zod";
import { transformGitHubError } from "../error-transformer.js";
import { logger } from "../logger.js";
import { withRetry } from "../retry.js";

export const listRepositoriesSchema = z.object({
  type: z.enum(["all", "public", "private"]).default("all"),
  sort: z.enum(["created", "updated", "pushed", "full_name"]).default("updated")
});

export type ListRepositoriesInput = z.infer<typeof listRepositoriesSchema>;

export const listRepositoriesInputSchema = {
  type: "object",
  properties: {
    type: {
      type: "string",
      enum: ["all", "public", "private"],
      default: "all"
    },
    sort: {
      type: "string",
      enum: ["created", "updated", "pushed", "full_name"],
      default: "updated"
    }
  },
  additionalProperties: false
} as const;

export async function handleListRepositories(
  input: ListRepositoriesInput,
  github: Octokit
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  logger.info("Tool list_repositories ejecutado", { type: input.type, sort: input.sort });

  try {
    const response = await withRetry(
      () =>
        github.repos.listForAuthenticatedUser({
          type: input.type,
          sort: input.sort,
          per_page: 100
        }),
      "list_repositories"
    );

    const repos = response.data.map((repo) => ({
      name: repo.name,
      description: repo.description,
      url: repo.html_url,
      private: repo.private,
      updatedAt: repo.updated_at
    }));

    logger.debug("Repos obtenidos", { count: repos.length });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(repos, null, 2)
        }
      ]
    };
  } catch (error) {
    logger.error("Error en list_repositories", { status: (error as { status?: number })?.status });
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
