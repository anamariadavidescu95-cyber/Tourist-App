import { describe, it, expect } from "vitest";
import { getAuthHeaders, isAuthenticated, logout } from "./auth";

describe("auth service", () => {
  it("is unauthenticated without a token", () => {
    expect(isAuthenticated()).toBe(false);
  });

  it("detects a stored token and builds headers", () => {
    localStorage.setItem("access_token", "abc");
    expect(isAuthenticated()).toBe(true);
    expect(getAuthHeaders().Authorization).toContain("abc");
  });

  it("logout removes the token", () => {
    localStorage.setItem("access_token", "abc");
    logout();
    expect(isAuthenticated()).toBe(false);
  });
});
