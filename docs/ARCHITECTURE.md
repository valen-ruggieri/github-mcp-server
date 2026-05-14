# Arquitectura del GitHub MCP Server

## Flujo de comunicación

```text
Cliente MCP -> stdio JSON-RPC -> GitHub MCP Server -> HTTPS -> GitHub API
```

## Componentes

```text
src/index.ts
  Registra tools y conecta el transporte stdio.

src/github-client.ts
  Crea el cliente Octokit autenticado.

src/errors.ts
  Define la jerarquía de errores custom.

src/error-transformer.ts
  Convierte errores técnicos de GitHub en lenguaje natural.

src/logger.ts
  Envía logs humanos a stderr y sanitiza secretos.

src/retry.ts
  Reintenta errores transitorios con exponential backoff.

src/tools/
  Implementa create_repository, get_repository, list_repositories, create_issue y edit_file.
```

## Reglas de diseño

1. `stdout` es exclusivo para JSON-RPC.
2. Los logs humanos van a `stderr`.
3. Los handlers reciben Octokit por parámetro para poder testear con mocks.
4. Los errores se transforman antes de volver al LLM.
5. Los tokens no aparecen en logs, errores ni documentación.
