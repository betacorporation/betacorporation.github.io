import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, KeyRound } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, CONTAINER, IMPORTED_DOCUMENT, SitePage, TEXT_PRIMARY, TEXT_SOFT, pageHead } from "@/components/site/PageBlocks";
import { supabase } from "@/integrations/supabase/client";
import { newPasswordSchema } from "@/lib/account";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Reset Password | Beta Corporation", "Set a new password for your Beta Corporation client account."),
  staticData: { sitemap: false, importedDocument: IMPORTED_DOCUMENT },
  component: ResetPasswordPage,
});

const FIELD =
  "mt-1.5 block h-11 w-full rounded-md border border-[hsl(var(--border))] !bg-[hsl(var(--background))] !px-3.5 text-sm !text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/0.2)]";

function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;
    if (hash.includes("type=recovery") || search.includes("type=recovery") || search.includes("code=")) {
      setReady(true);
    }
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (data.user) setReady(true);
      setChecked(true);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = newPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check your new password");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (updateError) return setError(updateError.message);
    setDone(true);
  }

  return (
    <SitePage>
      <section className="py-12 md:py-20">
        <div className={`${CONTAINER} max-w-md`}>
          <div className={`${CARD} p-6 sm:p-8`}>
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--primary)/0.1)] ${TEXT_PRIMARY}`}>
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className={`mt-4 text-2xl font-bold ${TEXT_PRIMARY}`}>Set a New Password</h1>

            {done ? (
              <div className="mt-4 space-y-5">
                <div role="status" className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 text-sm !text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Your password has been updated. You can now open your Client Account.</span>
                </div>
                <a href="/account" className={`${BTN_PRIMARY} w-full`}>Open Client Account</a>
              </div>
            ) : !ready && checked ? (
              <div className="mt-4 space-y-4">
                <p className={`text-sm leading-relaxed ${TEXT_SOFT}`}>
                  This password reset link is missing or has expired. Request a fresh reset link from the Client Account page.
                </p>
                <a href="/account" className={`${BTN_OUTLINE} w-full`}>Back to Client Account</a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
                <p className={`text-sm ${TEXT_SOFT}`}>Choose a new password of at least 8 characters.</p>
                {error && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm !text-red-700">{error}</div>}
                <div>
                  <label htmlFor="reset-pw" className="text-sm font-medium">New password *</label>
                  <input id="reset-pw" type="password" autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" className={FIELD} />
                </div>
                <div>
                  <label htmlFor="reset-confirm" className="text-sm font-medium">Confirm new password *</label>
                  <input id="reset-confirm" type="password" autoComplete="new-password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={FIELD} />
                </div>
                <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full disabled:opacity-60`}>
                  {busy ? "Updating..." : "Update Password"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </SitePage>
  );
}