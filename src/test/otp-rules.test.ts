import { expect, it } from "vitest";
import { generateOtp, otpExpiresAt, otpVerifySchema } from "@/lib/otp-rules";
it("generates six numeric digits", () => { for (let i=0;i<20;i++) expect(generateOtp()).toMatch(/^\d{6}$/); });
it("expires codes after exactly ten minutes", () => { expect(otpExpiresAt(Date.parse("2026-11-15T10:00:00Z"))).toBe("2026-11-15T10:10:00.000Z"); });
it("requires at least eight password characters", () => { const base={email:"student@cuchd.in",purpose:"signup",code:"123456"}; expect(otpVerifySchema.safeParse({...base,password:"1234567"}).success).toBe(false); expect(otpVerifySchema.safeParse({...base,password:"12345678"}).success).toBe(true); });
it("rejects non-CU signup addresses", () => { expect(otpVerifySchema.safeParse({email:"student@gmail.com",purpose:"signup",code:"123456",password:"12345678"}).success).toBe(false); });