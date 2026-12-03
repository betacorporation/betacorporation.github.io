import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, ExternalLink, FolderKanban, Plus, X } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, TEXT_MUTED, TEXT_PRIMARY, TEXT_SOFT } from "@/components/site/PageBlocks";
import { supabase } from "@/integrations/supabase/client";
import { PROJECT_SERVICES, formatDate, projectRequestSchema, projectStatusMeta, type ClientProject } from "@/lib/account";

const FIELD =
  "mt-1.5 block w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3.5 py-2.5 text-sm !text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/0.2)]";

export function ProjectsPanel({ userId, projects }: { userId: string; projects: ClientProject[] }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [serviceType, setServiceType] = useState<string>(PROJECT_SERVICES[0]);
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSavedMsg(null);
    const parsed = projectRequestSchema.safeParse({ title, service_type: serviceType, summary });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check your project details");
    setBusy(true);
    const { error: insertError } = await supabase.from("client_projects").insert({
      user_id: userId,
      title: parsed.data.title,
      service_type: parsed.data.service_type,
      summary: parsed.data.summary,
      status: "requested",
      progress: 0,
    });
    setBusy(false);
    if (insertError) return setError(insertError.message);
    setTitle("");
    setSummary("");
    setOpen(false);
    setSavedMsg("Project request submitted. Our team will update its progress here.");
    await queryClient.invalidateQueries({ queryKey: ["client-portal-data", userId] });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h2 className={`truncate text-xl font-bold sm:text-2xl ${TEXT_PRIMARY}`}>Projects</h2>
          <p className={`text-sm ${TEXT_SOFT}`}>Follow milestones, preview links, or start a new brief.</p>
        </div>
        <button type="button" onClick={() => { setOpen(v => !v); setError(null); }} className={`${open ? BTN_OUTLINE : BTN_PRIMARY} h-10 shrink-0 px-4`}>
          {open ? <><X className="h-4 w-4" aria-hidden="true" />Cancel</> : <><Plus className="h-4 w-4" aria-hidden="true" />New Project</>}
        </button>
      </div>

      {savedMsg && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm !text-emerald-800">{savedMsg}</div>
      )}

      {open && (
        <form onSubmit={handleCreate} className={`${CARD} space-y-4 p-5 sm:p-6`} noValidate>
          <h3 className="text-base font-semibold">Request a New Project</h3>
          {error && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm !text-red-700">{error}</div>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-title" className="text-sm font-medium">Project title *</label>
              <input id="proj-title" type="text" required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Company Website Redesign" className={FIELD} />
            </div>
            <div>
              <label htmlFor="proj-service" className="text-sm font-medium">Service type *</label>
              <select id="proj-service" value={serviceType} onChange={e => setServiceType(e.target.value)} className={FIELD}>
                {PROJECT_SERVICES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="proj-summary" className="text-sm font-medium">Project goals & details *</label>
            <textarea id="proj-summary" rows={3} required value={summary} onChange={e => setSummary(e.target.value)} placeholder="Tell us what you want built, key pages or features, and your ideal timeline." className={FIELD} />
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className={`${BTN_OUTLINE} h-10 px-4`}>Cancel</button>
            <button type="submit" disabled={busy} className={`${BTN_PRIMARY} h-10 px-5 disabled:opacity-60`}>{busy ? "Submitting..." : "Submit Request"}</button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className={`${CARD} p-8 text-center sm:p-10`}>
          <FolderKanban className={`mx-auto h-10 w-10 ${TEXT_MUTED}`} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold">No projects yet</h3>
          <p className={`mx-auto mt-1 max-w-md text-sm ${TEXT_SOFT}`}>Start a new project request above and Beta Corporation will track every milestone right here.</p>
          {!open && (
            <button type="button" onClick={() => setOpen(true)} className={`${BTN_PRIMARY} mt-5 h-10 px-5`}>
              <Plus className="h-4 w-4" aria-hidden="true" />Request Your First Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2!">
          {projects.map(project => {
            const badge = projectStatusMeta(project.status);
            const pct = Math.min(100, Math.max(0, project.progress));
            return (
              <article key={project.id} className={`${CARD} flex flex-col p-5`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <span className={`text-xs font-medium ${TEXT_MUTED}`}>{project.service_type}</span>
                    <h3 className="mt-0.5 truncate text-lg font-semibold">{project.title}</h3>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badge.tone}`}>{badge.label}</span>
                </div>
                {project.summary && <p className={`mt-2.5 text-sm leading-relaxed ${TEXT_SOFT}`}>{project.summary}</p>}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className={TEXT_MUTED}>Progress</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--secondary))]">
                    <div className="h-full rounded-full bg-[hsl(var(--primary))] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                {project.latest_update && (
                  <div className="mt-4 rounded-lg bg-[hsl(var(--secondary)/0.7)] px-3.5 py-2.5 text-xs leading-relaxed">
                    <span className="font-semibold">Latest update: </span>
                    <span className={TEXT_SOFT}>{project.latest_update}</span>
                  </div>
                )}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs">
                  <span className={`inline-flex items-center gap-1.5 ${TEXT_MUTED}`}>
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {project.due_date ? `Target: ${formatDate(project.due_date)}` : `Requested ${formatDate(project.created_at)}`}
                  </span>
                  {project.preview_url && /^https?:\/\//i.test(project.preview_url) && (
                    <a href={project.preview_url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 font-semibold hover:underline ${TEXT_PRIMARY}`}>
                      Open preview <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}