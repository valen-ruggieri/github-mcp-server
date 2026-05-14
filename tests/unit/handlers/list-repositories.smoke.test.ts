import { describe, it, expect } from "vitest";
import { listRepositoriesSchema } from "../../../src/tools/list-repositories";

describe("Smoke test - Vitest está funcionando", () => {
  it("el runner de tests ejecuta correctamente", () => {
    expect(1 + 1).toBe(2);
  });

  it("el schema de list_repositories existe y es un objeto Zod", () => {
    expect(listRepositoriesSchema).toBeDefined();
    expect(typeof listRepositoriesSchema.parse).toBe("function");
  });

  it("el schema acepta un input vacío con defaults correctos", () => {
    const result = listRepositoriesSchema.parse({});
    expect(result.type).toBe("all");
    expect(result.sort).toBe("updated");
  });
});
