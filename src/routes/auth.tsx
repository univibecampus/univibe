import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Logo } from "@/components/univibe/Logo";
import { supabase } from "@/integrations/supabase/client";
import { isCuEmail } from "@/lib/hostels";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Verify your CU email — UniVibe" },
      { name: "description", content: "Sign in to UniVibe with a one-time code sent to your Chandigarh University email." },
      { property: "og:title", content: "Verify your CU email — UniVibe" },
      { property: "og:description", content: "Sign in to UniVibe with a one-time code sent to your CU email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/feed", replace: true });
    });
    supabase.auth.getSession().then(({ data }) => data.session && navigate({ to: "/feed", replace: true }));
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isCuEmail(clean)) { toast.error("Use your @cuchd.in or @cumail.in email"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: true, emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("Database error") ? "Only CU emails are allowed" : error.message); return; }
    setEmail(clean);
    setStep("code");
    toast.success("Code sent! Check your CU inbox (and spam).");
  }

  async function verify() {
    if (code.length < 6) return;
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (error) { toast.error("That code didn't work — try again"); return; }
    navigate({ to: "/feed", replace: true });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pt-12">
      <button onClick={() => (step === "code" ? setStep("email") : navigate({ to: "/" }))} className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <Logo size={56} />
      {step === "email" ? (
        <form onSubmit={sendCode} className="mt-6 space-y-4">
          <h1 className="text-3xl font-bold">Verify you're a <span className="text-neon">CUian</span></h1>
          <p className="text-muted-foreground">We'll email a one-time code. You'll get a random anonymous handle — no names, ever.</p>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="email" inputMode="email" autoComplete="email" placeholder="uid@cuchd.in" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl pl-11 text-base" />
          </div>
          <Button type="submit" variant="neon" size="xl" className="w-full" disabled={busy}>{busy ? "Sending…" : "Send code"}</Button>
        </form>
      ) : (
        <div className="mt-6 space-y-5">
          <h1 className="text-3xl font-bold">Enter your code</h1>
          <p className="text-muted-foreground">Sent to <span className="text-foreground">{email}</span>. You can also just tap the link in the email.</p>
          <InputOTP maxLength={6} value={code} onChange={setCode} onComplete={verify}>
            <InputOTPGroup>
              {Array.from({ length: 6 }).map((_, i) => <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />)}
            </InputOTPGroup>
          </InputOTP>
          <Button variant="neon" size="xl" className="w-full" disabled={busy || code.length < 6} onClick={verify}>{busy ? "Verifying…" : "Verify & enter"}</Button>
          <button onClick={() => sendCode()} className="w-full text-center text-sm text-muted-foreground" disabled={busy}>Resend code</button>
        </div>
      )}
    </main>
  );
}
