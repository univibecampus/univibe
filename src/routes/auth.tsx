import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Logo } from "@/components/univibe/Logo";
import { supabase } from "@/integrations/supabase/client";
import { isCuEmail } from "@/lib/hostels";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in to UniVibe — CU Campus" },
      { name: "description", content: "Sign in to UniVibe with your Chandigarh University email." },
      { property: "og:title", content: "Sign in to UniVibe — CU Campus" },
      { property: "og:description", content: "Sign in to UniVibe with your Chandigarh University email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [step, setStep] = useState<"form" | "code">("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/feed", replace: true });
    });
    supabase.auth.getSession().then(({ data }) => data.session && navigate({ to: "/feed", replace: true }));
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isCuEmail(clean)) {
      toast.error("Use your @cuchd.in or @cumail.in email");
      return;
    }
    if (password.length < 6) {
      toast.error("Enter your password (min 6 characters)");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: clean, password });
    setBusy(false);
    if (error) {
      toast.error("Invalid email or password");
      return;
    }
    navigate({ to: "/feed", replace: true });
  }

  async function sendOtpCode(e?: React.FormEvent) {
    e?.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isCuEmail(clean)) {
      toast.error("Use your @cuchd.in or @cumail.in email");
      return;
    }
    if (password.length < 6) {
      toast.error("Set a password of at least 6 characters");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("send-otp", {
      body: { email: clean, mode },
    });
    setBusy(false);
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Could not send code");
      return;
    }
    setEmail(clean);
    setStep("code");
    toast.success("6-digit code sent to your CU email!");
  }

  async function verifyAndComplete() {
    if (code.length < 6) return;
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("verify-otp-signup", {
      body: { email, otp: code, password, mode },
    });
    if (error || data?.error) {
      setBusy(false);
      toast.error(data?.error || "That code didn't work — try again");
      return;
    }
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInErr) {
      toast.success("Password saved! Please sign in.");
      setMode("signin");
      setStep("form");
      return;
    }
    toast.success(mode === "reset" ? "Password updated!" : "Welcome to UniVibe!");
    navigate({ to: "/feed", replace: true });
  }

  function switchMode(next: "signin" | "signup" | "reset") {
    setMode(next);
    setStep("form");
    setCode("");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pt-12 pb-10">
      <button
        onClick={() => (step === "code" ? setStep("form") : navigate({ to: "/" }))}
        className="mb-8 flex items-center gap-2 text-sm text-muted-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <Logo size={56} />

      {step === "form" && (
        <div className="mt-6 flex rounded-xl bg-secondary/60 p-1">
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
              mode === "signin" ? "bg-background text-foreground shadow" : "text-muted-foreground"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("signup")}
            className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
              mode === "signup" ? "bg-background text-foreground shadow" : "text-muted-foreground"
            }`}
          >
            New Student? Verify CU Email
          </button>
        </div>
      )}

      {step === "form" ? (
        <form onSubmit={mode === "signin" ? handlePasswordSignIn : sendOtpCode} className="mt-6 space-y-4">
          <h1 className="text-3xl font-bold">
            {mode === "signin" && (
              <>
                Welcome back, <span className="text-neon">CUian</span>
              </>
            )}
            {mode === "signup" && (
              <>
                Verify you're a <span className="text-neon">CUian</span>
              </>
            )}
            {mode === "reset" && (
              <>
                Reset your <span className="text-neon">password</span>
              </>
            )}
          </h1>

          <p className="text-sm text-muted-foreground">
            {mode === "signin" && "Sign in instantly with your CU email and password."}
            {mode === "signup" && "Verify your CU email once & create a password for instant future logins."}
            {mode === "reset" && "Enter your CU email and a new password — we'll send a one-time code to confirm."}
          </p>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="uid@cuchd.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 rounded-xl pl-11 text-base"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type={showPass ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder={mode === "signin" ? "Password" : "Create password (min 6 chars)"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 rounded-xl pl-11 pr-11 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {mode === "signin" && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Forgot password?
              </button>
            </div>
          )}

          <Button type="submit" variant="neon" size="xl" className="w-full" disabled={busy}>
            {busy
              ? mode === "signin"
                ? "Signing in…"
                : "Sending code…"
              : mode === "signin"
              ? "Sign In"
              : "Send 6-digit code"}
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-5">
          <h1 className="text-3xl font-bold">Enter your code</h1>
          <p className="text-muted-foreground">
            Sent to <span className="text-foreground">{email}</span> via UniVibe Campus. Check spam/junk if not in inbox.
          </p>
          <InputOTP maxLength={6} value={code} onChange={setCode} onComplete={verifyAndComplete}>
            <InputOTPGroup>
              {Array.from({ length: 6 }).map((_, i) => (
                <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <Button
            variant="neon"
            size="xl"
            className="w-full"
            disabled={busy || code.length < 6}
            onClick={verifyAndComplete}
          >
            {busy ? "Verifying…" : mode === "reset" ? "Reset & Enter" : "Verify & Create Account"}
          </Button>
          <button
            onClick={() => sendOtpCode()}
            className="w-full text-center text-sm text-muted-foreground"
            disabled={busy}
          >
            Resend code
          </button>
        </div>
      )}

      <p className="mt-auto pt-8 text-center text-xs text-muted-foreground">
        UniVibe is an independent student-run community and is not officially affiliated with Chandigarh University.
      </p>
    </main>
  );
}
