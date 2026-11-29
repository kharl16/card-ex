import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const auth = vi.hoisted(() => ({
  isAdmin: true,
  isSuperAdmin: true,
  isPermanentSuperAdmin: true,
  loading: false,
  session: { user: { id: "owner-1", email: "kharl16@gmail.com" } } as unknown as null,
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));

const navigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => navigate };
});

// Every Supabase read resolves to an empty result set so the admin shell renders
// without a live backend.
const makeQuery = vi.hoisted(() => {
  const emptyResult = { data: [], error: null, count: 0 };
  const build = (): unknown => {
    const target: unknown = function query() {
      return build();
    };
    Object.defineProperty(target, "then", {
      value: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(emptyResult).then(resolve, reject),
    });
    return new Proxy(target as object, {
      get: (_t, prop) => {
        if (prop === "then") return (target as { then: unknown }).then;
        return build();
      },
      apply: () => build(),
    });
  };
  return build;
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: makeQuery() }));

import AdminCards from "./AdminCards";

afterEach(() => {
  cleanup();
  navigate.mockClear();
});

describe("Card-Ex Admin navigation", () => {
  it("lists every Global library, including Global Cover Photos", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <AdminCards />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    for (const label of [
      "Global Brochure Photos",
      "Global Product Photos",
      "Global Package Photos",
      "Global Testimony Photos",
      "Global Videos",
      "Global Cover Photos",
    ]) {
      expect(await screen.findByRole("button", { name: new RegExp(label, "i") })).toBeInTheDocument();
    }
  });
});
