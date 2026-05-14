import { describe, it, expect } from "vitest";
import { listRepositoriesSchema } from "../../../src/tools/list-repositories";

describe("listRepositoriesSchema - enums y defaults", () => {
  it("acepta input vacío y aplica defaults", () => {
    const result = listRepositoriesSchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe("all");
      expect(result.data.sort).toBe("updated");
    }
  });

  it("acepta valores permitidos para type y sort", () => {
    const result = listRepositoriesSchema.safeParse({
      type: "private",
      sort: "created"
    });

    expect(result.success).toBe(true);
  });

  it("rechaza enum fuera de rango en type", () => {
    const result = listRepositoriesSchema.safeParse({
      type: "archived",
      sort: "updated"
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes("type"))).toBe(true);
    }
  });

  it("rechaza enum fuera de rango en sort", () => {
    const result = listRepositoriesSchema.safeParse({
      type: "all",
      sort: "stars"
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes("sort"))).toBe(true);
    }
  });
});
