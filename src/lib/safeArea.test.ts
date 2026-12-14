import { afterEach, describe, expect, it } from "vitest";
import { clampToSafeViewport } from "./safeArea";

function setViewport(width: number, height: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
}

function setInset(side: "top" | "right" | "bottom" | "left", value: number) {
  document.documentElement.style.setProperty(`--safe-area-inset-${side}`, `${value}px`);
}

describe("safe viewport dragging", () => {
  afterEach(() => {
    for (const side of ["top", "right", "bottom", "left"]) {
      document.documentElement.style.removeProperty(`--safe-area-inset-${side}`);
    }
  });

  it("keeps a 48px control 12px from ordinary screen edges", () => {
    setViewport(390, 844);
    expect(clampToSafeViewport(-100, 9999, 48, 48)).toEqual({ x: 12, y: 784 });
  });

  it("keeps landscape controls clear of a 47px notch and 21px home bar", () => {
    setViewport(844, 390);
    setInset("left", 47);
    setInset("right", 47);
    setInset("bottom", 21);

    expect(clampToSafeViewport(-100, 9999, 48, 48)).toEqual({ x: 47, y: 321 });
    expect(clampToSafeViewport(9999, -100, 48, 48)).toEqual({ x: 749, y: 12 });
  });
});
