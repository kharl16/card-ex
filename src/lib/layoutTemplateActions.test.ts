import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyLayoutToOwnedCards, readLayoutForApplication, updateOwnedLayout } from "./layoutTemplateActions";
import { buildCardSnapshot } from "./cardSnapshot";
import type { CardTemplate } from "@/hooks/useTemplates";
import type { Tables } from "@/integrations/supabase/types";

const db = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: db.rpc, from: db.from } }));
const source = { id: "one", user_id: "owner", title: "My title", company: "My subtitle", bio: "My description", theme: { primary: "gold", ambientTheme: "classic" }, video_items: [{ url: "https://youtu.be/test" }] } as unknown as Tables<"cards">;
const template = { id: "layout", owner_id: "owner", layout_data: buildCardSnapshot(source) } as CardTemplate;

beforeEach(() => {
  vi.clearAllMocks();
  db.rpc.mockResolvedValue({ data: 2, error: null });
  db.from.mockReturnValue({ select: db.select });
  db.select.mockReturnValue({ eq: db.eq });
  db.eq.mockReturnValue({ maybeSingle: db.maybeSingle });
});

describe("shared layout actions", () => {
  it("changes only the chosen card", async () => {
    await applyLayoutToOwnedCards(template, "owner", true, "one");
    expect(db.rpc).toHaveBeenCalledWith("apply_owned_card_layout", { p_template_id: "layout", p_keep_cover: true, p_card_id: "one" });
  });

  it("targets every owned card only when no single card is named", async () => {
    expect(await applyLayoutToOwnedCards(template, "owner", true, null)).toBe(2);
    expect(db.rpc).toHaveBeenCalledWith("apply_owned_card_layout", { p_template_id: "layout", p_keep_cover: true });
  });

  it("saves the source snapshot through the checked linked-layout operation", async () => {
    expect(await updateOwnedLayout(template, source, "owner")).toBe(2);
    const [name, args] = db.rpc.mock.calls[0];
    expect(name).toBe("update_owned_card_layout");
    expect(args.p_template_id).toBe("layout");
    expect(args.p_source_card_id).toBe("one");
    expect(args.p_layout_data.theme).toEqual(source.theme);
    expect(args.p_layout_data.source_card_id).toBe("one");
  });

  it("rejects updates to another owner's template", async () => {
    await expect(updateOwnedLayout({ ...template, owner_id: "other" }, source, "owner")).rejects.toThrow();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("rejects another owner's source card", async () => {
    await expect(updateOwnedLayout(template, { ...source, user_id: "other" }, "owner")).rejects.toThrow();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("does not report success when no cards were updated", async () => {
    db.rpc.mockResolvedValue({ data: 0, error: null });
    await expect(applyLayoutToOwnedCards(template, "owner", true, "one")).rejects.toThrow("No cards were updated");
  });

  it("propagates database failures", async () => {
    db.rpc.mockResolvedValue({ data: null, error: new Error("Denied") });
    await expect(applyLayoutToOwnedCards(template, "owner", true, "one")).rejects.toThrow("Denied");
  });
});

it("explicitly opts into the layout cover for all owned cards", async () => {
  await applyLayoutToOwnedCards(template, "owner", false, null);
  expect(db.rpc).toHaveBeenCalledWith("apply_owned_card_layout", { p_template_id: "layout", p_keep_cover: false });
});

it("resolves another owner's private selection by ID through existing row policies", async () => {
  const privateLayout = { ...template, owner_id: "other", visibility: "private" };
  db.maybeSingle.mockResolvedValue({ data: privateLayout, error: null });
  expect(await readLayoutForApplication("layout")).toEqual(privateLayout);
  expect(db.from).toHaveBeenCalledWith("card_templates");
  expect(db.eq).toHaveBeenCalledExactlyOnceWith("id", "layout");
});

it("reports a missing or inaccessible selection instead of silently dropping Apply", async () => {
  db.maybeSingle.mockResolvedValue({ data: null, error: null });
  await expect(readLayoutForApplication("layout")).rejects.toThrow("no longer available or you don't have access");
  expect(db.rpc).not.toHaveBeenCalled();
});

it("reports a failed layout lookup without attempting to apply", async () => {
  db.maybeSingle.mockResolvedValue({ data: null, error: new Error("Offline") });
  await expect(readLayoutForApplication("layout")).rejects.toThrow("Couldn't load the selected layout");
  expect(db.rpc).not.toHaveBeenCalled();
});
