import { describe, expect, it } from "vitest";
import { isAfterHours, nextWeeklyReset } from "@/lib/ist";
import { isCuEmail } from "@/lib/hostels";

// IST = UTC+5:30
describe("UniVibe rules", () => {
  it("After-Hours opens at 10:00 PM IST", () => {
    expect(isAfterHours(new Date("2026-11-12T16:30:00Z"))).toBe(true); // 22:00 IST
    expect(isAfterHours(new Date("2026-11-12T16:29:00Z"))).toBe(false); // 21:59 IST
  });
  it("After-Hours closes at 2:00 AM IST", () => {
    expect(isAfterHours(new Date("2026-11-12T20:29:00Z"))).toBe(true); // 01:59 IST
    expect(isAfterHours(new Date("2026-11-12T20:30:00Z"))).toBe(false); // 02:00 IST
  });
  it("Hostel Wars resets Monday 12:00 AM IST", () => {
    // Fri 13 Nov 2026 01:11 IST -> Mon 16 Nov 00:00 IST = Sun 15 Nov 18:30Z
    expect(nextWeeklyReset(new Date("2026-11-12T19:41:00Z")).toISOString()).toBe("2026-11-15T18:30:00.000Z");
  });
  it("only CU emails are allowed", () => {
    expect(isCuEmail("a@cuchd.in")).toBe(true);
    expect(isCuEmail("b@CUMAIL.in")).toBe(true);
    expect(isCuEmail("c@gmail.com")).toBe(false);
  });
});
