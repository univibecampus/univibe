export async function otpHash(email: string, purpose: string, code: string) {
  const secret = process.env['OTP_HASH_SECRET'];
  if (!secret) throw new Error("Email verification is unavailable");
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(`${email}:${purpose}:${code}`)));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}