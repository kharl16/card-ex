import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import FloatingTagexButton from "./FloatingTagexButton";
import { supabase } from "@/integrations/supabase/client";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

let coverBottom = 300;
let viewport: EventTarget;
const button = () => screen.getByRole("link", { name: "Open Tools Vault (drag to move)" });

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  coverBottom = 300;
  viewport = new EventTarget();
  vi.stubGlobal("visualViewport", viewport);
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("innerHeight", 844);
  vi.stubGlobal("scrollY", 0);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
    const cover = this.hasAttribute("data-card-cover");
    return { x: 0, y: 0, top: 0, left: 0, right: cover ? 390 : 110, bottom: cover ? coverBottom : 44, width: cover ? 390 : 110, height: cover ? 300 : 44, toJSON() {} };
  });
});

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const mount = () => render(<><div data-card-cover /><FloatingTagexButton /></>);

it("keeps an undragged button in place during scrolled toolbar resizes", () => {
  mount();
  expect(button()).toHaveStyle({ top: "316px" });
  act(() => vi.advanceTimersByTime(500));
  coverBottom = -350;
  vi.stubGlobal("scrollY", 650);
  vi.stubGlobal("innerHeight", 784);
  act(() => viewport.dispatchEvent(new Event("resize")));
  expect(button()).toHaveStyle({ top: "316px" });
  act(() => window.dispatchEvent(new Event("resize")));
  expect(button()).toHaveStyle({ top: "316px" });
});

it("clamps the existing position into short keyboard and rotated viewports", () => {
  mount();
  act(() => vi.advanceTimersByTime(500));
  coverBottom = -350;
  vi.stubGlobal("innerHeight", 360);
  act(() => viewport.dispatchEvent(new Event("resize")));
  expect(button()).toHaveStyle({ top: "304px" });
  vi.stubGlobal("innerWidth", 844);
  vi.stubGlobal("innerHeight", 390);
  act(() => window.dispatchEvent(new Event("orientationchange")));
  expect(button()).toHaveStyle({ top: "304px" });
});

it("does not re-anchor a late cover measurement after the user scrolls", () => {
  mount();
  coverBottom = -350;
  vi.stubGlobal("scrollY", 650);
  act(() => vi.advanceTimersByTime(500));
  expect(button()).toHaveStyle({ top: "316px" });
});

it("preserves a saved drag position during viewport changes", () => {
  localStorage.setItem("tagex_fab_pos_v6", JSON.stringify({ x: 50, y: 240 }));
  mount();
  coverBottom = -350;
  act(() => viewport.dispatchEvent(new Event("resize")));
  expect(button()).toHaveStyle({ left: "50px", top: "240px" });
});
it("renders a static panel link and keeps its existing dashboard tracking", () => {
  vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: null, error: null });
  render(<FloatingTagexButton variant="panel" cardId="card-1" />);
  const link = screen.getByRole("link", { name: /Tools Vault/ });
  expect(link).toHaveAttribute("href", "/dashboard");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link.style.position).toBe("");
  fireEvent.click(link);
  expect(supabase.functions.invoke).toHaveBeenCalledWith("track-card-event", { body: { card_id: "card-1", kind: "cta_click" } });
});
