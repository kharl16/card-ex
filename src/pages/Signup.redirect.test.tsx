import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

const mocks = vi.hoisted(() => ({
  listener: null as null | ((event: string, session: any) => void),
  session: { user: { id: "member-1" } },
  destination: vi.fn(async () => "/cards/card-9/edit"),
  signUp: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  getSession: vi.fn(async () => ({ data: { session: mocks.session } })),
  onAuthStateChange: vi.fn((listener) => {
    mocks.listener = listener;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  }),
  signUp: mocks.signUp,
} } }));
vi.mock("@/lib/authDestination", () => ({ resolveSignInDestination: mocks.destination }));
vi.mock("@/lib/authClient", () => ({ verifySignupAllowed: vi.fn(), recordAuthEvent: vi.fn() }));
vi.mock("@/components/auth/TurnstileWidget", () => ({
  TurnstileWidget: () => null, turnstileEnabled: false,
  readTurnstileToken: () => null, resetTurnstile: vi.fn(),
}));
import Signup from "./Signup";

function Location() {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{pathname}{search}</div>;
}
function openSignup(path = "/signup?ref=CEX-OWNER") {
  render(<HelmetProvider><MemoryRouter initialEntries={[path]}>
    <Location /><Routes><Route path="/signup" element={<Signup />} />
      <Route path="*" element={<div>Member destination</div>} /></Routes>
  </MemoryRouter></HelmetProvider>);
}

describe("Create Your Own Card-Ex signup destination", () => {
  beforeEach(() => {
    vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear();
    mocks.signUp.mockImplementation(async () => {
      mocks.listener?.("SIGNED_IN", mocks.session);
      return { data: { user: { identities: [{}], created_at: new Date().toISOString() } }, error: null };
    });
  });

  it("keeps an existing member on referral signup through initial session and background auth events", async () => {
    openSignup();
    await act(async () => {
      mocks.listener?.("INITIAL_SESSION", mocks.session);
      mocks.listener?.("TOKEN_REFRESHED", mocks.session);
      mocks.listener?.("SIGNED_IN", mocks.session);
    });
    expect(screen.getByTestId("location")).toHaveTextContent("/signup?ref=CEX-OWNER");
    expect(screen.getByLabelText("Full Name")).toBeVisible();
    expect(localStorage.getItem("cardex_referral_code")).toBe("CEX-OWNER");
    expect(mocks.destination).not.toHaveBeenCalled();
  });

  it("also keeps signup without a referral available to signed-in members", async () => {
    openSignup("/signup");
    await act(async () => mocks.listener?.("INITIAL_SESSION", mocks.session));
    expect(screen.getByTestId("location").textContent).toBe("/signup");
    expect(screen.getByLabelText("Full Name")).toBeVisible();
  });

  it("still continues to the member destination after a new signup signs in successfully", async () => {
    openSignup();
    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "New Member" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.test" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "NewPassword123!" } });
    fireEvent.submit(screen.getByLabelText("Full Name").closest("form")!);
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/cards/card-9/edit"));
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.objectContaining({ data: { full_name: "New Member", referral_code: "CEX-OWNER" } }),
    }));
  });
});