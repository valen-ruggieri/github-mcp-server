# GitHub MCP Server

Servidor MCP (Model Context Protocol) en TypeScript para interactuar con GitHub desde agentes de IA y clientes compatibles con MCP, como Antigravity o MCP Inspector.

## Requisitos

- Node.js 18 o superior.
- Token de GitHub con permisos suficientes para repositorios e issues.
- Cliente MCP compatible.

## Instalacion

```bash
git clone https://github.com/TU_USUARIO/github-mcp-server.git
cd github-mcp-server
npm install
cp .env.example .env
npm run build
```

Configurar el token en `.env`:

```env
GITHUB_TOKEN=your_github_token_here
```

Importante: no publiques `.env` ni pegues tokens reales en el README.

## Configuracion en Antigravity

Usar una ruta absoluta al archivo compilado:

```json
{
  "mcpServers": {
    "github-mcp": {
      "command": "node",
      "args": [
        "C:/ruta/absoluta/github-mcp-server/dist/index.js"
      ],
      "env": {
        "GITHUB_TOKEN": "tu_token_real"
      }
    }
  }
}
```

Variante de desarrollo:

```json
{
  "mcpServers": {
    "github-mcp": {
      "command": "npx",
      "args": ["tsx", "src/index.ts"],
      "env": {
        "GITHUB_TOKEN": "tu_token_real"
      }
    }
  }
}
```

## Prompts de ejemplo

- "Create a new repository named test-mcp."
- "List my repositories."
- "Create an issue in my-repo with title Bug found."
- "Get repository details for my-user/test-mcp."
- "Show only my private repositories sorted by last update."
- "Update docs/README.md in my-repo with this full new content: ..."

## Tools disponibles

### create_repository

Crea un repositorio nuevo en la cuenta del usuario autenticado.

| Parametro | Tipo | Requerido | Default | Descripcion |
| --- | --- | --- | --- | --- |
| `name` | string | Si | - | Nombre del repositorio a crear. |
| `description` | string | No | - | Descripcion del repositorio. |
| `private` | boolean | No | `false` | Define si el repositorio es privado. |
| `autoInit` | boolean | No | `true` | Crea el repositorio inicializado con README. |

Ejemplo:

```text
Create a new repository named test-mcp.
```

### get_repository

Obtiene informacion de un repositorio especifico.

| Parametro | Tipo | Requerido | Descripcion |
| --- | --- | --- | --- |
| `owner` | string | Si | Usuario u organizacion dueña del repositorio. |
| `repo` | string | Si | Nombre del repositorio. |

Ejemplo:

```text
Get repository details for my-user/test-mcp.
```

### list_repositories

Lista los repositorios del usuario autenticado.

| Parametro | Tipo | Requerido | Default | Descripcion |
| --- | --- | --- | --- | --- |
| `type` | string | No | `all` | Filtro: `all`, `public` o `private`. |
| `sort` | string | No | `updated` | Orden: `created`, `updated`, `pushed` o `full_name`. |

Ejemplo:

```text
List my repositories.
```

### create_issue

Crea un issue en un repositorio de GitHub.

| Parametro | Tipo | Requerido | Descripcion |
| --- | --- | --- | --- |
| `owner` | string | Si | Usuario u organizacion dueña del repositorio. |
| `repo` | string | Si | Nombre del repositorio. |
| `title` | string | Si | Titulo del issue, no vacio y maximo 120 caracteres. |
| `body` | string | No | Descripcion del issue. |
| `labels` | string[] | No | Labels a asignar. |

Ejemplo:

```text
Create an issue in my-repo with title Bug found.
```

### edit_file

Edita el contenido completo de un archivo existente en un repositorio y crea un commit.

| Parametro | Tipo | Requerido | Default | Descripcion |
| --- | --- | --- | --- | --- |
| `owner` | string | Si | - | Usuario u organizacion dueña del repositorio. |
| `repo` | string | Si | - | Nombre del repositorio. |
| `path` | string | Si | - | Ruta del archivo, por ejemplo `docs/README.md`. |
| `content` | string | Si | - | Nuevo contenido completo del archivo. |
| `message` | string | Si | - | Mensaje del commit. |
| `branch` | string | No | `main` | Branch donde aplicar el cambio. |

Ejemplo:

```text
Update docs/README.md in my-repo with this full new content: # Docs...
```

## Arquitectura

```text
Cliente MCP
  -> JSON-RPC por stdio
GitHub MCP Server
  -> Octokit REST API
GitHub API
```

Reglas operativas:

- `stdout` queda reservado para JSON-RPC.
- Los logs humanos van a `stderr`.
- Los handlers reciben Octokit por inyeccion de dependencias.
- Los errores tecnicos se transforman en mensajes claros y accionables.
- Los tokens nunca se imprimen en logs ni errores.

## Desarrollo

```bash
npm run dev
npm run build
npm run start
npm test
npm run test:watch
npm run test:coverage
npm run inspector
npm run prepublish
```

## Tests

La suite corre offline, sin llamar a GitHub real:

- Schemas Zod.
- Handlers con mocks de Octokit.
- Transformacion de errores.
- Logger seguro.
- Retry con backoff.

```bash
npm test
```

## Checklist antes de publicar

- [ ] `.env` no esta trackeado por git.
- [ ] `.env` esta en `.gitignore`.
- [ ] No hay tokens hardcodeados.
- [ ] No hay `console.log` en `src/`.
- [ ] `npm run build` compila sin errores.
- [ ] `npm test` pasa.
- [ ] README documenta instalacion, configuracion, prompts y tools reales.
- [ ] Las funciones son legibles y no son demasiado largas.
- [ ] Los nombres de tools, handlers y schemas son claros.

## Publicacion

```bash
git init
git add .
git commit -m "feat: GitHub MCP Server completo con tests, error handling y documentacion"
git remote add origin URL_DEL_REPO
git push -u origin main
```
