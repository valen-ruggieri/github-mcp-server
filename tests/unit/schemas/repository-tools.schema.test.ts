import { describe, expect, it } from "vitest";
import { createRepositorySchema } from "../../../src/tools/create-repository";
import { getRepositorySchema } from "../../../src/tools/get-repository";

describe("createRepositorySchema", () => {
  it("acepta input mínimo válido y aplica defaults", () => {
    const result = createRepositorySchema.safeParse({ name: "test-mcp" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.private).toBe(false);
      expect(result.data.autoInit).toBe(true);
    }
  });

  it("acepta input completo", () => {
    const result = createRepositorySchema.safeParse({
      name: "test-mcp",
      description: "Repo de prueba",
      private: true,
      autoInit: false
    });

    expect(result.success).toBe(true);
  });

  it("rechaza name vacío", () => {
    const result = createRepositorySchema.safeParse({ name: "" });

    expect(result.success).toBe(false);
  });

  it("rechaza name con solo espacios", () => {
    const result = createRepositorySchema.safeParse({ name: "   " });

    expect(result.success).toBe(false);
  });
});

describe("getRepositorySchema", () => {
  it("acepta owner y repo válidos", () => {
    const result = getRepositorySchema.safeParse({
      owner: "usuario",
      repo: "test-mcp"
    });

    expect(result.success).toBe(true);
  });

  it("rechaza owner vacío", () => {
    const result = getRepositorySchema.safeParse({
      owner: "",
      repo: "test-mcp"
    });

    expect(result.success).toBe(false);
  });

  it("rechaza repo vacío", () => {
    const result = getRepositorySchema.safeParse({
      owner: "usuario",
      repo: ""
    });

    expect(result.success).toBe(false);
  });
});
