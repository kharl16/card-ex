import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PublicCardBrandingPanel from "./PublicCardBrandingPanel";
import type { Tables } from "@/integrations/supabase/types";

const state = vi.hoisted(() => ({ user: { id: "owner" }, save: vi.fn(), isSuperAdmin: false }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.user, isSuperAdmin: state.isSuperAdmin }) }));
vi.mock("@/components/templates/ChangeTemplateDialog", () => ({ ChangeTemplateDialog: () => null }));
vi.mock("@/components/ambient/PublicCardThemePicker", () => ({ default: () => null }));
vi.mock("@/lib/cardBranding", async original => ({ ...await original<typeof import("@/lib/cardBranding")>(), saveCardBranding: state.save }));
const card = { id: "card-1", user_id: "owner", full_name: "Carlomagno", title: "Old title", company: "Old subtitle", bio: "Old description" } as Tables<"cards">;
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
afterEach(cleanup);
beforeEach(() => { window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })); vi.clearAllMocks(); state.user = { id: "owner" }; state.isSuperAdmin = false; });

const openCardOptions = () => fireEvent.click(screen.getByRole("button", { name: /^Card options$/ }));

it("keeps the owner actions hidden until the Card options swipe panel opens", () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit branding" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Layouts" })).toBeNull();
  openCardOptions();
  expect(screen.getByRole("button", { name: "Change theme" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Edit branding" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Layouts" })).toBeVisible();
});

it("saves all three edited values and passes persisted branding back to the public card", async () => {
  const saved = { ...card, title: "Director", company: "Tagex", bio: "My real branding" };
  state.save.mockResolvedValue(saved);
  const onSaved = vi.fn();
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={onSaved} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Edit branding" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Director" } });
  fireEvent.change(screen.getByLabelText("Subtitle / company"), { target: { value: "Tagex" } });
  fireEvent.change(screen.getByLabelText("Description / bio"), { target: { value: "My real branding" } });
  fireEvent.click(screen.getByRole("button", { name: "Save branding" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
  expect(state.save).toHaveBeenCalledWith("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "My real branding" }, "card", false);
});

it("lets a super admin confirm branding for every member's card", async () => {
  state.isSuperAdmin = true;
  state.save.mockResolvedValue(card);
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Edit branding" }));
  fireEvent.click(screen.getByLabelText("Apply to every member's card"));
  fireEvent.click(screen.getByRole("button", { name: "Save branding" }));
  expect(state.save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Yes, update every card" }));
  await waitFor(() => expect(state.save).toHaveBeenCalledWith("card-1", "owner", "owner", expect.anything(), "all", true));
});

it("retains unsaved changes for a retry after a failed save", async () => {
  state.save.mockRejectedValue(new Error("Offline"));
  const onSaved = vi.fn();
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={onSaved} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Edit branding" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Director" } });
  fireEvent.click(screen.getByRole("button", { name: "Save branding" }));
  await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(screen.getByLabelText("Title")).toHaveValue("Director"));
  expect(onSaved).not.toHaveBeenCalled();
});

it("tucks the actions away when the close handle is tapped", () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  fireEvent.click(screen.getByRole("button", { name: "Swipe up to close card options" }));
  expect(screen.queryByRole("button", { name: "Edit branding" })).toBeNull();
  expect(screen.getByRole("button", { name: /^Card options$/ })).toHaveAttribute("aria-expanded", "false");
});

it("never shows private card controls to unrelated visitors", () => {
  state.user = { id: "visitor" };
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  expect(screen.getByRole("link", { name: /Tools Vault/ })).toHaveAttribute("href", "/dashboard");
  expect(screen.getByRole("button", { name: "Install Card-Ex" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit branding" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Layouts" })).toBeNull();
});

it("keeps install hidden when the browser confirms installation inside the panel", () => {
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  fireEvent(window, new Event("appinstalled"));
  expect(screen.queryByRole("button", { name: "Install Card-Ex" })).toBeNull();
  expect(screen.getByRole("link", { name: /Tools Vault/ })).toBeVisible();
});

it("keeps super-admin editing available without exposing owner-only theme changes", () => {
  state.user = { id: "admin" };
  state.isSuperAdmin = true;
  render(<MemoryRouter><PublicCardBrandingPanel card={card} onSaved={vi.fn()} /></MemoryRouter>);
  openCardOptions();
  expect(screen.getByRole("button", { name: "Edit branding" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Layouts" })).toHaveAttribute("href", "/dashboard/layout-templates");
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
});
