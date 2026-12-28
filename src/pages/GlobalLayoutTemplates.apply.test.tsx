import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import GlobalLayoutTemplates from "./GlobalLayoutTemplates";

const state = vi.hoisted(() => ({ email: "member@example.com", rpc: vi.fn() }));
const cards = [
  { id: "card-new", user_id: "me", full_name: "Newest Card", slug: "new", theme: {} },
  { id: "card-old", user_id: "me", full_name: "Older Card", slug: "old", theme: {} },
];
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: state.rpc, from: () => ({ select: () => ({ eq: () => ({ order: () => Promise.resolve({ data: cards, error: null }) }) }) }) },
}));
vi.mock("@/contexts/AuthContext", () => {
  const PERMANENT_SUPER_ADMIN_EMAIL = "kharl16@gmail.com";
  return { PERMANENT_SUPER_ADMIN_EMAIL, useAuth: () => ({ user: { id: "me", email: state.email }, isAdmin: state.email === PERMANENT_SUPER_ADMIN_EMAIL }) };
});
vi.mock("@/hooks/useTemplates", () => {
  const value = { templates: [{ id: "layout", name: "Ocean", owner_id: "admin", visibility: "global", layout_data: {} }], loading: false, loadTemplates: vi.fn(), deleteTemplate: vi.fn() };
  return { useTemplates: () => value };
});
vi.mock("@/components/templates/SaveTemplateDialog", () => ({ SaveTemplateDialog: () => null }));
vi.mock("@/components/templates/TemplatePreviewDialog", () => ({ TemplatePreviewDialog: () => null }));
vi.mock("@/components/templates/EditTemplateDialog", () => ({ EditTemplateDialog: () => null }));
vi.mock("@/components/templates/MyTemplatesManager", () => ({ MyTemplatesManager: () => null }));
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

afterEach(cleanup);
beforeEach(() => {
  state.email = "member@example.com";
  state.rpc.mockReset().mockResolvedValue({ data: 1, error: null });
});

async function openApply() {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><GlobalLayoutTemplates /></MemoryRouter></QueryClientProvider>);
  const apply = await screen.findByRole("button", { name: "Apply" });
  await waitFor(() => expect(apply).toBeEnabled());
  fireEvent.click(apply);
}

it("applies a member's layout to the one named card, with no way to change the others", async () => {
  await openApply();
  expect(screen.queryByRole("checkbox", { name: "Apply to all my cards" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Apply to this card" }));
  await waitFor(() => expect(state.rpc).toHaveBeenCalledWith("apply_owned_card_layout", { p_template_id: "layout", p_keep_cover: true, p_card_id: "card-new" }));
});

it("changes every card only after the admin account ticks the choice", async () => {
  state.email = "kharl16@gmail.com";
  await openApply();
  expect(screen.getByRole("checkbox", { name: "Apply to all my cards" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: "Apply to all my cards" }));
  fireEvent.click(screen.getByRole("button", { name: "Apply to all my cards" }));
  await waitFor(() => expect(state.rpc).toHaveBeenCalledWith("apply_owned_card_layout", { p_template_id: "layout", p_keep_cover: true }));
});
