import { describe, expect, it } from "vitest";
import { composedOgImage, getSocialPreview, wrapPreviewDescription } from "../../supabase/functions/_shared/socialPreview";

describe("member social preview branding", () => {
  const card = {
    full_name: "Carlomagno Tamayao",
    title: "Founder",
    company: "Card-Ex",
    bio: "Helping entrepreneurs build meaningful connections.",
    avatar_url: null,
  };

  it("passes saved title, subtitle and bio to the image generator", () => {
    const preview = getSocialPreview(card);
    const url = new URL(composedOgImage("https://example.test/functions/v1", preview));
    expect(preview.title).toBe("Carlomagno Tamayao — Founder — Card-Ex");
    expect(url.searchParams.get("subtitle")).toBe("Founder • Card-Ex");
    expect(url.searchParams.get("title")).toBe("Founder");
    expect(url.searchParams.get("company")).toBe("Card-Ex");
    expect(url.searchParams.get("description")).toBe(card.bio);
  });

  it("changes the image URL when saved branding changes", () => {
    const first = composedOgImage("https://example.test", getSocialPreview(card));
    const updated = composedOgImage("https://example.test", getSocialPreview({ ...card, bio: "My updated biography." }));
    expect(updated).not.toBe(first);
    expect(new URL(updated).searchParams.get("description")).toBe("My updated biography.");
  });

  it("leaves missing member branding empty instead of inventing placeholders", () => {
    const preview = getSocialPreview({ ...card, title: null, company: "  ", bio: null });
    expect(preview.subtitle).toBe("");
    expect(preview.description).toBe("");
  });

  it("preserves special characters through URL encoding", () => {
    const bio = 'Advice & growth <together> — "your future"';
    const url = new URL(composedOgImage("https://example.test", getSocialPreview({ ...card, bio })));
    expect(url.searchParams.get("description")).toBe(bio);
    expect(wrapPreviewDescription(bio)).toEqual([bio]);
  });

  it("bounds a long biography to two readable lines", () => {
    const lines = wrapPreviewDescription("meaningful connections ".repeat(30));
    expect(lines).toHaveLength(2);
    expect(lines.every((line) => line.length <= 86)).toBe(true);
    expect(lines[1].endsWith("…")).toBe(true);
  });
});