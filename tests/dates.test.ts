import { describe, expect, it } from "vitest";
import { formatDay, isOverdue, toDateInput } from "@/lib/dates";

const due = "2026-03-10T00:00:00.000Z";

describe("prazos", () => {
  it("mostra o mesmo dia que foi escolhido", () => {
    expect(formatDay(due)).toMatch(/^10/);
    expect(toDateInput(due)).toBe("2026-03-10");
  });

  it("só atrasa depois que o dia termina no Brasil", () => {
    expect(isOverdue(due, new Date("2026-03-10T12:00:00Z"))).toBe(false);
    expect(isOverdue(due, new Date("2026-03-11T02:59:00Z"))).toBe(false);
    expect(isOverdue(due, new Date("2026-03-11T03:00:00Z"))).toBe(true);
    expect(isOverdue(null)).toBe(false);
  });
});
