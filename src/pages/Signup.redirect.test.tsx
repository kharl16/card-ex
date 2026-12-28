import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

const mocks = vi.hoisted(() => ({
  listener: null as null | ((event: string, session: any) => void),
  session: { user: { id: "member-1" } },
  initialSession: null as any,
  destination: vi.fn(async () => "/cards/card-9/edit"),
  signUp: vi.fn(),
  signIn: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  getSession: vi.fn(async () => ({ data: { session: mocks.initialSession } })),
  onAuthStateChange: vi.fn((listener) => {
    mocks.listener = listener;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  }),
  signUp: mocks.signUp,
  signInWithPassword: mocks.signIn,
} } }));
vi.mock("@/lib/authDestination", () => ({ resolveSignInDestination: mocks.destination }));
const authLog = vi.hoisted(() => vi.fn());
vi.mock("@/lib/authClient", () => ({ verifySignupAllowed: vi.fn(), recordAuthEvent: authLog }));
vi.mock("@/components/auth/TurnstileWidget", () => ({
  TurnstileWidget: () => null, turnstileEnabled: false,
  readTurnstileToken: () => null, resetTurnstile: vi.fn(),
}));
import Signup from "./Signup";
import Auth from "./Auth";
import AuthCallback from "./AuthCallback";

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
    mocks.initialSession = mocks.session;
    mocks.listener = null;
    authLog.mockResolvedValue(undefined);
    mocks.signUp.mockImplementation(async () => {
      mocks.listener?.("SIGNED_IN", mocks.session);
      return { data: { session: mocks.session, user: { identities: [{}], created_at: new Date().toISOString() } }, error: null };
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

  const submit = () => {
    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "New Member" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.test" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "NewPassword123!" } });
    fireEvent.submit(screen.getByLabelText("Full Name").closest("form")!);
  };

  it("continues from the returned session even without a SIGNED_IN event or completed analytics", async () => {
    authLog.mockImplementation(() => new Promise(() => {}));
    mocks.signUp.mockResolvedValue({ data: { session: mocks.session, user: { identities: [{}] } }, error: null });
    openSignup(); submit();
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/cards/card-9/edit"));
    expect(mocks.destination).toHaveBeenCalledTimes(1);
  });

  it("shows a persistent confirmation screen without treating an unconfirmed account as signed in", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null, user: { id: "new-user", identities: [{}] } }, error: null });
    openSignup(); submit();
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeVisible();
    expect(screen.getByText("new@example.test")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Create Account" })).not.toBeInTheDocument();
    expect(mocks.destination).not.toHaveBeenCalled();
    await act(async () => mocks.listener?.("SIGNED_IN", mocks.session));
    expect(mocks.destination).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Go to sign in" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/auth");
  });

  it("continues after the newly created user's confirmation without querying inside the auth callback", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null, user: { id: "new-user", identities: [{}] } }, error: null });
    openSignup(); submit();
    await screen.findByRole("heading", { name: "Check your email" });
    act(() => mocks.listener?.("SIGNED_IN", { user: { id: "new-user" } }));
    expect(mocks.destination).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/cards/card-9/edit"));
  });

  it("keeps signup errors on the form instead of showing success", async () => {
    mocks.signUp.mockResolvedValue({ data: {}, error: { message: "Signup unavailable" } });
    openSignup(); submit();
    await waitFor(() => expect(screen.getByRole("button", { name: "Create Account" })).toBeEnabled());
    expect(screen.getByLabelText("Full Name")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Check your email" })).not.toBeInTheDocument();
    expect(mocks.destination).not.toHaveBeenCalled();
  });

  function openAlternate(callback = false) {
    mocks.initialSession = null;
    render(<HelmetProvider><MemoryRouter initialEntries={[callback ? "/auth/callback" : "/auth?mode=signup"]}>
      <Location /><Routes><Route path="/auth" element={<Auth />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<div>Member destination</div>} /></Routes>
    </MemoryRouter></HelmetProvider>);
  }

  it("also continues from the alternate account form when analytics never completes", async () => {
    authLog.mockImplementation(() => new Promise(() => {}));
    mocks.signUp.mockResolvedValue({ data: { session: mocks.session, user: { identities: [{}] } }, error: null });
    openAlternate(); submit();
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/cards/card-9/edit"));
  });

  it("also shows persistent email confirmation from the alternate account form", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null, user: { id: "new-user", identities: [{}] } }, error: null });
    openAlternate(); submit();
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeVisible();
    expect(mocks.destination).not.toHaveBeenCalled();
  });

  it("sign-in also continues from its returned session without waiting for analytics or an auth event", async () => {
    authLog.mockImplementation(() => new Promise(() => {}));
    mocks.signIn.mockResolvedValue({ data: { session: mocks.session }, error: null });
    openAlternate();
    fireEvent.click(screen.getByRole("button", { name: /^Sign in$/ }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "member@example.test" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "NewPassword123!" } });
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/cards/card-9/edit"));
  });

  it("defers destination queries until the email callback's auth listener has returned", async () => {
    openAlternate(true);
    await waitFor(() => expect(mocks.listener).not.toBeNull());
    act(() => mocks.listener?.("SIGNED_IN", mocks.session));
    expect(mocks.destination).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/cards/card-9/edit"));
  });
});