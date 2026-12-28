import { beforeEach, describe, expect, it, vi } from "vitest";
import { canEditCardBranding, saveCardBranding } from "./cardBranding";

const db = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: db.rpc } }));
const savedCard = { id: "card-1", title: "Director", company: "Tagex", bio: "Real branding" };

beforeEach(() => {
  vi.clearAllMocks();
  db.rpc.mockResolvedValue({ data: [savedCard], error: null });
});

describe("public card branding", () => {
  it("saves title, subtitle and description to this card by default", async () => {
    const saved = await saveCardBranding("card-1", "owner", "owner", { title: " Director ", subtitle: " Tagex ", description: " Real branding " });
    expect(db.rpc).toHaveBeenCalledWith("save_owned_card_branding", {
      p_card_id: "card-1", p_title: " Director ", p_subtitle: " Tagex ", p_description: " Real branding ", p_scope: "card",
    });
    expect(saved.company).toBe("Tagex");
  });

  it("lets the admin account apply branding to all of its cards", async () => {
    await saveCardBranding("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "Real" }, "owned", true);
    expect(db.rpc.mock.calls[0][1].p_scope).toBe("owned");
  });

  it("allows a super admin to apply branding to every member's card", async () => {
    await saveCardBranding("card-1", "another-owner", "admin", { title: "Director", subtitle: "Tagex", description: "Real" }, "all", true);
    expect(db.rpc.mock.calls[0][1].p_scope).toBe("all");
  });

  it("blocks a member from applying branding to every member's card", async () => {
    await expect(saveCardBranding("card-1", "owner", "owner", { title: "Wrong", subtitle: "Wrong", description: "Wrong" }, "all", false)).rejects.toThrow("Only the admin account");
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("never lets a member change their other cards", async () => {
    await expect(saveCardBranding("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "Real" }, "owned")).rejects.toThrow("Only the admin account");
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("rejects other members without issuing a write", async () => {
    expect(canEditCardBranding("owner", "visitor")).toBe(false);
    await expect(saveCardBranding("card-1", "owner", "visitor", { title: "Wrong", subtitle: "Wrong", description: "Wrong" })).rejects.toThrow();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("never grants editing to signed-out visitors", () => {
    expect(canEditCardBranding("owner", undefined)).toBe(false);
  });

  it("propagates write failures instead of reporting an update", async () => {
    db.rpc.mockResolvedValue({ data: null, error: new Error("Denied") });
    await expect(saveCardBranding("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "Real" })).rejects.toThrow("Denied");
  });

  it("requires the saved card to be read back", async () => {
    db.rpc.mockResolvedValue({ data: [], error: null });
    await expect(saveCardBranding("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "Real" })).rejects.toThrow("read back");
  });
});
