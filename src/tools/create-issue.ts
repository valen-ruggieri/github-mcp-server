import type { Octokit } from "@octokit/rest";
import { z } from "zod";
import { transformGitHubError } from "../error-transformer.js";
import { logger } from "../logger.js";
import { withRetry } from "../retry.js";

export const createIssueSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  title: z.string()
    .trim()
    .min(1, "El título no puede estar vacío")
    .max(120, "El título no puede superar 120 caracteres"),
  body: z.string().optional(),
  labels: z.array(z.string()).optional()
});

export type CreateIssueInput = z.infer<typeof createIssueSchema>;

export const createIssueInputSchema = {
  type: "object",
  properties: {
    owner: { type: "string" },
    repo: { type: "string" },
    title: { type: "string", minLength: 1, maxLength: 120 },
    body: { type: "string" },
    labels: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["owner", "repo", "title"],
  additionalProperties: false
} as const;

export async function handleCreateIssue(
  input: CreateIssueInput,
  github: Octokit
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  logger.info("Tool create_issue ejecutado", { owner: input.owner, repo: input.repo });

  try {
    const response = await withRetry(
      () =>
        github.issues.create({
          owner: input.owner,
          repo: input.repo,
          title: input.title,
          body: input.body,
          labels: input.labels
        }),
      "create_issue"
    );

    const issue = {
      number: response.data.number,
      title: response.data.title,
      url: response.data.html_url
    };

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(issue, null, 2)
        }
      ]
    };
  } catch (error) {
    logger.error("Error en create_issue", { status: (error as { status?: number })?.status });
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
