import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createUnlockToken,
  UNLOCK_TTL_SECONDS,
  verifyUnlockToken,
} from "./pin-lock";

const USER = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.stubEnv("PIN_UNLOCK_SECRET", "test-secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("createUnlockToken / verifyUnlockToken", () => {
  it("round-trips a valid token", () => {
    const token = createUnlockToken(USER);
    expect(verifyUnlockToken(token, USER)).toBe(true);
  });

  it("rejects a token bound to another user", () => {
    const token = createUnlockToken(USER);
    expect(verifyUnlockToken(token, "22222222-2222-4222-8222-222222222222")).toBe(false);
  });

  it("rejects undefined and malformed tokens", () => {
    expect(verifyUnlockToken(undefined, USER)).toBe(false);
    expect(verifyUnlockToken("", USER)).toBe(false);
    expect(verifyUnlockToken("no-dot-here", USER)).toBe(false);
    expect(verifyUnlockToken("a.b.c", USER)).toBe(false);
  });

  it("rejects a tampered payload", () => {
    const token = createUnlockToken(USER);
    const [, mac] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ sub: USER, exp: Math.floor(Date.now() / 1000) + 9999 })
    ).toString("base64url");
    expect(verifyUnlockToken(`${forged}x.${mac}`, USER)).toBe(false);
  });

  it("rejects a tampered mac", () => {
    const token = createUnlockToken(USER);
    const [payload] = token.split(".");
    expect(verifyUnlockToken(`${payload}.AAAA${"B".repeat(39)}`, USER)).toBe(false);
  });

  it("rejects a token signed with a different secret", () => {
    const token = createUnlockToken(USER);
    vi.stubEnv("PIN_UNLOCK_SECRET", "other-secret");
    expect(verifyUnlockToken(token, USER)).toBe(false);
  });

  it("rejects an expired token", () => {
    vi.useFakeTimers();
    const token = createUnlockToken(USER);
    vi.advanceTimersByTime((UNLOCK_TTL_SECONDS + 1) * 1000);
    expect(verifyUnlockToken(token, USER)).toBe(false);
  });

  it("still accepts a token just inside the window", () => {
    vi.useFakeTimers();
    const token = createUnlockToken(USER);
    vi.advanceTimersByTime((UNLOCK_TTL_SECONDS - 5) * 1000);
    expect(verifyUnlockToken(token, USER)).toBe(true);
  });

  it("throws when PIN_UNLOCK_SECRET is unset", () => {
    vi.stubEnv("PIN_UNLOCK_SECRET", "");
    expect(() => createUnlockToken(USER)).toThrow("PIN_UNLOCK_SECRET is not set");
  });
});
