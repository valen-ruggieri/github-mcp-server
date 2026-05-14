import { Buffer } from "node:buffer";
import type { Octokit } from "@octokit/rest";
import { z } from "zod";
import { transformGitHubError } from "../error-transformer.js";
import { logger } from "../logger.js";
import { withRetry } from "../retry.js";

export const editFileSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  path: z.string().min(1, "El path del archivo no puede estar vacío"),
  content: z.string().min(1, "El contenido no puede estar vacío"),
  message: z.string().min(1, "El mensaje de commit no puede estar vacío"),
  branch: z.string().min(1).default("main")
});

export type EditFileInput = z.infer<typeof editFileSchema>;

export const editFileInputSchema = {
  type: "object",
  properties: {
    owner: { type: "string" },
    repo: { type: "string" },
    path: {
      type: "string",
      minLength: 1,
      examples: ["docs/README.md"]
    },
    content: { type: "string", minLength: 1 },
    message: { type: "string", minLength: 1 },
    branch: { type: "string", default: "main" }
  },
  required: ["owner", "repo", "path", "content", "message"],
  additionalProperties: false
} as const;

export async function handleEditFile(
  input: EditFileInput,
  github: Octokit
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  logger.info("Tool edit_file ejecutado", {
    owner: input.owner,
    repo: input.repo,
    path: input.path
  });

  try {
    const currentFile = await withRetry(
      () =>
        github.repos.getContent({
          owner: input.owner,
          repo: input.repo,
          path: input.path,
          ref: input.branch
        }),
      "edit_file.getContent"
    );

    if (Array.isArray(currentFile.data) || currentFile.data.type !== "file") {
      throw new Error(`Path is not an existing file: ${input.path}`);
    }

    const fileData = currentFile.data as { sha: string };

    const response = await withRetry(
      () =>
        github.repos.createOrUpdateFileContents({
          owner: input.owner,
          repo: input.repo,
          path: input.path,
          message: input.message,
          content: Buffer.from(input.content, "utf8").toString("base64"),
          sha: fileData.sha,
          branch: input.branch
        }),
      "edit_file.updateFile"
    );

    const editResult = {
      commitSha: response.data.commit.sha,
      commitUrl: response.data.commit.html_url,
      path: input.path
    };

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(editResult, null, 2)
        }
      ]
    };
  } catch (error) {
    logger.error("Error en edit_file", { status: (error as { status?: number })?.status });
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
