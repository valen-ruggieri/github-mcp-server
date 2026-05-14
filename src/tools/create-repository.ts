import type { Octokit } from "@octokit/rest";
import { z } from "zod";
import { transformGitHubError } from "../error-transformer.js";
import { logger } from "../logger.js";
import { withRetry } from "../retry.js";

export const createRepositorySchema = z.object({
  name: z.string().trim().min(1, "El nombre del repositorio no puede estar vacío"),
  description: z.string().optional(),
  private: z.boolean().default(false),
  autoInit: z.boolean().default(true)
});

export type CreateRepositoryInput = z.infer<typeof createRepositorySchema>;

export async function handleCreateRepository(
  input: CreateRepositoryInput,
  github: Octokit
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  logger.info("Tool create_repository ejecutado", { name: input.name, private: input.private });

  try {
    const response = await withRetry(
      () =>
        github.repos.createForAuthenticatedUser({
          name: input.name,
          description: input.description,
          private: input.private,
          auto_init: input.autoInit
        }),
      "create_repository"
    );

    const repository = {
      name: response.data.name,
      description: response.data.description,
      url: response.data.html_url,
      private: response.data.private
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
    logger.error("Error en create_repository", { status: (error as { status?: number })?.status });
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
