import { describe, expect, it } from "vitest";
import { habitLogIndex } from "./habitLogIndex";

const log = (id: string, habitId: string, date: string, completed: boolean) => ({ id, habitId, date, completed });

describe("índice de registros de hábitos", () => {
  it("encuentra por hábito y día, sin mezclar", () => {
    const index = habitLogIndex([log("1", "a", "2026-01-01", true), log("2", "b", "2026-01-01", false)]);
    expect(index.completed("a", "2026-01-01")).toBe(true);
    expect(index.completed("b", "2026-01-01")).toBe(false);
    expect(index.log("b", "2026-01-01")?.id).toBe("2");
    expect(index.log("a", "2026-01-02")).toBeUndefined();
    expect(index.completed("z", "2026-01-01")).toBe(false);
  });
  it("con registros repetidos devuelve el primero y cuenta si alguno está cumplido", () => {
    const index = habitLogIndex([log("1", "a", "2026-01-01", false), log("2", "a", "2026-01-01", true)]);
    expect(index.log("a", "2026-01-01")?.id).toBe("1");
    expect(index.completed("a", "2026-01-01")).toBe(true);
  });
  it("una lista nueva se vuelve a leer", () => {
    const first = [log("1", "a", "2026-01-01", false)];
    expect(habitLogIndex(first)).toBe(habitLogIndex(first));
    expect(habitLogIndex([log("1", "a", "2026-01-01", true)]).completed("a", "2026-01-01")).toBe(true);
  });
});
