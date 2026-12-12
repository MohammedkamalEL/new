import { describe, expect, it } from "vitest";
import { addToDrafts, parseDrafts, removeFromDrafts, type ViolationDraft } from "./offline-drafts";

const draft = (id: string): ViolationDraft => ({
  id,
  plate: "خ1234",
  fineTypeId: 1,
  fineName: "تجاوز السرعة",
  officer: "ضابط",
  observedAt: "2026-12-12T00:00:00.000Z",
});

describe("offline drafts", () => {
  it("يتجاهل القيم التالفة أو الفارغة", () => {
    expect(parseDrafts(null)).toEqual([]);
    expect(parseDrafts("not json")).toEqual([]);
    expect(parseDrafts('{"a":1}')).toEqual([]);
    expect(parseDrafts(JSON.stringify([{ id: 1 }, draft("a")]))).toEqual([draft("a")]);
  });

  it("يضيف ويحذف دون تغيير القائمة الأصلية", () => {
    const base = [draft("a")];
    const added = addToDrafts(base, draft("b"));
    expect(base).toHaveLength(1);
    expect(added.map((d) => d.id)).toEqual(["a", "b"]);
    expect(removeFromDrafts(added, "a").map((d) => d.id)).toEqual(["b"]);
  });
});
