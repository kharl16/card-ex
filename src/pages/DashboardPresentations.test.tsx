import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import DashboardPresentations from "./DashboardPresentations";

const createSignedUrl = vi.fn().mockResolvedValue({ data: { signedUrl: "signed.pdf" }, error: null });

vi.mock("@/integrations/supabase/client", () => {
  const rows = [{ id: "1", title: "Opportunity", description: null, file_path: "deck.pdf" }];
  const query = { select: () => query, order: () => query, then: (done: (v: unknown) => void) => done({ data: rows }) };
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: "member" } } }) },
      rpc: (name: string) => Promise.resolve({ data: name === "is_paid_member" }),
      from: () => query,
      storage: { from: () => ({ createSignedUrl: (...args: unknown[]) => createSignedUrl(...args) }) },
    },
  };
});
vi.mock("@/components/presentations/SlideViewer", () => ({ SlideViewer: () => null }));

afterEach(cleanup);

describe("member presentation links", () => {
  it("expire after one minute, so removed access takes effect quickly", async () => {
    window.scrollTo = vi.fn();
    render(<MemoryRouter><DashboardPresentations /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: "Opportunity" }));
    await waitFor(() => expect(createSignedUrl).toHaveBeenCalledWith("deck.pdf", 60));
  });
});
