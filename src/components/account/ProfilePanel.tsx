import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, KeyRound, LogOut, UserRound } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, TEXT_MUTED, TEXT_PRIMARY, TEXT_SOFT } from "@/components/site/PageBlocks";
import { supabase } from "@/integrations/supabase/client";
import { changePasswordSchema, profileSchema, type ClientProfile } from "@/lib/account";
import { AUTH_QUERY_KEY } from "@/lib/use-auth-session";

const FIELD =
  "mt-1.5 block h-11 w-full rounded-md border border-[hsl(var(--border))] !bg-[hsl(var(--background))] !px-3.5 text-sm !text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/0.2)]";

export function ProfilePanel({
  userId,
  email,
  profile,
  onSignOut,
}: {
  userId: string;
  email: string;
  profile: ClientProfile | null;
  onSignOut: () => void;
}) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [companyName, setCompanyName] = useState(profile?.company_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [profileOk, setProfileOk] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwOk, setPwOk] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setCompanyName(profile.company_name);
    setPhone(profile.phone);
  }, [profile]);

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    setProfileErr(null);
    setProfileOk(null);
    const parsed = profileSchema.safeParse({ full_name: fullName, company_name: companyName, phone });
    if (!parsed.success) return setProfileErr(parsed.error.issues[0]?.message ?? "Check your profile details");
    setProfileBusy(true);
    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      email,
      full_name: parsed.data.full_name,
      company_name: parsed.data.company_name,
      phone: parsed.data.phone,
    });
    setProfileBusy(false);
    if (error) return setProfileErr(error.message);
    setProfileOk("Profile updated.");
    await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
  }

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setPwErr(null);
    setPwOk(null);
    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) return setPwErr(parsed.error.issues[0]?.message ?? "Check your password fields");
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
      current_password: parsed.data.currentPassword,
    } as { password: string; current_password: string });
    setPwBusy(false);
    if (error) return setPwErr(error.message);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwOk("Password changed successfully.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-xl font-bold sm:text-2xl ${TEXT_PRIMARY}`}>Profile &amp; Security</h2>
        <p className={`text-sm ${TEXT_SOFT}`}>Keep your contact details and password up to date.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2!">
        <form onSubmit={handleSaveProfile} className={`${CARD} space-y-4 p-5 sm:p-6`} noValidate>
          <div className="flex items-center gap-2.5">
            <UserRound className={`h-5 w-5 ${TEXT_PRIMARY}`} aria-hidden="true" />
            <h3 className="text-base font-semibold">Client Details</h3>
          </div>
          {profileErr && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm !text-red-700">{profileErr}</div>}
          {profileOk && (
            <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm !text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />{profileOk}
            </div>
          )}
          <div>
            <label htmlFor="prof-email" className="text-sm font-medium">Account email</label>
            <input id="prof-email" type="email" value={email} disabled className={`${FIELD} opacity-70`} />
          </div>
          <div>
            <label htmlFor="prof-name" className="text-sm font-medium">Full name *</label>
            <input id="prof-name" type="text" required value={fullName} onChange={e => setFullName(e.target.value)} className={FIELD} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-company" className="text-sm font-medium">Business / company</label>
              <input id="prof-company" type="text" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Optional" className={FIELD} />
            </div>
            <div>
              <label htmlFor="prof-phone" className="text-sm font-medium">Phone / WhatsApp</label>
              <input id="prof-phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+254 7..." className={FIELD} />
            </div>
          </div>
          <button type="submit" disabled={profileBusy} className={`${BTN_PRIMARY} h-10 px-5 disabled:opacity-60`}>
            {profileBusy ? "Saving..." : "Save Profile"}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className={`${CARD} space-y-4 p-5 sm:p-6`} noValidate>
          <div className="flex items-center gap-2.5">
            <KeyRound className={`h-5 w-5 ${TEXT_PRIMARY}`} aria-hidden="true" />
            <h3 className="text-base font-semibold">Change Password</h3>
          </div>
          <p className={`text-xs ${TEXT_MUTED}`}>For email/password accounts. If you signed in with Google or Lovable, manage your password there.</p>
          {pwErr && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm !text-red-700">{pwErr}</div>}
          {pwOk && (
            <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm !text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />{pwOk}
            </div>
          )}
          <div>
            <label htmlFor="pw-current" className="text-sm font-medium">Current password</label>
            <input id="pw-current" type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className={FIELD} />
          </div>
          <div>
            <label htmlFor="pw-new" className="text-sm font-medium">New password</label>
            <input id="pw-new" type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 8 characters" className={FIELD} />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="text-sm font-medium">Confirm new password</label>
            <input id="pw-confirm" type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={FIELD} />
          </div>
          <button type="submit" disabled={pwBusy} className={`${BTN_OUTLINE} h-10 px-5 disabled:opacity-60`}>
            {pwBusy ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      <div className={`${CARD} flex flex-wrap items-center justify-between gap-4 p-5`}>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">Sign out on this device</h3>
          <p className={`text-xs ${TEXT_MUTED}`}>Clears your active session on this browser.</p>
        </div>
        <button type="button" onClick={onSignOut} className={`${BTN_OUTLINE} h-10 shrink-0 px-4`}>
          <LogOut className="h-4 w-4" aria-hidden="true" />Sign Out
        </button>
      </div>
    </div>
  );
}