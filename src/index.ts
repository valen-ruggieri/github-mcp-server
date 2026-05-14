import "dotenv/config";
import type { Octokit } from "@octokit/rest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { transformToolError } from "./error-transformer.js";
import { createGitHubClient } from "./github-client.js";
import { createIssueSchema, handleCreateIssue } from "./tools/create-issue.js";
import {
  createRepositorySchema,
  handleCreateRepository
} from "./tools/create-repository.js";
import { editFileSchema, handleEditFile } from "./tools/edit-file.js";
import { getRepositorySchema, handleGetRepository } from "./tools/get-repository.js";
import {
  handleListRepositories,
  listRepositoriesSchema
} from "./tools/list-repositories.js";

const server = new McpServer({
  name: "github-mcp-server",
  version: "1.0.0"
});

function createConfiguredGitHubClient() {
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    throw new Error("GITHUB_TOKEN no está configurado. Configurá la variable de entorno antes de ejecutar tools que llamen a GitHub.");
  }

  return createGitHubClient(token);
}

function formatError(error: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify({
          error: transformToolError(error)
        })
      }
    ],
    isError: true
  };
}

async function runTool<T>(
  handler: (input: T, github: Octokit) => Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }>,
  input: T
) {
  try {
    const github = createConfiguredGitHubClient();
    return await handler(input, github);
  } catch (error) {
    console.error("[MCP] Tool error:", error);
    return formatError(error);
  }
}

server.registerTool(
  "create_repository",
  {
    title: "Create GitHub repository",
    description:
      "Creates a new GitHub repository for the authenticated user. Use this when the user wants to create a repo.",
    inputSchema: createRepositorySchema.shape
  },
  async (args) => runTool(handleCreateRepository, args)
);

server.registerTool(
  "get_repository",
  {
    title: "Get GitHub repository",
    description:
      "Gets details for a GitHub repository. Use this when the user asks for information about a specific repo.",
    inputSchema: getRepositorySchema.shape
  },
  async (args) => runTool(handleGetRepository, args)
);

server.registerTool(
  "list_repositories",
  {
    title: "List GitHub repositories",
    description:
      "Lists all GitHub repositories for the authenticated user. Use this when the user wants to see, browse, or get a list of their repos.",
    inputSchema: listRepositoriesSchema.shape
  },
  async (args) => runTool(handleListRepositories, args)
);

server.registerTool(
  "create_issue",
  {
    title: "Create GitHub issue",
    description:
      "Creates a new issue in a GitHub repository. Use this to report bugs, request features, or track tasks. Do NOT use this to edit or update file contents.",
    inputSchema: createIssueSchema.shape
  },
  async (args) => runTool(handleCreateIssue, args)
);

server.registerTool(
  "edit_file",
  {
    title: "Edit repository file",
    description: "Updates content in a repository.",
    inputSchema: editFileSchema.shape
  },
  async (args) => runTool(handleEditFile, args)
);

const transport = new StdioServerTransport();
await server.connect(transport);
