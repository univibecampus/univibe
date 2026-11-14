import { z } from "zod";
import { isCuEmail } from "./hostels";
export const OTP_TTL_MS = 10 * 60 * 1000;
export const otpRequestSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254).refine(isCuEmail, "Use your CU email"), purpose: z.enum(["signup", "reset"]) });
export const otpVerifySchema = otpRequestSchema.extend({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"), password: z.string().min(8, "Password must have at least 8 characters").max(128) });
export function generateOtp() {
  const limit = Math.floor(0x100000000 / 1000000) * 1000000;
  let value: number;
  do { value = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0; } while (value >= limit);
  return String(value % 1000000).padStart(6, "0");
}
export function otpExpiresAt(now: number) { return new Date(now + OTP_TTL_MS).toISOString(); }