import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { CheckCircle2, FileText, LifeBuoy, MailCheck, Receipt, ShieldCheck } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, TEXT_MUTED, TEXT_PRIMARY, TEXT_SOFT } from "@/components/site/PageBlocks";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { resetEmailSchema, signInSchema, signUpSchema } from "@/lib/account";
import { AUTH_QUERY_KEY } from "@/lib/use-auth-session";

type AuthMode = "signin" | "signup" | "forgot";

const INPUT =
  "mt-1.5 block h-11 w-full rounded-md border border-[hsl(var(--border))] !bg-[hsl(var(--background))] !px-3.5 text-sm !text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/0.2)]";

function GoogleLogo() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function AccountAuthCard() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  async function handleOAuth(provider: "google" | "lovable") {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/account`,
      });
      if (result.error) {
        setError(result.error.message || "Could not complete sign-in. Try email and password instead.");
      } else if (!result.redirected) {
        await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      }
    } catch {
      setError("Social sign-in is unavailable on this host. Use email and password below.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "forgot") {
      const parsed = resetEmailSchema.safeParse({ email });
      if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Enter a valid email");
      setBusy(true);
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (resetError) return setError(resetError.message);
      setNotice("Password reset link sent. Check your inbox and spam folder.");
      return;
    }

    if (mode === "signin") {
      const parsed = signInSchema.safeParse({ email, password });
      if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check your login details");
      setBusy(true);
      const { error: signInError } = await supabase.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (signInError) return setError(signInError.message);
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      return;
    }

    const parsed = signUpSchema.safeParse({ fullName, companyName, phone, email, password });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the form fields");
    setBusy(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: {
          full_name: parsed.data.fullName,
          company_name: parsed.data.companyName,
          phone: parsed.data.phone,
        },
      },
    });
    setBusy(false);
    if (signUpError) return setError(signUpError.message);
    if (data.session) {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    } else {
      setNotice("Account created! Check your email and click the confirmation link to sign in.");
    }
  }

  return (
    <section className="py-10 md:py-16">
      <div className="container mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 px-4 lg:grid-cols-[minmax(0,1fr)_440px]! lg:gap-12">
        <div className="order-2 lg:order-1!">
          <span className={`inline-block rounded-full bg-[hsl(var(--primary)/0.1)] px-3 py-1 text-xs font-semibold uppercase tracking-wider ${TEXT_PRIMARY}`}>
            Client Portal
          </span>
          <h1 className={`mt-4 text-3xl font-bold leading-tight sm:text-4xl ${TEXT_PRIMARY}`}>
            Your Beta Corporation Client Account
          </h1>
          <p className={`mt-3 max-w-xl text-base leading-relaxed sm:text-lg ${TEXT_SOFT}`}>
            Track your websites and apps, view invoices with M-Pesa payment details, and message our team from your phone, tablet, or desktop.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3! lg:grid-cols-1!">
            {[
              { icon: FileText, title: "Live project progress", text: "See milestones, preview links, and request new projects in one place." },
              { icon: Receipt, title: "Invoices & M-Pesa", text: "Check balances in KES and submit M-Pesa transaction codes for fast confirmation." },
              { icon: LifeBuoy, title: "Direct support tracking", text: "Log site updates or technical issues and follow every reply." },
            ].map(item => (
              <div key={item.title} className={`${CARD} flex items-start gap-4 p-4 sm:p-5`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--primary)/0.1)] ${TEXT_PRIMARY}`}>
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold">{item.title}</h2>
                  <p className={`mt-1 text-sm leading-relaxed ${TEXT_SOFT}`}>{item.text}</p>
                </div>
              </div>
            ))}
          </div>
          <p className={`mt-5 flex items-center gap-2 text-xs ${TEXT_MUTED}`}>
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            Your account is private — only you and the Beta Corporation team can view your records.
          </p>
        </div>

        <div className={`${CARD} order-1 p-6 sm:p-8 lg:order-2!`}>
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 rounded-lg bg-[hsl(var(--secondary))] p-1" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => switchMode("signin")}
                className={`h-9 rounded-md text-sm font-semibold transition-colors ${mode === "signin" ? "!bg-[hsl(var(--background))] shadow-sm !text-[hsl(var(--primary))]" : TEXT_SOFT}`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => switchMode("signup")}
                className={`h-9 rounded-md text-sm font-semibold transition-colors ${mode === "signup" ? "!bg-[hsl(var(--background))] shadow-sm !text-[hsl(var(--primary))]" : TEXT_SOFT}`}
              >
                Create Account
              </button>
            </div>
          )}

          <h2 className="mt-5 text-xl font-bold">
            {mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your client account" : "Reset your password"}
          </h2>
          <p className={`mt-1 text-sm ${TEXT_SOFT}`}>
            {mode === "signin"
              ? "Sign in to view your projects, invoices and support tickets."
              : mode === "signup"
                ? "Set up your account in under a minute."
                : "Enter your email and we will send you a password reset link."}
          </p>

          {mode !== "forgot" && (
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleOAuth("google")}
                style={{ backgroundColor: "#FFFFFF", border: "1px solid #747775", color: "#1F1F1F" }}
                className="inline-flex h-11 w-full items-center justify-center gap-[10px] rounded-md px-3 text-[14px] leading-[20px] font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <GoogleLogo />
                Continue with Google
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleOAuth("lovable")}
                className={`${BTN_OUTLINE} w-full px-3 gap-[10px] text-[14px] leading-[20px] font-medium disabled:opacity-60`}
              >
                <LovableMark className="h-[18px] w-[18px] shrink-0" />
                Continue with Lovable
              </button>
              <div className="relative py-2 text-center">
                <span className={`relative z-10 bg-[hsl(var(--card))] px-3 text-xs uppercase tracking-wider ${TEXT_MUTED}`}>or with email</span>
                <div className="absolute inset-x-0 top-1/2 h-px bg-[hsl(var(--border))]" aria-hidden="true" />
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm !text-red-700">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-sm !text-emerald-800">
              {mode === "signup" ? <MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            {mode === "signup" && (
              <>
                <div>
                  <label htmlFor="auth-name" className="text-sm font-medium">Full name *</label>
                  <input id="auth-name" type="text" autoComplete="name" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="e.g. Amina Wanjiku" className={INPUT} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-company" className="text-sm font-medium">Business name</label>
                    <input id="auth-company" type="text" autoComplete="organization" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Optional" className={INPUT} />
                  </div>
                  <div>
                    <label htmlFor="auth-phone" className="text-sm font-medium">Phone / WhatsApp</label>
                    <input id="auth-phone" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+254 7..." className={INPUT} />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="text-sm font-medium">Email address *</label>
              <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.co.ke" className={INPUT} />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="text-sm font-medium">Password *</label>
                  {mode === "signin" && (
                    <button type="button" onClick={() => switchMode("forgot")} className={`text-xs font-medium hover:underline ${TEXT_PRIMARY}`}>
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
                  className={INPUT}
                />
              </div>
            )}

            <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full disabled:opacity-60`}>
              {busy ? "Please wait..." : mode === "signin" ? "Sign In" : mode === "signup" ? "Create Account" : "Send Reset Link"}
            </button>

            {mode === "forgot" && (
              <button type="button" onClick={() => switchMode("signin")} className={`${BTN_OUTLINE} w-full`}>
                Back to Sign In
              </button>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}