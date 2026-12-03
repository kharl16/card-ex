import { describe, expect, it } from "vitest";
import templates from "./__fixtures__/industryTemplates.json";
import { getCardBackgroundPhoto } from "./cardBackgroundPhoto";
import type { CardTheme } from "./theme";

describe("photographic template backgrounds", () => {
  for (const template of templates) {
    it(`${template.category} uses the exact cover scene behind the card`, () => {
      expect(getCardBackgroundPhoto(template.layout_data.theme as CardTheme, template.layout_data.cover_url)).toBe(template.layout_data.cover_url);
    });
  }
  it("keeps unrelated member designs unchanged", () => {
    expect(getCardBackgroundPhoto({ backgroundType: "solid" } as CardTheme, "/member-cover.jpg")).toBeNull();
  });
  it("supports saved photographic layouts with a separate coordinated image", () => {
    expect(getCardBackgroundPhoto({ backgroundType: "photo", backgroundPhotoUrl: "/showroom.jpg" } as CardTheme, "/car.jpg")).toBe("/showroom.jpg");
  });
});