import { assert, assertMatch } from "https://deno.land/std@0.190.0/testing/asserts.ts";
import { generateOtp } from "./otp.ts";

Deno.test("device codes contain exactly six numeric digits", () => {
  for (let index = 0; index < 100; index++) {
    const code = generateOtp();
    assertMatch(code, /^\d{6}$/);
    assert(Number(code) >= 100000 && Number(code) <= 999999);
  }
});
