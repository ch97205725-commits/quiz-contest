import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext (S-19)", () => {
  it.each([
    ["/", "/"],
    ["/contests/abc?x=1#y", "/contests/abc?x=1#y"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["https://evil.example", "/"],
    ["evil.example", "/"],
    ["/%2F%2Fevil.example", "/%2F%2Fevil.example"],
    ["/\tevil", "/"],
    ["", "/"],
    [null, "/"],
    [undefined, "/"],
  ])("%s → %s", (input, expected) => {
    expect(safeNext(input as string | null | undefined)).toBe(expected);
  });
});
