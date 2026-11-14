import crypto from "node:crypto";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { email, otp, token } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanOtp = String(otp || "").trim();

    const brevoKey = process.env.BREVO_API_KEY;
    if (!brevoKey) {
      return res.status(500).json({ error: "Server configuration error" });
    }

    const decoded = Buffer.from(String(token || ""), "base64").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) {
      return res.status(400).json({ error: "Invalid verification session" });
    }

    const [tokEmail, tokOtp, tokExp, tokSig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", brevoKey)
      .update(`${tokEmail}:${tokOtp}:${tokExp}`)
      .digest("hex");

    if (tokSig !== expectedSig) {
      return res.status(400).json({ error: "Tampered verification token" });
    }
    if (Date.now() > Number(tokExp)) {
      return res.status(400).json({ error: "Code expired — request a new one" });
    }
    if (tokEmail !== cleanEmail || tokOtp !== cleanOtp) {
      return res.status(400).json({ error: "Incorrect 6-digit code" });
    }

    return res.status(200).json({ success: true, verified: true });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || "Verification failed" });
  }
}
