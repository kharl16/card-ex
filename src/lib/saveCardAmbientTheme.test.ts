import { beforeEach, expect, it, vi } from "vitest";
import { saveCardAmbientTheme } from "./saveCardAmbientTheme";
import { AMBIENT_THEME_IDS } from "./ambientThemes";

const state = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), read: vi.fn(), write: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: state.from } }));
beforeEach(() => {
  vi.clearAllMocks();
  const readChain = { eq: vi.fn().mockReturnThis(), single: state.read };
  const writeChain = { eq: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: state.write };
  state.update.mockReturnValue(writeChain);
  state.from.mockReturnValue({ select: () => readChain, update: state.update });
});

it("changes only ambience using the latest theme, preserving all uploaded photos and dashboard preference", async () => {
  const theme = { primary: "gold", backgroundPhotoUrl: "my-scene.jpg", dashboardThemeSync: true, qr: { pattern: "dots" },
    activeVariant: "B", variants: { A: { ambientTheme: "obsidian" }, B: { ambientTheme: "classic", backgroundPhotoUrl: "variant.jpg" } } };
  state.read.mockResolvedValue({ data: { theme }, error: null });
  const saved = { id: "card", theme: { ...theme, ambientTheme: "cosmic" }, cover_url: "cover.jpg", avatar_url: "profile.jpg", product_images: [{ image_url: "gallery.jpg" }] };
  state.write.mockResolvedValue({ data: saved, error: null });
  expect(await saveCardAmbientTheme("card", "owner", "owner", "cosmic")).toBe(saved);
  expect(state.update).toHaveBeenCalledWith({ theme: { ...theme, ambientTheme: "cosmic", variants: { ...theme.variants, B: { ...theme.variants.B, ambientTheme: "cosmic" } } } });
  expect(Object.keys(state.update.mock.calls[0][0])).toEqual(["theme"]);
});

it("rejects visitors and other members before reading or writing a card", async () => {
  await expect(saveCardAmbientTheme("card", "owner", "visitor", "cosmic")).rejects.toThrow("Only the card owner");
  await expect(saveCardAmbientTheme("card", "owner", "", "cosmic")).rejects.toThrow("Only the card owner");
  expect(state.from).not.toHaveBeenCalled();
});

it.each(AMBIENT_THEME_IDS.slice(6))("saves the new %s ambience without writing any photo fields", async choice => {
  const theme = { ambientTheme: "classic", dashboardThemeSync: true, backgroundPhotoUrl: "scene.jpg" };
  state.read.mockResolvedValue({ data: { theme }, error: null });
  state.write.mockResolvedValue({ data: { id: "card", theme: { ...theme, ambientTheme: choice } }, error: null });
  await saveCardAmbientTheme("card", "owner", "owner", choice);
  expect(state.update).toHaveBeenCalledWith({ theme: { ...theme, ambientTheme: choice } });
});

it("rejects unsupported theme choices", async () => {
  await expect(saveCardAmbientTheme("card", "owner", "owner", "invalid" as never)).rejects.toThrow("available themes");
  expect(state.update).not.toHaveBeenCalled();
});

it("does not write when the current theme cannot be read", async () => {
  state.read.mockResolvedValue({ data: null, error: new Error("Offline") });
  await expect(saveCardAmbientTheme("card", "owner", "owner", "cosmic")).rejects.toThrow("Offline");
  expect(state.update).not.toHaveBeenCalled();
});

it("reports a failed save instead of claiming the new theme is in use", async () => {
  state.read.mockResolvedValue({ data: { theme: null }, error: null });
  state.write.mockResolvedValue({ data: null, error: new Error("Save failed") });
  await expect(saveCardAmbientTheme("card", "owner", "owner", "emerald")).rejects.toThrow("Save failed");
});