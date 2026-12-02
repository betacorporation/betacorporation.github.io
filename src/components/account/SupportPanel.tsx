import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LifeBuoy, MessageCircle, Plus, X } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY, BTN_WHATSAPP, CARD, TEXT_MUTED, TEXT_PRIMARY, TEXT_SOFT } from "@/components/site/PageBlocks";
import { supabase } from "@/integrations/supabase/client";
import { SUPPORT_CATEGORIES, formatDate, supportRequestSchema, supportStatusMeta, type SupportRequest } from "@/lib/account";
import { whatsappLink } from "@/lib/site-contact";

const FIELD =
  "mt-1.5 block w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3.5 py-2.5 text-sm !text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/0.2)]";

export function SupportPanel({ userId, tickets }: { userId: string; tickets: SupportRequest[] }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>(SUPPORT_CATEGORIES[0]);
  const [priority, setPriority] = useState<"low" | "normal" | "urgent">("normal");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSavedMsg(null);
    const parsed = supportRequestSchema.safeParse({ subject, category, priority, message });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check your support request");
    setBusy(true);
    const { error: insertError } = await supabase.from("support_requests").insert({
      user_id: userId,
      subject: parsed.data.subject,
      category: parsed.data.category,
      priority: parsed.data.priority,
      message: parsed.data.message,
      status: "open",
    });
    setBusy(false);
    if (insertError) return setError(insertError.message);
    setSubject("");
    setMessage("");
    setPriority("normal");
    setOpen(false);
    setSavedMsg("Support request sent. Our team will respond here during Mon–Sat hours.");
    await queryClient.invalidateQueries({ queryKey: ["client-portal-data", userId] });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h2 className={`truncate text-xl font-bold sm:text-2xl ${TEXT_PRIMARY}`}>Support Requests</h2>
          <p className={`text-sm ${TEXT_SOFT}`}>Report an issue, request a site change, or track our replies.</p>
        </div>
        <button type="button" onClick={() => { setOpen(v => !v); setError(null); }} className={`${open ? BTN_OUTLINE : BTN_PRIMARY} h-10 shrink-0 px-4`}>
          {open ? <><X className="h-4 w-4" aria-hidden="true" />Cancel</> : <><Plus className="h-4 w-4" aria-hidden="true" />New Request</>}
        </button>
      </div>

      {savedMsg && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm !text-emerald-800">{savedMsg}</div>
      )}

      {open && (
        <form onSubmit={handleSubmit} className={`${CARD} space-y-4 p-5 sm:p-6`} noValidate>
          <h3 className="text-base font-semibold">Open a Support Request</h3>
          {error && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm !text-red-700">{error}</div>}
          <div>
            <label htmlFor="sup-subject" className="text-sm font-medium">Subject *</label>
            <input id="sup-subject" type="text" required value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Update pricing page phone number" className={FIELD} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sup-category" className="text-sm font-medium">Category</label>
              <select id="sup-category" value={category} onChange={e => setCategory(e.target.value)} className={FIELD}>
                {SUPPORT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sup-priority" className="text-sm font-medium">Priority</label>
              <select id="sup-priority" value={priority} onChange={e => setPriority(e.target.value as "low" | "normal" | "urgent")} className={FIELD}>
                <option value="low">Low — whenever ready</option>
                <option value="normal">Normal — standard turnaround</option>
                <option value="urgent">Urgent — site or email is down</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="sup-message" className="text-sm font-medium">Details *</label>
            <textarea id="sup-message" rows={4} required value={message} onChange={e => setMessage(e.target.value)} placeholder="Share the page link and what needs fixing or changing." className={FIELD} />
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className={`${BTN_OUTLINE} h-10 px-4`}>Cancel</button>
            <button type="submit" disabled={busy} className={`${BTN_PRIMARY} h-10 px-5 disabled:opacity-60`}>{busy ? "Sending..." : "Send Request"}</button>
          </div>
        </form>
      )}

      {tickets.length === 0 ? (
        <div className={`${CARD} p-8 text-center sm:p-10`}>
          <LifeBuoy className={`mx-auto h-10 w-10 ${TEXT_MUTED}`} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold">No support requests</h3>
          <p className={`mx-auto mt-1 max-w-md text-sm ${TEXT_SOFT}`}>Need a quick website edit, email setup, or technical help? Open a ticket or message us on WhatsApp.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {!open && (
              <button type="button" onClick={() => setOpen(true)} className={`${BTN_PRIMARY} h-10 px-5`}>
                <Plus className="h-4 w-4" aria-hidden="true" />Open a Request
              </button>
            )}
            <a href={whatsappLink("Hello Beta Corporation, I need support with my website.")} target="_blank" rel="noopener noreferrer" className={`${BTN_WHATSAPP} h-10 px-5`}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" />WhatsApp Support
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map(ticket => {
            const badge = supportStatusMeta(ticket.status);
            return (
              <article key={ticket.id} className={`${CARD} p-4 sm:p-5`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${TEXT_MUTED}`}>
                      <span>{ticket.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={ticket.priority === "urgent" ? "font-semibold !text-red-700" : ""}>{ticket.priority.toUpperCase()}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(ticket.created_at)}</span>
                    </div>
                    <h3 className="mt-1 truncate text-base font-semibold">{ticket.subject}</h3>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badge.tone}`}>{badge.label}</span>
                </div>
                <p className={`mt-2.5 whitespace-pre-line text-sm leading-relaxed ${TEXT_SOFT}`}>{ticket.message}</p>
                {ticket.admin_reply && (
                  <div className="mt-3 rounded-lg border border-[hsl(var(--primary)/0.2)] bg-[hsl(var(--primary)/0.05)] p-3.5 text-sm">
                    <p className={`text-xs font-semibold uppercase tracking-wider ${TEXT_PRIMARY}`}>Beta Corporation Reply</p>
                    <p className="mt-1 whitespace-pre-line leading-relaxed">{ticket.admin_reply}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}