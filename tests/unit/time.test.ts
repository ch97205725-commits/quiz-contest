import { afterAll, describe, expect, it } from "vitest";
import { parseKstInput, toKstInputValue } from "@/lib/time";

const original = process.env.TZ;
afterAll(() => { process.env.TZ = original; });

describe.each(["UTC", "America/New_York", "Asia/Seoul"])("parseKstInput (TZ=%s)", (tz) => {
  it("한국 시각으로 해석한다", () => {
    process.env.TZ = tz;
    expect(parseKstInput("2026-12-15T09:00")).toBe("2026-12-15T00:00:00.000Z");
    expect(parseKstInput("2026-12-15T09:00:00+09:00")).toBe("2026-12-15T00:00:00.000Z");
    expect(parseKstInput("2026-12-15T00:00:00Z")).toBe("2026-12-15T00:00:00.000Z");
    expect(parseKstInput("2026-12-15T09:00:30")).toBe("2026-12-15T00:00:30.000Z");
    expect(toKstInputValue(new Date("2026-12-15T00:00:00Z"))).toBe("2026-12-15T09:00");
  });
  it("잘못된 형식은 거부한다", () => {
    process.env.TZ = tz;
    for (const bad of ["", "2026-12-15", "2026-02-30T09:00", "2026-12-15 09:00", "2026-12-15T25:00", "내일 9시", "2026-12-15T09:00+9", null]) {
      expect(parseKstInput(bad as string)).toBeNull();
    }
  });
});
