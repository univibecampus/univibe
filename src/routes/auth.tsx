import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

type AuthMode = "signin" | "signup" | "reset";

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [step, setStep] = useState<"credentials" | "otp">("credentials");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const normalizeEmail = (val: string) => val.trim().toLowerCase();

  const isValidCuEmail = (val: string) => {
    const clean = normalizeEmail(val);
    return clean.endsWith("@cuchd.in") || clean.endsWith("@cumail.in");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = normalizeEmail(email);

    if (!isValidCuEmail(cleanEmail)) {
      toast.error("Please use your official @cuchd.in or @cumail.in email.");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        toast.error(error.message || "Invalid email or password.");
        return;
      }

      toast.success("Welcome back to UniVibe!");
      navigate({ to: "/feed" });
    } catch (err: any) {
      toast.error(err?.message || "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = normalizeEmail(email);

    if (!isValidCuEmail(cleanEmail)) {
      toast.error("Only @cuchd.in or @cumail.in student emails are allowed.");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      toast.error("Use a strong password (min 8 chars with letters & numbers).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json();
      if (!res.ok || data?.error) {
        toast.error(data?.error || "Could not send verification code.");
        return;
      }

      setOtpToken(data.token);
      setOtp("");
      setStep("otp");
      toast.success(`6-digit code sent to ${cleanEmail}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to send verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = normalizeEmail(email);
    const cleanOtp = otp.trim();

    if (cleanOtp.length !== 6) {
      toast.error("Enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const verifyRes = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          otp: cleanOtp,
          token: otpToken,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData?.verified) {
        toast.error(verifyData?.error || "Invalid verification code.");
        return;
      }

      if (mode === "signup") {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (signUpError) {
          if (signUpError.message?.toLowerCase().includes("already registered")) {
            const { error: signInErr } = await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password,
            });
            if (signInErr) {
              toast.error("Account already exists. Use Sign In.");
              setMode("signin");
              setStep("credentials");
              return;
            }
          } else {
            toast.error(signUpError.message || "Could not create account.");
            return;
          }
        } else if (!signUpData.session) {
          const { error: loginErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (loginErr) {
            toast.success("Account created! Please sign in now.");
            setMode("signin");
            setStep("credentials");
            return;
          }
        }

        toast.success("CU email verified! Welcome to UniVibe.");
        navigate({ to: "/feed" });
      } else {
        const { error: resetSignInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (!resetSignInErr) {
          toast.success("Signed in to UniVibe!");
          navigate({ to: "/feed" });
          return;
        }

        const { error: upErr } = await supabase.auth.updateUser({ password });
        if (upErr) {
          toast.error("Verified! Please sign in with your existing password.");
          setMode("signin");
          setStep("credentials");
          return;
        }

        toast.success("Password updated! Welcome back.");
        navigate({ to: "/feed" });
      }
    } catch (err: any) {
      toast.error(err?.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setStep("credentials");
    setOtp("");
    setOtpToken("");
  };

  return (
    <div className="min-h-screen bg-[#07060d] text-white flex flex-col justify-between px-5 py-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[380px] h-[260px] rounded-full bg-purple-600/25 blur-[110px]" />

      <div>
        <button
          type="button"
          onClick={() => {
            if (step === "otp") {
              setStep("credentials");
            } else {
              navigate({ to: "/" });
            }
          }}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="mt-6 flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/30 to-cyan-500/20 border border-purple-500/40 flex items-center justify-center shadow-[0_0_25px_rgba(168,85,247,0.35)]">
            <ShieldCheck className="w-6 h-6 text-purple-400" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 p-1 rounded-full bg-white/[0.05] border border-white/10">
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className={`py-2.5 text-xs font-medium rounded-full transition ${
              mode === "signin"
                ? "bg-gradient-to-r from-purple-600/60 to-fuchsia-600/60 text-white border border-purple-400/40"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("signup")}
            className={`py-2.5 text-xs font-medium rounded-full transition ${
              mode !== "signin"
                ? "bg-gradient-to-r from-purple-600/60 to-fuchsia-600/60 text-white border border-purple-400/40"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            New Student? Verify CU Email
          </button>
        </div>

        <div className="mt-7">
          {mode === "signin" && (
            <>
              <h1 className="text-3xl font-bold tracking-tight">
                Welcome back, <span className="text-purple-400">CUian</span>
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Sign in instantly with your CU email and password.
              </p>
            </>
          )}

          {mode === "signup" && (
            <>
              <h1 className="text-3xl font-bold tracking-tight">
                Verify you&apos;re a <span className="text-purple-400">CUian</span>
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Verify your CU email once &amp; create a password for instant future logins.
              </p>
            </>
          )}

          {mode === "reset" && (
            <>
              <h1 className="text-3xl font-bold tracking-tight">
                Reset your <span className="text-purple-400">password</span>
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Enter your CU email and a new password — we&apos;ll send a one-time code to confirm.
              </p>
            </>
          )}
        </div>

        {step === "credentials" ? (
          <form
            onSubmit={mode === "signin" ? handleSignIn : handleSendOtp}
            className="mt-6 space-y-4"
          >
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="uid@cuchd.in"
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500/70"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signin" ? "Password" : "Create strong password (e.g. Univibe@26)"}
                className="w-full pl-11 pr-11 py-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500/70"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {mode === "signin" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode("reset")}
                  className="text-xs text-zinc-400 hover:text-purple-400 transition"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full font-semibold text-sm text-white bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-500 shadow-[0_0_30px_rgba(192,38,211,0.45)] hover:opacity-95 disabled:opacity-50 transition"
            >
              {loading
                ? "Please wait..."
                : mode === "signin"
                ? "Sign In"
                : "Send 6-digit code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndComplete} className="mt-6 space-y-4">
            <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-xs text-purple-200">
              Code sent to <span className="font-semibold">{normalizeEmail(email)}</span>. Check Inbox or Spam/Junk folder.
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 6-digit code"
              className="w-full py-3.5 px-4 rounded-2xl bg-white/[0.04] border border-white/10 text-center text-lg font-bold tracking-[0.5em] text-cyan-300 placeholder:text-zinc-500 placeholder:tracking-normal placeholder:text-sm focus:outline-none focus:border-cyan-400"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full font-semibold text-sm text-white bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-500 shadow-[0_0_30px_rgba(192,38,211,0.45)] hover:opacity-95 disabled:opacity-50 transition"
            >
              {loading ? "Verifying..." : "Verify & Enter UniVibe"}
            </button>

            <button
              type="button"
              onClick={handleSendOtp}
              disabled={loading}
              className="w-full text-xs text-zinc-400 hover:text-purple-400 transition"
            >
              Didn&apos;t get the code? Resend
            </button>
          </form>
        )}
      </div>

      <p className="mt-8 text-center text-[11px] leading-relaxed text-zinc-500">
        UniVibe is an independent student-run community and is not officially affiliated with Chandigarh University.
      </p>
    </div>
  );
}
