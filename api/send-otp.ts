import crypto from "node:crypto";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { email } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || (!cleanEmail.endsWith("@cuchd.in") && !cleanEmail.endsWith("@cumail.in"))) {
      return res.status(400).json({ error: "Only @cuchd.in or @cumail.in emails allowed" });
    }

    const brevoKey = process.env.BREVO_API_KEY;
    if (!brevoKey) {
      return res.status(500).json({ error: "BREVO_API_KEY missing in Vercel Environment Variables" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 10 * 60 * 1000;
    const payload = `${cleanEmail}:${otp}:${expires}`;
    const sig = crypto.createHmac("sha256", brevoKey).update(payload).digest("hex");
    const token = Buffer.from(`${payload}:${sig}`).toString("base64");

    const brevoRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": brevoKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: "UniVibe Campus",
          email: "univibelabs.in@gmail.com",
        },
        to: [{ email: cleanEmail }],
        subject: `${otp} is your UniVibe CU verification code`,
        htmlContent: `<div style="font-family:sans-serif;padding:24px;background:#0a0a0f;color:#ffffff;border-radius:14px;max-width:420px;">
          <h2 style="color:#a855f7;margin:0 0 8px;">UniVibe Campus</h2>
          <p style="color:#d1d5db;font-size:14px;">Your 6-digit verification code is:</p>
          <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#22d3ee;margin:16px 0;">${otp}</div>
          <p style="color:#9ca3af;font-size:12px;">Valid for 10 minutes. Never share this code with anyone.</p>
        </div>`,
      }),
    });

    if (!brevoRes.ok) {
      const errText = await brevoRes.text();
      return res.status(500).json({ error: `Brevo error: ${errText}` });
    }

    return res.status(200).json({ success: true, token });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || "Failed to send OTP" });
  }
}
