import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MessageCircle, Receipt, Smartphone } from "lucide-react";
import { BTN_PRIMARY, BTN_WHATSAPP, CARD, TEXT_MUTED, TEXT_PRIMARY, TEXT_SOFT } from "@/components/site/PageBlocks";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatKes, invoiceStatusMeta, mpesaRefSchema, outstandingBalanceKes, paidTotalKes, type ClientInvoice } from "@/lib/account";
import { BRAND, PHONE_DISPLAY, whatsappLink } from "@/lib/site-contact";

export function InvoicesPanel({ userId, invoices }: { userId: string; invoices: ClientInvoice[] }) {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [refInput, setRefInput] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const balanceDue = outstandingBalanceKes(invoices);
  const totalPaid = paidTotalKes(invoices);

  async function handleMpesaSubmit(event: FormEvent, invoiceId: string) {
    event.preventDefault();
    setError(null);
    setSavedMsg(null);
    const parsed = mpesaRefSchema.safeParse(refInput);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Enter a valid M-Pesa code");
    setBusyId(invoiceId);
    const { error: rpcError } = await supabase.rpc("submit_mpesa_reference", {
      p_invoice_id: invoiceId,
      p_reference: parsed.data,
    });
    setBusyId(null);
    if (rpcError) return setError(rpcError.message);
    setRefInput("");
    setActiveId(null);
    setSavedMsg(`M-Pesa reference ${parsed.data} submitted. We will confirm and mark your invoice paid shortly.`);
    await queryClient.invalidateQueries({ queryKey: ["client-portal-data", userId] });
  }

  return (
    <div className="space-y-5">
      <div className="min-w-0">
        <h2 className={`text-xl font-bold sm:text-2xl ${TEXT_PRIMARY}`}>Invoices &amp; Payments</h2>
        <p className={`text-sm ${TEXT_SOFT}`}>Review balances, receipts, and submit M-Pesa confirmation codes.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3!">
        <div className={`${CARD} p-4 sm:p-5`}>
          <p className={`text-xs font-semibold uppercase tracking-wider ${TEXT_MUTED}`}>Balance Due</p>
          <p className={`mt-2 text-2xl font-bold ${balanceDue > 0 ? TEXT_PRIMARY : "!text-emerald-700"}`}>{formatKes(balanceDue)}</p>
        </div>
        <div className={`${CARD} p-4 sm:p-5`}>
          <p className={`text-xs font-semibold uppercase tracking-wider ${TEXT_MUTED}`}>Total Paid</p>
          <p className="mt-2 text-2xl font-bold">{formatKes(totalPaid)}</p>
        </div>
        <div className={`${CARD} flex flex-col justify-between p-4 sm:p-5`}>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider !text-emerald-700">
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />M-Pesa Payments
          </div>
          <p className="mt-1.5 text-sm font-semibold">{PHONE_DISPLAY}</p>
          <p className={`text-xs ${TEXT_MUTED}`}>{BRAND} — send then enter code below</p>
        </div>
      </div>

      {savedMsg && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm !text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedMsg}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm !text-red-700">{error}</div>
      )}

      {invoices.length === 0 ? (
        <div className={`${CARD} p-8 text-center sm:p-10`}>
          <Receipt className={`mx-auto h-10 w-10 ${TEXT_MUTED}`} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold">No invoices yet</h3>
          <p className={`mx-auto mt-1 max-w-md text-sm ${TEXT_SOFT}`}>When Beta Corporation issues an invoice or receipt for your project, it will appear here automatically.</p>
          <a href={whatsappLink("Hello Beta Corporation, I'd like a copy of my invoice or payment details.")} target="_blank" rel="noopener noreferrer" className={`${BTN_WHATSAPP} mt-5 h-10 px-5`}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" />Ask about billing on WhatsApp
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {invoices.map(invoice => {
            const badge = invoiceStatusMeta(invoice.status);
            const unpaid = invoice.status === "pending" || invoice.status === "overdue";
            const editing = activeId === invoice.id;
            return (
              <article key={invoice.id} className={`${CARD} p-4 sm:p-5`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <span className={`text-xs font-semibold uppercase tracking-wider ${TEXT_MUTED}`}>{invoice.invoice_number}</span>
                    <h3 className="mt-0.5 truncate text-base font-semibold sm:text-lg">{invoice.title}</h3>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-bold sm:text-lg">{formatKes(invoice.amount_kes)}</p>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.tone}`}>{badge.label}</span>
                  </div>
                </div>

                {invoice.notes && <p className={`mt-2 text-sm ${TEXT_SOFT}`}>{invoice.notes}</p>}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className={TEXT_MUTED}>
                    {invoice.due_date ? `Due ${formatDate(invoice.due_date)}` : `Issued ${formatDate(invoice.created_at)}`}
                  </span>
                  {invoice.mpesa_reference && (
                    <span className="rounded-md bg-[hsl(var(--secondary))] px-2.5 py-1 font-mono text-xs font-semibold">
                      M-Pesa Ref: {invoice.mpesa_reference}
                    </span>
                  )}
                </div>

                {unpaid && (
                  <div className="mt-4 border-t border-[hsl(var(--border))] pt-3">
                    {editing ? (
                      <form onSubmit={e => handleMpesaSubmit(e, invoice.id)} className="flex flex-col gap-2 sm:flex-row">
                        <label htmlFor={`mpesa-${invoice.id}`} className="sr-only">M-Pesa transaction code</label>
                        <input
                          id={`mpesa-${invoice.id}`}
                          type="text"
                          value={refInput}
                          onChange={e => setRefInput(e.target.value)}
                          placeholder="Enter M-Pesa code e.g. TK48AB12CD"
                          className="h-10 flex-1 rounded-md border border-[hsl(var(--border))] !bg-[hsl(var(--background))] !px-3 text-sm uppercase !text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))]"
                        />
                        <div className="flex gap-2">
                          <button type="submit" disabled={busyId === invoice.id} className={`${BTN_PRIMARY} h-10 flex-1 px-4 sm:flex-none disabled:opacity-60`}>
                            {busyId === invoice.id ? "Saving..." : "Submit Code"}
                          </button>
                          <button type="button" onClick={() => { setActiveId(null); setError(null); }} className="h-10 rounded-md border border-[hsl(var(--border))] px-3 text-sm font-medium">
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => { setActiveId(invoice.id); setRefInput(invoice.mpesa_reference ?? ""); setError(null); }}
                          className={`text-sm font-semibold hover:underline ${TEXT_PRIMARY}`}
                        >
                          {invoice.mpesa_reference ? "Update M-Pesa code" : "I paid via M-Pesa — submit code"}
                        </button>
                        <a href={whatsappLink(`Hello Beta Corporation, regarding invoice ${invoice.invoice_number} (${formatKes(invoice.amount_kes)}).`)} target="_blank" rel="noopener noreferrer" className={`text-xs font-medium hover:underline ${TEXT_MUTED}`}>
                          Need a receipt? Chat on WhatsApp
                        </a>
                      </div>
                    )}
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