import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PublicCardBrandingPanel, { cardOptionsReleaseVelocity, cardOptionsSettleDuration, shouldOpenCardOptions } from "./PublicCardBrandingPanel";
import type { Tables } from "@/integrations/supabase/types";

const state = vi.hoisted(() => ({ user: { id: "owner" }, isSuperAdmin: false }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.user, isSuperAdmin: state.isSuperAdmin }) }));
vi.mock("@/components/templates/ChangeTemplateDialog", () => ({ ChangeTemplateDialog: () => null }));
vi.mock("@/components/ambient/PublicCardThemePicker", () => ({ default: () => null }));
const card = { id: "card-1", user_id: "owner", full_name: "Carlomagno", title: "Old title", company: "Old subtitle", bio: "Old description" } as Tables<"cards">;
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
afterEach(cleanup);
beforeEach(() => { window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })); vi.clearAllMocks(); state.user = { id: "owner" }; state.isSuperAdmin = false; });

const openCardOptions = () => fireEvent.click(screen.getByRole("button", { name: /^Card options$/ }));

it("keeps the owner actions hidden until the Card options swipe panel opens", () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={vi.fn()} /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit Card" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Layouts" })).toBeNull();
  openCardOptions();
  expect(screen.getByRole("button", { name: "Change theme" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Edit Card" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Layouts" })).toBeVisible();
});

it("lets the owner start editing right on the Actual Card", () => {
  const onEditCard = vi.fn();
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={onEditCard} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Edit Card" }));
  expect(onEditCard).toHaveBeenCalledTimes(1);
});

it("tucks the actions away when the close handle is tapped", async () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Swipe up to close card options" }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Edit Card" })).toBeNull());
  expect(screen.getByRole("button", { name: /^Card options$/ })).toHaveAttribute("aria-expanded", "false");
});

it("lets the open-state arrow tuck the panel away", async () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Close card options" }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Edit Card" })).toBeNull());
  expect(screen.getByRole("button", { name: /^Card options$/ })).toHaveAttribute("aria-expanded", "false");
});

it("never shows private card controls to unrelated visitors", () => {
  state.user = { id: "visitor" };
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  expect(screen.getByRole("link", { name: /Tools Vault/ })).toHaveAttribute("href", "/dashboard");
  expect(screen.getByRole("button", { name: "Install Card-Ex" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit Card" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Layouts" })).toBeNull();
});

it("keeps install hidden when the browser confirms installation inside the panel", () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  fireEvent(window, new Event("appinstalled"));
  expect(screen.queryByRole("button", { name: "Install Card-Ex" })).toBeNull();
  expect(screen.getByRole("link", { name: /Tools Vault/ })).toBeVisible();
});

it("keeps super-admin editing available without exposing owner-only theme changes", () => {
  state.user = { id: "admin" };
  state.isSuperAdmin = true;
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} onEditCard={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  expect(screen.getByRole("button", { name: "Edit Card" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Layouts" })).toHaveAttribute("href", "/dashboard/layout-templates");
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
});

it("settles a slow pull by the portion of the panel revealed", () => {
  expect(shouldOpenCardOptions(-250, 400, 0)).toBe(false);
  expect(shouldOpenCardOptions(-240, 400, 0)).toBe(true);
});
it("lets a quick downward swipe finish opening a short pull", () => {
  expect(shouldOpenCardOptions(-300, 400, 0.6)).toBe(true);
});
it("lets a quick upward swipe close a mostly open panel", () => {
  expect(shouldOpenCardOptions(-60, 400, -0.6)).toBe(false);
});

it("averages a deliberate flick instead of amplifying the final event", () => {
  const velocity = cardOptionsReleaseVelocity([{ y: 0, time: 0 }, { y: 30, time: 40 }, { y: 60, time: 80 }, { y: 61, time: 81 }], 85);
  expect(velocity).toBeCloseTo(61 / 81);
  expect(shouldOpenCardOptions(-300, 400, velocity)).toBe(true);
});

it("ignores stale momentum after a finger pauses before release", () => {
  const velocity = cardOptionsReleaseVelocity([{ y: 0, time: 0 }, { y: 60, time: 50 }], 180);
  expect(velocity).toBe(0);
  expect(shouldOpenCardOptions(-300, 400, velocity)).toBe(false);
});

it("uses the final deliberate direction after reversing a swipe", () => {
  const velocity = cardOptionsReleaseVelocity([{ y: 0, time: 0 }, { y: 100, time: 40 }, { y: 80, time: 70 }, { y: 50, time: 100 }], 110);
  expect(velocity).toBeCloseTo(-50 / 60);
  expect(shouldOpenCardOptions(-60, 400, velocity)).toBe(false);
});

it("ignores tiny release tremors rather than treating them as a flick", () => {
  expect(cardOptionsReleaseVelocity([{ y: 0, time: 0 }, { y: 2, time: 30 }, { y: 5, time: 60 }], 65)).toBe(0);
});

it("does not turn an isolated sub-frame event into momentum", () => {
  expect(cardOptionsReleaseVelocity([{ y: 0, time: 0 }, { y: 30, time: 2 }], 3)).toBe(0);
});

it("handles the same swipe consistently at different touch-event rates", () => {
  const sparse = [{ y: 0, time: 0 }, { y: 40, time: 40 }, { y: 80, time: 80 }];
  const dense = Array.from({ length: 11 }, (_, i) => ({ y: i * 8, time: i * 8 }));
  expect(cardOptionsReleaseVelocity(sparse, 90)).toBe(1);
  expect(cardOptionsReleaseVelocity(dense, 90)).toBe(1);
});

it("finishes a nearly completed pull sooner than a full panel movement", () => {
  expect(cardOptionsSettleDuration(20, 400, 0)).toBeLessThan(cardOptionsSettleDuration(400, 400, 0));
  expect(cardOptionsSettleDuration(400, 400, 0)).toBeCloseTo(0.28);
});

it("carries a fast release into a shorter bounded finish", () => {
  expect(cardOptionsSettleDuration(160, 400, 1)).toBeCloseTo(0.16);
  expect(cardOptionsSettleDuration(5, 400, 2)).toBe(0.12);
  expect(cardOptionsSettleDuration(400, 400, 0.5)).toBe(0.3);
});
