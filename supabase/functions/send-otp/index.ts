import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { email, mode } = await req.json();
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanEmail || (!cleanEmail.endsWith("@cuchd.in") && !cleanEmail.endsWith("@cumail.in"))) {
      return new Response(JSON.stringify({ error: "Only @cuchd.in or @cumail.in emails allowed" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const userExists = existingUsers?.users.some((u) => u.email?.toLowerCase() === cleanEmail);

    if (mode === "signup" && userExists) {
      return new Response(JSON.stringify({ error: "Account already exists! Switch to Sign In tab." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (mode === "reset" && !userExists) {
      return new Response(JSON.stringify({ error: "No account found with this CU email. Sign up first." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(otp));
    const otpHash = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

    await supabase.from("email_otps").delete().eq("email", cleanEmail);
    const { error: insErr } = await supabase.from("email_otps").insert({
      email: cleanEmail,
      otp_hash: otpHash,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    
