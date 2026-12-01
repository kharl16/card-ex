import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, maybeSingle } = vi.hoisted(() => ({
  from: vi.fn(),
  maybeSingle: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: from.mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle,
    })),
  }),
}));

import getCard from "./get-card";

describe("MCP public-card lookup", () => {
  beforeEach(() => {
    from.mockClear();
    maybeSingle.mockReset().mockResolvedValue({ data: null, error: null });
  });

  it("uses the public view that excludes suspended card owners", async () => {
    await (getCard as any).handler({ slug: "active-card" });
    expect(from).toHaveBeenCalledWith("cards_public");
    expect(from).not.toHaveBeenCalledWith("cards");
  });
});
