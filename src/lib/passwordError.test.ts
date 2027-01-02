import { describe, expect, it } from "vitest";
import { isLeakedPasswordError } from "./passwordError";

describe("leaked password refusal", () => {
  it("is told apart from other weak-password refusals", () => {
    expect(isLeakedPasswordError({ code: "weak_password", reasons: ["pwned"] })).toBe(true);
    expect(isLeakedPasswordError({ code: "weak_password", reasons: ["length"] })).toBe(false);
    expect(isLeakedPasswordError(new Error("Invalid login credentials"))).toBe(false);
  });
});
