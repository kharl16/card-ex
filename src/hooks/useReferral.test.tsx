import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMyReferrals } from "./useReferral";

const mocks = vi.hoisted(() => ({ from: vi.fn(), cardSelect: vi.fn(), cardIds: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "referrer" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));

const referral = { id: "referral", referred_user_id: "other-member", referred_card_id: "public-card", payment_id: null };
let referrals: typeof referral[];
let cards: { id: string; slug: string; full_name: string }[];

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("referral public card lookup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    referrals = [referral];
    cards = [{ id: "public-card", slug: "referred-member", full_name: "Referred Member" }];
    mocks.cardIds.mockImplementation(() => Promise.resolve({ data: cards }));
    mocks.cardSelect.mockReturnValue({ in: mocks.cardIds });
    mocks.from.mockImplementation((table: string) => {
      if (table === "referrals") return { select: () => ({ eq: () => ({ order: async () => ({ data: referrals }) }) }) };
      if (table === "profiles") return { select: () => ({ in: async () => ({ data: [] }) }) };
      if (table === "cards_public") return { select: mocks.cardSelect };
      throw new Error(`Unexpected private lookup: ${table}`);
    });
  });

  it("attaches another member's visible card using only the public projection", async () => {
    const { result } = renderHook(() => useMyReferrals(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data[0].referred_card).toEqual(cards[0]);
    expect(mocks.cardSelect).toHaveBeenCalledWith("id, slug, full_name");
    expect(mocks.cardIds).toHaveBeenCalledWith("id", ["public-card"]);
    expect(mocks.from).not.toHaveBeenCalledWith("cards");
  });

  it("retains the referral without revealing a card excluded by public visibility", async () => {
    cards = [];
    const { result } = renderHook(() => useMyReferrals(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data[0].referred_card).toBeUndefined();
  });

  it("does not query cards when no referral has a card", async () => {
    referrals = [{ ...referral, referred_card_id: null }];
    const { result } = renderHook(() => useMyReferrals(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data[0].referred_card).toBeUndefined();
    expect(mocks.from).not.toHaveBeenCalledWith("cards_public");
  });
});