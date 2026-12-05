import { describe, expect, it } from "vitest";
import { signupAllowed } from "./signup";

describe("signupAllowed", () => {
  it("permite crear la primera cuenta", () => {
    expect(signupAllowed(0)).toBe(true);
  });

  it("impide crear más cuentas en una app personal", () => {
    expect(signupAllowed(1)).toBe(false);
  });
});
