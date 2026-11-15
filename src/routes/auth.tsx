import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Logo } from "@/components/univibe/Logo";
import { isCuEmail } from "@/lib/hostels";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "CU student sign-in — UniVibe" }, { name: "description", content: "Sign in with your password or verify your CU email to join UniVibe." }, { property: "og:title", content: "CU student sign-in — UniVibe" }, { property: "og:description", content: "Password sign-in and verified CU student signup." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "reset" | "update_password">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update_password");
        setSent(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  function changeMode(next: "signin" | "signup" | "reset") {
    setMode(next);
    setSent(false);
    setCode("");
    setPassword("");
  }

  async function sendCode(clean: string) {
    if (mode === "signup") {
      if (password.length < 8) {
        toast.error("Password must have at least 8 characters");
        return false;
      }
      const { error } = await supabase.auth.signUp({
        email: clean,
        password,
        options: { emailRedirectTo: "https://univibe.club/feed" },
      });
      if (error) {
        toast.error(error.message);
        return false;
      }
      return true;
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(clean, {
        redirectTo: "https://univibe.club/auth",
      });
      if (error) {
        toast.error(error.message);
        return false;
      }
      return true;
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "update_password") {
      if (password.length < 8) {
        toast.error("New password must have at least 8 characters");
        return;
      }
      setBusy(true);
      try {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
          toast.error(error.message);
          return;
        }
        toast.success("Password updated! Welcome to UniVibe.");
        setPassword("");
        navigate({ to: "/feed", replace: true });
      } finally {
        setBusy(false);
      }
      return;
    }

    const clean = email.trim().toLowerCase();
    if (!isCuEmail(clean)) {
      toast.error("Use your @cuchd.in or @cumail.in email");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        if (password.length < 8) {
          toast.error("Password must have at least 8 characters");
          return;
        }
        const { error } = await supabase.auth.signInWithPassword({ email: clean, password });
        if (error) {
          toast.error("Email or password didn’t match. Try again or reset your password.");
          return;
        }
        setPassword("");
        navigate({ to: "/feed", replace: true });
        return;
      }

      if (!sent) {
        const ok = await sendCode(clean);
        if (!ok) return;
        setEmail(clean);
        setSent(true);
        toast.success("Verification email sent! Check your CU inbox and spam.");
        return;
      }

      if (!/^\d{6}$/.test(code)) {
        toast.error("Enter the 6-digit code from your email");
        return;
      }

      if (mode === "signup") {
        const { error } = await supabase.auth.verifyOtp({
          email: clean,
          token: code,
          type: "signup",
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        setPassword("");
        navigate({ to: "/feed", replace: true });
      } else {
        if (password.length < 8) {
          toast.error("New password must have at least 8 characters");
          return;
        }
        const { error: verifyErr } = await supabase.auth.verifyOtp({
          email: clean,
          token: code,
          type: "recovery",
        });
        if (verifyErr) {
          toast.error(verifyErr.message);
          return;
        }
        const { error: updateErr } = await supabase.auth.updateUser({ password });
        if (updateErr) {
          toast.error(updateErr.message);
          return;
        }
        setPassword("");
        navigate({ to: "/feed", replace: true });
      }
    } catch {
      toast.error("Unable to complete this request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pt-12 pb-12">
      <Button variant="ghost" onClick={() => sent ? setSent(false) : (mode === "reset" || mode === "update_password") ? changeMode("signin") : navigate({ to: "/" })} className="mb-8 w-fit text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Back</Button>
      <Logo size={56} />
      {mode !== "update_password" && (
        <div className="glass mt-6 grid grid-cols-2 rounded-2xl p-1" role="tablist" aria-label="Account mode">
          <Button role="tab" aria-selected={mode === "signin"} variant={mode === "signin" ? "neon" : "ghost"} className="h-auto whitespace-normal rounded-xl py-2 text-xs" onClick={() => changeMode("signin")}>Sign In with Password</Button>
          <Button role="tab" aria-selected={mode === "signup"} variant={mode === "signup" ? "neon" : "ghost"} className="h-auto whitespace-normal rounded-xl py-2 text-xs" onClick={() => changeMode("signup")}>New Student? Verify CU Email</Button>
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <h1 className="text-3xl font-bold">{mode === "update_password" ? "Set new password" : mode === "signin" ? "Welcome back" : mode === "reset" ? "Reset your password" : sent ? "Verify your CU email" : "Join the CU vibe"}</h1>
        {mode !== "update_password" && (
          <Input aria-label="CU email" type="email" autoComplete="email" placeholder="uid@cuchd.in" value={email} disabled={sent} onChange={e => setEmail(e.target.value)} required className="h-12 rounded-xl text-base" />
        )}
        {sent && <>
          <p className="text-sm text-muted-foreground">Click the link in your CU email or enter the 6-digit code if shown.</p>
          <InputOTP maxLength={6} value={code} onChange={setCode} aria-label="Verification code"><InputOTPGroup>{Array.from({ length: 6 }, (_, i) => <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />)}</InputOTPGroup></InputOTP>
        </>}
        {(mode === "signin" || mode === "signup" || mode === "update_password" || sent) && <Input aria-label={mode === "signin" ? "Password" : "New password"} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} placeholder={mode === "signin" ? "Password" : "Create password · at least 8 characters"} minLength={8} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} required className="h-12 rounded-xl text-base" />}
        <Button type="submit" variant="neon" size="xl" disabled={busy} className="w-full">{busy ? "Please wait…" : mode === "update_password" ? "Save new password" : mode === "signin" ? "Sign in" : !sent ? "Send verification code" : mode === "signup" ? "Verify & join" : "Reset password & sign in"}</Button>
        {mode === "signin" && <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => changeMode("reset")}>Forgot Password?</Button>}
        {sent && <Button type="button" variant="ghost" disabled={busy} onClick={async () => { setBusy(true); try { const ok = await sendCode(email.trim().toLowerCase()); if (ok) toast.success("New email sent"); } finally { setBusy(false); } }}>Resend email</Button>}
      </form>
    </main>
  );
}
