import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PublicCardThemePicker from "./PublicCardThemePicker";
import type { Tables } from "@/integrations/supabase/types";

const state = vi.hoisted(() => ({ user: { id: "owner" } as { id: string } | null, save: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock("@/lib/saveCardAmbientTheme", () => ({ saveCardAmbientTheme: state.save }));
const card = { id: "card", user_id: "owner", theme: { ambientTheme: "classic" }, cover_url: "cover.jpg" } as unknown as Tables<"cards">;
function mount(onSaved = vi.fn()) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
    <PublicCardThemePicker card={card} onSaved={onSaved} />
  </QueryClientProvider>);
}
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); state.user = { id: "owner" }; });

it("hides the picker from signed-out visitors and other cardholders", () => {
  state.user = null;
  const view = mount();
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
  view.unmount();
  state.user = { id: "another-member" };
  mount();
  expect(screen.queryByRole("button", { name: "Change theme" })).toBeNull();
});

it("saves a preset in one tap and returns the confirmed card without editing its photos", async () => {
  const saved = { ...card, theme: { ambientTheme: "cosmic" } };
  state.save.mockResolvedValue(saved);
  const onSaved = vi.fn();
  mount(onSaved);
  fireEvent.click(screen.getByRole("button", { name: "Change theme" }));
  fireEvent.click(screen.getByRole("button", { name: "Cosmic Royal" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
  expect(state.save).toHaveBeenCalledWith("card", "owner", "owner", "cosmic");
  expect(saved.cover_url).toBe("cover.jpg");
});

it("keeps the previous theme on failure and lets the owner retry", async () => {
  state.save.mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce(card);
  const onSaved = vi.fn();
  mount(onSaved);
  fireEvent.click(screen.getByRole("button", { name: "Change theme" }));
  fireEvent.click(screen.getByRole("button", { name: "Emerald Sovereign" }));
  await screen.findByRole("alert");
  expect(onSaved).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Classic Minimal" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Emerald Sovereign" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(card));
});

it("ignores repeated taps while a theme is saving", async () => {
  let finish!: (value: typeof card) => void;
  state.save.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  mount();
  fireEvent.click(screen.getByRole("button", { name: "Change theme" }));
  const choice = screen.getByRole("button", { name: "Cosmic Royal" });
  fireEvent.click(choice);
  fireEvent.click(choice);
  await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
  finish(card);
  await waitFor(() => expect(choice).not.toBeDisabled());
});