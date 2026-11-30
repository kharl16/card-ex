import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyLayoutToOwnedCards, updateOwnedLayout } from "./layoutTemplateActions";
import { buildCardSnapshot } from "./cardSnapshot";
import type { CardTemplate } from "@/hooks/useTemplates";
import type { Tables } from "@/integrations/supabase/types";

const db = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), result: { data: [{ id: "one" }, { id: "two" }] as unknown, error: null as unknown } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ update: db.update }) } }));
const source = { id: "one", user_id: "owner", title: "My title", company: "My subtitle", bio: "My description", theme: { primary: "gold", ambientTheme: "classic" }, video_items: [{ url: "https://youtu.be/test" }] } as unknown as Tables<"cards">;
const template = { id: "layout", owner_id: "owner", layout_data: buildCardSnapshot(source) } as CardTemplate;

beforeEach(() => {
  vi.clearAllMocks();
  db.result = { data: [{ id: "one" }, { id: "two" }], error: null };
  const query = { eq: db.eq, select: () => ({ then: (resolve: (value: unknown) => unknown) => Promise.resolve(db.result).then(resolve), single: async () => db.result }) };
  db.update.mockReturnValue(query);
  db.eq.mockReturnValue(query);
});

describe("shared layout actions", () => {
  it("applies and links all the owner's cards without changing branding or contacts", async () => {
    expect(await applyLayoutToOwnedCards(template, "owner")).toBe(2);
    expect(db.eq).toHaveBeenCalledWith("user_id", "owner");
    const payload = db.update.mock.calls[0][0];
    expect(payload.linked_template_id).toBe("layout");
    expect(payload.theme).toEqual(source.theme);
    expect(payload.video_items).toEqual(source.video_items);
    for (const field of ["title", "company", "bio", "full_name", "phone", "email", "user_id", "is_paid", "is_published"]) expect(payload).not.toHaveProperty(field);
  });
  it("updates only the owned template using a saved source card snapshot", async () => {
    await updateOwnedLayout(template, source, "owner");
    expect(db.eq.mock.calls).toEqual([["id", "layout"], ["owner_id", "owner"]]);
    expect(db.update.mock.calls[0][0].layout_data.theme).toEqual(source.theme);
    expect(db.update.mock.calls[0][0].layout_data.source_card_id).toBe("one");
  });
  it("rejects updates to another owner's template", async () => {
    await expect(updateOwnedLayout({ ...template, owner_id: "other" }, source, "owner")).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });
  it("rejects another owner's source card", async () => {
    await expect(updateOwnedLayout(template, { ...source, user_id: "other" }, "owner")).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });
  it("does not report success when no cards were updated", async () => {
    db.result.data = [];
    await expect(applyLayoutToOwnedCards(template, "owner")).rejects.toThrow("No cards were updated");
  });
});