import { describe, expect, it } from "vitest";
import { getInitials, slugify } from "@/lib/utils";

describe("slugify", () => {
  it("troca acentos pela letra equivalente", () => {
    expect(slugify("Ação & Inovação")).toBe("acao-inovacao");
  });

  it("nunca devolve um slug vazio", () => {
    expect(slugify("日本語")).toBe("workspace");
    expect(slugify(" -- ")).toBe("workspace");
  });
});

describe("getInitials", () => {
  it("ignora espaços extras", () => {
    expect(getInitials("  Ana   Maria Souza ")).toBe("AM");
  });
});
