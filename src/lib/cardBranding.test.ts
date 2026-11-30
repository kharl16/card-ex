import { beforeEach, describe, expect, it, vi } from "vitest";
import { canEditCardBranding, saveCardBranding } from "./cardBranding";

const db = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ update: db.update }) } }));

beforeEach(() => {
  vi.clearAllMocks();
  const query = { eq: db.eq, select: () => query, single: db.single };
  db.update.mockReturnValue(query);
  db.eq.mockReturnValue(query);
  db.single.mockResolvedValue({ data: { id: "card-1", title: "Director", company: "Tagex", bio: "Real branding" }, error: null });
});

describe("owner-only public card branding", () => {
  it("saves title, subtitle and description into the existing public fields only", async () => {
    const saved = await saveCardBranding("card-1", "owner", "owner", { title: " Director ", subtitle: " Tagex ", description: " Real branding " });
    expect(db.update).toHaveBeenCalledWith({ title: "Director", company: "Tagex", bio: "Real branding" });
    expect(db.eq.mock.calls).toEqual([["id", "card-1"], ["user_id", "owner"]]);
    expect(saved.company).toBe("Tagex");
  });
  it("rejects other members without issuing a write", async () => {
    expect(canEditCardBranding("owner", "visitor")).toBe(false);
    await expect(saveCardBranding("card-1", "owner", "visitor", { title: "Wrong", subtitle: "Wrong", description: "Wrong" })).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });
  it("never grants editing to signed-out visitors", () => {
    expect(canEditCardBranding("owner", undefined)).toBe(false);
  });
  it("clears optional branding without inserting placeholders", async () => {
    await saveCardBranding("card-1", "owner", "owner", { title: "", subtitle: " ", description: "" });
    expect(db.update).toHaveBeenCalledWith({ title: null, company: null, bio: null });
  });
  it("propagates write failures instead of reporting an update", async () => {
    db.single.mockResolvedValue({ data: null, error: new Error("Denied") });
    await expect(saveCardBranding("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "Real" })).rejects.toThrow("Denied");
  });
});