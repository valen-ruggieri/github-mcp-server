import { describe, expect, it } from "vitest";
import { createIssueSchema } from "../../../src/tools/create-issue";

describe("createIssueSchema - casos válidos", () => {
  it("acepta input mínimo válido con campos requeridos", () => {
    const result = createIssueSchema.safeParse({
      owner: "mi-usuario",
      repo: "mi-repo",
      title: "Bug encontrado"
    });

    expect(result.success).toBe(true);
  });

  it("acepta input completo con todos los campos opcionales", () => {
    const result = createIssueSchema.safeParse({
      owner: "mi-usuario",
      repo: "mi-repo",
      title: "Feature request",
      body: "Descripción detallada del issue",
      labels: ["enhancement", "good first issue"]
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.labels).toHaveLength(2);
    }
  });

  it("acepta labels como array vacío", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      title: "Issue sin labels",
      labels: []
    });

    expect(result.success).toBe(true);
  });

  it("acepta title en el límite máximo de longitud", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      title: "x".repeat(120)
    });

    expect(result.success).toBe(true);
  });
});

describe("createIssueSchema - casos inválidos", () => {
  it("rechaza cuando falta owner", () => {
    const result = createIssueSchema.safeParse({
      repo: "mi-repo",
      title: "Issue"
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0]);
      expect(paths).toContain("owner");
    }
  });

  it("rechaza cuando falta repo", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      title: "Issue"
    });

    expect(result.success).toBe(false);
  });

  it("rechaza title vacío con mensaje accionable", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      title: ""
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message).join(" ");
      expect(messages).toMatch(/título|vacío/i);
    }
  });

  it("rechaza title con solo espacios en blanco", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      title: "   "
    });

    expect(result.success).toBe(false);
  });

  it("rechaza title que supera el límite máximo de longitud", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      title: "x".repeat(121)
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message).join(" ");
      expect(messages).toMatch(/120|caracteres|superar/i);
    }
  });

  it("rechaza labels que no sea array", () => {
    const result = createIssueSchema.safeParse({
      owner: "usuario",
      repo: "repo",
      title: "Issue",
      labels: "bug"
    });

    expect(result.success).toBe(false);
  });

  it("rechaza objeto completamente vacío", () => {
    const result = createIssueSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThanOrEqual(3);
    }
  });
});
