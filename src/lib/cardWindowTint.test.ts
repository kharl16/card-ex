import { beforeEach, expect, it, vi } from "vitest";
import { saveCardWindowTint, withWindowTint } from "./cardWindowTint";
import { getActiveTheme, type CardTheme } from "./theme";

const state = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), read: vi.fn(), write: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: state.from } }));
beforeEach(() => {
  vi.clearAllMocks();
  state.from.mockReturnValue({ select: () => ({ eq: vi.fn().mockReturnThis(), single: state.read }), update: state.update });
  state.update.mockReturnValue({ eq: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: state.write });
});
const theme = { background: "#202A1E", ambientTheme: "cosmic", backgroundPhotoUrl: "scene.jpg", primary: "#D4AF37", text: "#FFFFFF", layoutKeepCover: true } as CardTheme;
it("resets to black while preserving photos, ambience, and other design fields", async () => {
  state.read.mockResolvedValue({ data: { theme }, error: null });
  const saved = { id: "card", theme: withWindowTint(theme, "#010309"), cover_url: "cover.jpg" };
  state.write.mockResolvedValue({ data: saved, error: null });
  expect(await saveCardWindowTint("card", "owner", "owner", "#010309")).toBe(saved);
  expect(state.update).toHaveBeenCalledWith({ theme: { ...theme, background: "#010309", windowTint: "#010309", originalBackgroundTint: "#202A1E" } });
});
it("restores the original template tint even after multiple selections", () => {
  const black = withWindowTint(theme, "#010309");
  const charcoal = withWindowTint(black, "#171B22");
  const restored = withWindowTint(charcoal, "original");
  expect(restored.background).toBe("#202A1E");
  expect(restored.windowTint).toBeUndefined();
  expect(restored.ambientTheme).toBe("cosmic");
});
it("updates the active variant and leaves the inactive variant untouched", () => {
  const original = { ...theme, activeVariant: "B", variants: { A: { ...theme }, B: { ...theme, background: "#10251F", backgroundType: "gradient", gradientStart: "#10251F", gradientEnd: "#202A1E" } } } as CardTheme;
  const saved = withWindowTint(original, "#010309");
  expect(getActiveTheme(saved).background).toBe("#010309");
  expect(getActiveTheme(saved).gradientEnd).toBe("#010309");
  expect(saved.variants?.A).toEqual(original.variants?.A);
  expect(withWindowTint(saved, "original").background).toBe("#10251F");
});
it("rejects non-owners and invalid colors before accessing the card", async () => {
  await expect(saveCardWindowTint("card", "owner", "other", "#010309")).rejects.toThrow("Only the card owner");
  await expect(saveCardWindowTint("card", "owner", "owner", "url(unsafe)")).rejects.toThrow("valid color");
  expect(state.from).not.toHaveBeenCalled();
});
it("restores both gradient stops and direction after repeated saved tint selections", async () => {
  const original = { ...theme, backgroundType: "gradient", gradientStart: "#112233", gradientEnd: "#445566", gradientDirection: "to-r" } as CardTheme;
  const black = withWindowTint(original, "#010309");
  const reloaded = JSON.parse(JSON.stringify(black)) as CardTheme;
  const charcoal = withWindowTint(reloaded, "#171B22");
  state.read.mockResolvedValue({ data: { theme: charcoal }, error: null });
  state.write.mockResolvedValue({ data: { id: "card" }, error: null });
  await saveCardWindowTint("card", "owner", "owner", "original");
  const restored = state.update.mock.calls[0][0].theme as CardTheme;
  expect(restored.gradientStart).toBe("#112233");
  expect(restored.gradientEnd).toBe("#445566");
  expect(restored.gradientDirection).toBe("to-r");
  expect(restored.background).toBe(original.background);
  expect(restored.windowTint).toBeUndefined();
  expect(restored.ambientTheme).toBe(original.ambientTheme);
  expect(restored.backgroundPhotoUrl).toBe(original.backgroundPhotoUrl);
});
it("restores separate root and active-variant gradients without touching the inactive variant", () => {
  const original = { ...theme, backgroundType: "gradient", gradientStart: "#112233", gradientEnd: "#445566", gradientDirection: "to-r",
    activeVariant: "B", variants: { A: { ...theme }, B: { ...theme, backgroundType: "gradient", gradientStart: "#10251F", gradientEnd: "#556677", gradientDirection: "to-b" } } } as CardTheme;
  const restored = withWindowTint(withWindowTint(withWindowTint(original, "#010309"), "#171B22"), "original");
  expect(restored.gradientStart).toBe("#112233");
  expect(restored.gradientEnd).toBe("#445566");
  expect(getActiveTheme(restored).gradientStart).toBe("#10251F");
  expect(getActiveTheme(restored).gradientEnd).toBe("#556677");
  expect(getActiveTheme(restored).gradientDirection).toBe("to-b");
  expect(restored.variants?.A).toEqual(original.variants?.A);
});
it("reports save failures without confirming a changed card", async () => {
  state.read.mockResolvedValue({ data: { theme }, error: null });
  state.write.mockResolvedValue({ data: null, error: new Error("Offline") });
  await expect(saveCardWindowTint("card", "owner", "owner", "#010309")).rejects.toThrow("Offline");
});