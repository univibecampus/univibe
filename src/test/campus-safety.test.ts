import { expect, it } from "vitest";
import { contentSafetyError, isContentHidden } from "@/lib/campus-safety";
it("blocks 10-digit Indian phone numbers including spaced numbers", () => { expect(contentSafetyError("Call 9876543210")).not.toBeNull(); expect(contentSafetyError("Call +91 98765 43210")).not.toBeNull(); expect(contentSafetyError("Meet by Block 3")).toBeNull(); });
it("blocks both CU email domains", () => { expect(contentSafetyError("student@cuchd.in")).not.toBeNull(); expect(contentSafetyError("student@CUMAIL.in")).not.toBeNull(); });
it("blocks severe harassment", () => { expect(contentSafetyError("I will kill you")).not.toBeNull(); expect(contentSafetyError("go kill yourself")).not.toBeNull(); expect(contentSafetyError("The campus is lively")).toBeNull(); });
it("hides content starting at three unique reports", () => { expect(isContentHidden(2)).toBe(false); expect(isContentHidden(3)).toBe(true); });