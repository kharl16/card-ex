import { createRef, type MutableRefObject } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CardEditor from "./CardEditor";

const state = vi.hoisted(() => ({ update: vi.fn() }));
const card = { id: "card-1", user_id: "owner", first_name: "Carl", last_name: "Tam", full_name: "Carl Tam", title: "Old", slug: "carl", theme: {} };
vi.mock("@/integrations/supabase/client", () => {
  const query = () => {
    const chain: any = {
      select: () => chain, eq: () => chain, in: () => chain, order: () => chain,
      single: async () => ({ data: card, error: null }),
      maybeSingle: async () => ({ data: null, error: null }),
      update: (values: unknown) => ({ eq: async () => state.update(values) }),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve),
    };
    return chain;
  };
  return { supabase: { from: query, auth: { getSession: async () => ({ data: { session: null } }) } } };
});
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ isAdmin: false }) }));
vi.mock("@/hooks/usePublishLimit", () => ({ usePublishLimit: () => ({ canPublish: vi.fn(), isAdmin: false }) }));

const open = () => {
  const handlers = { onSaved: vi.fn(), onClose: vi.fn() };
  const closeRef = createRef() as MutableRefObject<(() => void) | null>;
  render(<MemoryRouter><CardEditor focus={{ cardId: "card-1", section: "basics", closeRef, ...handlers }} /></MemoryRouter>);
  return handlers;
};
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); state.update.mockResolvedValue({ error: null }); });

it("saves what was typed as soon as Done is tapped, then closes", async () => {
  const { onSaved, onClose } = open();
  fireEvent.change(await screen.findByLabelText("Title"), { target: { value: "Director" } });
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(state.update).toHaveBeenCalledWith(expect.objectContaining({ title: "Director" }));
  expect(onSaved).toHaveBeenCalled();
});

it("stays open and keeps the typed text when saving fails", async () => {
  state.update.mockResolvedValue({ error: { message: "Offline" } });
  const { onClose } = open();
  fireEvent.change(await screen.findByLabelText("Title"), { target: { value: "Director" } });
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save your changes");
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Title")).toHaveValue("Director");
});
