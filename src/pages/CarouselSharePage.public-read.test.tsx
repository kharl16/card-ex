import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import CarouselSharePage from "./CarouselSharePage";

const from = vi.fn((_table: string) => ({
  select: () => ({
    eq: () => ({
      single: async () => ({ data: { full_name: "Ana Cruz", slug: "ana", product_images: [{ url: "https://example.com/item.jpg" }] }, error: null }),
    }),
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (table: string) => from(table) } }));

describe("visitor photo share page", () => {
  it("reads only the public card details, never the full card record", async () => {
    render(
      <MemoryRouter initialEntries={["/c/ana/share/products"]}>
        <Routes>
          <Route path="/c/:slug/share/:carouselKind" element={<CarouselSharePage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole("heading", { name: "1 Image" });
    expect(from.mock.calls.map(([table]) => table)).toEqual(["cards_public"]);
  });
});
