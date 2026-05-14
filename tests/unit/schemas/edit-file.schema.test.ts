import { describe, expect, it } from "vitest";
import { editFileSchema } from "../../../src/tools/edit-file";

describe("editFileSchema - casos válidos", () => {
  it("acepta input mínimo válido", () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      path: "docs/README.md",
      content: "# Título\n\nContenido del archivo.",
      message: "Update README"
    });

    expect(result.success).toBe(true);
  });

  it('usa "main" como branch por defecto', () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      path: "README.md",
      content: "contenido",
      message: "update"
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.branch).toBe("main");
    }
  });

  it("acepta branch personalizado", () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      path: "src/index.ts",
      content: "export {}",
      message: "feat: add export",
      branch: "feature/mi-rama"
    });

    expect(result.success).toBe(true);
  });
});

describe("editFileSchema - casos inválidos", () => {
  it("rechaza path vacío con mensaje accionable", () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      path: "",
      content: "contenido",
      message: "update"
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message).join(" ")).toMatch(/path|vacío/i);
    }
  });

  it("rechaza content vacío con mensaje accionable", () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      path: "README.md",
      content: "",
      message: "update"
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message).join(" ")).toMatch(/contenido|vacío/i);
    }
  });

  it("rechaza message de commit vacío con mensaje accionable", () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      path: "README.md",
      content: "contenido",
      message: ""
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message).join(" ")).toMatch(/commit|vacío/i);
    }
  });

  it("rechaza cuando falta path completamente", () => {
    const result = editFileSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      content: "contenido",
      message: "update"
    });

    expect(result.success).toBe(false);
  });

  it("rechaza owner como número", () => {
    const result = editFileSchema.safeParse({
      owner: 123,
      repo: "repo",
      path: "README.md",
      content: "contenido",
      message: "update"
    });

    expect(result.success).toBe(false);
  });

  it("rechaza objeto completamente vacío", () => {
    const result = editFileSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThanOrEqual(4);
    }
  });
});
