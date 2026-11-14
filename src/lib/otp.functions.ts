import { createServerFn } from "@tanstack/react-start";
import { otpRequestSchema, otpVerifySchema, generateOtp, otpExpiresAt } from "./otp-rules";

export const sendOtp = createServerFn({ method: "POST" })
  .inputValidator(input => otpRequestSchema.parse(input))
  .handler(async ({ data }) => {
    const gatewayKey = process.env['LOVABLE_API_KEY'];
    const brevoKey = process.env['BREVO_API_KEY'];
    if (!gatewayKey || !brevoKey) return { ok: false, error: "Email delivery is not configured" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { otpHash } = await import("./otp.server");
    const code = generateOtp();
    const hash = await otpHash(data.email, data.purpose, code);
    const { error } = await supabaseAdmin.from("email_otps").upsert({ email: data.email, purpose: data.purpose, otp_hash: hash, expires_at: otpExpiresAt(Date.now()), attempts: 0, consumed_at: null });
    if (error) return { ok: false, error: "Could not prepare verification code" };
    const response = await fetch("https://connector-gateway.lovable.dev/brevo/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${gatewayKey}`, "X-Connection-Api-Key": brevoKey },
      body: JSON.stringify({ sender: { email: "univibelabs.in@gmail.com", name: "UniVibe Campus" }, to: [{ email: data.email }], subject: data.purpose === "signup" ? "Your UniVibe CU verification code" : "Reset your UniVibe password", textContent: `Your UniVibe verification code is ${code}. It expires in 10 minutes and can be used once. Never share this code.\n\nAn independent student community. Not affiliated with Chandigarh University.` }),
    });
    if (!response.ok) {
      // Provider responses may echo recipients or message bodies; never log OTPs.
      await supabaseAdmin.from("email_otps").delete().eq("email", data.email).eq("purpose", data.purpose).eq("otp_hash", hash);
      return { ok: false, error: `Brevo could not send the code (${response.status}). Please try again later.` };
    }
    return { ok: true, error: null };
  });

export const verifyOtpAccount = createServerFn({ method: "POST" })
  .inputValidator(input => otpVerifySchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { otpHash } = await import("./otp.server");
    const hash = await otpHash(data.email, data.purpose, data.code);
    const { data: valid, error } = await supabaseAdmin.rpc("consume_email_otp", { _email: data.email, _purpose: data.purpose, _hash: hash });
    if (error || !valid) return { ok: false, error: "Invalid or expired code. Request a new code after five failed attempts." };
    if (data.purpose === "signup") {
      const { error: createError } = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true });
      if (createError) return { ok: false, error: "Could not create account. If you already joined, sign in or reset your password. Otherwise request a new code." };
    } else {
      const { data: userId, error: lookupError } = await supabaseAdmin.rpc("otp_auth_user", { _email: data.email });
      if (lookupError || !userId) return { ok: false, error: "Could not reset this account. New students must verify their CU email first." };
      const { error: resetError } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: data.password, email_confirm: true });
      if (resetError) return { ok: false, error: "Could not reset password. Request a new code and try again." };
    }
    return { ok: true, error: null };
  });