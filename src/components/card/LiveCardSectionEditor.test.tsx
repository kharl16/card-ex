import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import LiveCardSectionEditor from "./LiveCardSectionEditor";
import type { CardEditorFocus } from "@/pages/CardEditor";

const state = vi.hoisted(() => ({ save: vi.fn(), isSuperAdmin: false }));
const saved = { id: "card-1", user_id: "owner", title: "Director", company: "Tagex", bio: "My story" };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "owner" }, isSuperAdmin: state.isSuperAdmin }) }));
vi.mock("@/components/auth/RequireAuth", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/lib/cardBranding", async original => ({ ...await original<typeof import("@/lib/cardBranding")>(), saveCardBranding: state.save }));
// Stands in for the editor: Done runs the extra step, as CardEditor does after saving.
vi.mock("@/pages/CardEditor", () => ({
  default: ({ focus }: { focus: CardEditorFocus }) => <>
    {focus.extra}
    <button onClick={() => void focus.beforeClose?.(saved as never).then(ok => ok && focus.onClose())}>{focus.doneLabel}</button>
  </>,
}));
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const card = { id: "card-1", user_id: "owner", full_name: "Carlomagno" };
const open = (onClose = vi.fn()) => {
  render(<LiveCardSectionEditor card={card} section="basics" onSaved={vi.fn()} onClose={onClose} />);
  return onClose;
};
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); state.isSuperAdmin = false; state.save.mockResolvedValue(saved); });

it("changes only this card unless the owner picks more cards", async () => {
  const onClose = open();
  expect(screen.queryByRole("radio", { name: "Apply to every member's card" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(state.save).not.toHaveBeenCalled();
});

it("copies title, company and bio to all of the owner's cards when chosen", async () => {
  open();
  fireEvent.click(screen.getByRole("radio", { name: "Apply to all my cards" }));
  fireEvent.click(screen.getByRole("button", { name: "Save to all my cards" }));
  await waitFor(() => expect(state.save).toHaveBeenCalledWith("card-1", "owner", "owner", { title: "Director", subtitle: "Tagex", description: "My story" }, "owned", false));
});

it("asks a super admin to confirm before changing every member's card", async () => {
  state.isSuperAdmin = true;
  open();
  fireEvent.click(screen.getByRole("radio", { name: "Apply to every member's card" }));
  fireEvent.click(screen.getByRole("button", { name: "Save to every member's card" }));
  const yes = await screen.findByRole("button", { name: "Yes, update every card" });
  expect(state.save).not.toHaveBeenCalled();
  fireEvent.click(yes);
  await waitFor(() => expect(state.save).toHaveBeenCalledWith("card-1", "owner", "owner", expect.anything(), "all", true));
});
