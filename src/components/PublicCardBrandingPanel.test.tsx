import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PublicCardBrandingPanel, { shouldOpenCardOptions } from "./PublicCardBrandingPanel";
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
