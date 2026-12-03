import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { ArrowRight, FolderKanban, LayoutDashboard, LifeBuoy, LogOut, MessageCircle, Receipt, UserRound } from "lucide-react";
import { InvoicesPanel } from "@/components/account/InvoicesPanel";
import { ProfilePanel } from "@/components/account/ProfilePanel";
import { ProjectsPanel } from "@/components/account/ProjectsPanel";
import { SupportPanel } from "@/components/account/SupportPanel";
import { BTN_OUTLINE, BTN_PRIMARY, BTN_WHATSAPP, CARD, CONTAINER, TEXT_MUTED, TEXT_PRIMARY, TEXT_SOFT } from "@/components/site/PageBlocks";
import { supabase } from "@/integrations/supabase/client";
import { clientInitials, formatKes, outstandingBalanceKes, projectStatusMeta, type ClientInvoice, type ClientProfile, type ClientProject, type SupportRequest } from "@/lib/account";
import { whatsappLink } from "@/lib/site-contact";
import { signOutAccount } from "@/lib/use-auth-session";

type TabId = "overview" | "projects" | "invoices" | "support" | "profile";

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", shortLabel: "Home", icon: LayoutDashboard },
  { id: "projects", label: "Projects", shortLabel: "Projects", icon: FolderKanban },
  { id: "invoices", label: "Invoices", shortLabel: "Invoices", icon: Receipt },
  { id: "support", label: "Support", shortLabel: "Support", icon: LifeBuoy },
  { id: "profile", label: "Profile", shortLabel: "Profile", icon: UserRound },
];

async function fetchPortalData(userId: string) {
  const [projectsRes, invoicesRes, ticketsRes] = await Promise.all([
    supabase.from("client_projects").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("client_invoices").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("support_requests").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);
  return {
    projects: (projectsRes.data ?? []) as ClientProject[],
    invoices: (invoicesRes.data ?? []) as ClientInvoice[],
    tickets: (ticketsRes.data ?? []) as SupportRequest[],
  };
}

export function AccountPortal({ user, profile, isAdmin }: { user: User; profile: ClientProfile | null; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>("overview");

  const portalQuery = useQuery({
    queryKey: ["client-portal-data", user.id],
    queryFn: () => fetchPortalData(user.id),
    staleTime: 20_000,
  });

  const projects = portalQuery.data?.projects ?? [];
  const invoices = portalQuery.data?.invoices ?? [];
  const tickets = portalQuery.data?.tickets ?? [];

  const activeProjects = projects.filter(p => p.status !== "completed").length;
  const openTickets = tickets.filter(t => t.status !== "resolved").length;
  const balanceDue = outstandingBalanceKes(invoices);

  const displayName = profile?.full_name?.trim() || user.email?.split("@")[0] || "Client";
  const company = profile?.company_name?.trim();
  const initials = clientInitials(profile?.full_name, user.email);

  const handleSignOut = () => {
    void signOutAccount(queryClient, () => {
      void navigate({ to: "/account", replace: true });
    });
  };

  const badgeFor = (id: TabId) => {
    if (id === "projects" && projects.length > 0) return projects.length;
    if (id === "invoices" && invoices.length > 0) return invoices.length;
    if (id === "support" && openTickets > 0) return openTickets;
    return null;
  };

  return (
    <section className="py-6 pb-24 md:py-10 md:pb-16">
      <div className={CONTAINER}>
        <div className={`${CARD} mb-6 p-4 sm:p-6`}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[hsl(var(--primary))] text-base font-bold !text-[hsl(var(--primary-foreground))]" aria-hidden="true">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-lg font-bold sm:text-2xl">{displayName}</h1>
                  {isAdmin && (
                    <span className="shrink-0 rounded-full bg-[hsl(var(--primary)/0.12)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider !text-[hsl(var(--primary))]">Team Admin</span>
                  )}
                </div>
                <p className={`truncate text-xs sm:text-sm ${TEXT_MUTED}`}>{company ? `${company} · ${user.email}` : user.email}</p>
              </div>
            </div>
            <button type="button" onClick={handleSignOut} className={`${BTN_OUTLINE} h-10 shrink-0 px-3.5 sm:px-4`} aria-label="Sign out">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline!">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tablet horizontal navigation bar (md up to lg) */}
        <nav aria-label="Client account sections" className="mb-6 hidden md:grid! lg:hidden! grid-cols-5! gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1.5">
          {NAV_ITEMS.map(item => {
            const active = tab === item.id;
            const count = badgeFor(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center justify-center gap-2 rounded-lg !px-3 text-sm font-semibold transition-colors ${active ? "!bg-[hsl(var(--primary))] !text-[hsl(var(--primary-foreground))]" : `${TEXT_SOFT} hover:!bg-[hsl(var(--secondary))]`}`}
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
                {count !== null && <span className={`rounded-full px-1.5 py-0.5 text-[11px] ${active ? "!bg-white/20 !text-white" : "!bg-[hsl(var(--secondary))]"}`}>{count}</span>}
              </button>
            );
          })}
        </nav>

        {/* Desktop sidebar + main content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]!">
          <aside className="hidden lg:block!">
            <nav aria-label="Client account sidebar" className={`${CARD} sticky top-24 space-y-1 p-2.5`}>
              {NAV_ITEMS.map(item => {
                const active = tab === item.id;
                const count = badgeFor(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-11 w-full items-center justify-between gap-3 rounded-lg !px-3.5 text-sm font-semibold transition-colors ${active ? "!bg-[hsl(var(--primary))] !text-[hsl(var(--primary-foreground))]" : `${TEXT_SOFT} hover:!bg-[hsl(var(--secondary))]`}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count !== null && <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "!bg-white/20 !text-white" : "!bg-[hsl(var(--secondary))]"}`}>{count}</span>}
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0">
            {portalQuery.isLoading ? (
              <div className={`${CARD} p-8 text-center text-sm ${TEXT_MUTED}`}>Loading your account...</div>
            ) : tab === "overview" ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3!">
                  <button type="button" onClick={() => setTab("projects")} className={`${CARD} p-5 text-left transition-shadow hover:shadow-md`}>
                    <p className={`text-xs font-semibold uppercase tracking-wider ${TEXT_MUTED}`}>Active Projects</p>
                    <p className={`mt-2 text-3xl font-bold ${TEXT_PRIMARY}`}>{activeProjects}</p>
                    <p className={`mt-1 text-xs ${TEXT_SOFT}`}>{projects.length} total on file</p>
                  </button>
                  <button type="button" onClick={() => setTab("invoices")} className={`${CARD} p-5 text-left transition-shadow hover:shadow-md`}>
                    <p className={`text-xs font-semibold uppercase tracking-wider ${TEXT_MUTED}`}>Balance Due</p>
                    <p className="mt-2 text-3xl font-bold">{formatKes(balanceDue)}</p>
                    <p className={`mt-1 text-xs ${TEXT_SOFT}`}>{invoices.length} invoice{invoices.length === 1 ? "" : "s"}</p>
                  </button>
                  <button type="button" onClick={() => setTab("support")} className={`${CARD} p-5 text-left transition-shadow hover:shadow-md`}>
                    <p className={`text-xs font-semibold uppercase tracking-wider ${TEXT_MUTED}`}>Open Support</p>
                    <p className="mt-2 text-3xl font-bold">{openTickets}</p>
                    <p className={`mt-1 text-xs ${TEXT_SOFT}`}>{tickets.length} total request{tickets.length === 1 ? "" : "s"}</p>
                  </button>
                </div>

                <div className={`${CARD} p-5 sm:p-6`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold">Quick Actions</h2>
                    <span className={`text-xs ${TEXT_MUTED}`}>Mon–Sat · Fast WhatsApp &amp; portal replies</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" onClick={() => setTab("projects")} className={`${BTN_PRIMARY} h-10 px-4`}>Request a Project</button>
                    <button type="button" onClick={() => setTab("support")} className={`${BTN_OUTLINE} h-10 px-4`}>Open Support Request</button>
                    <a href={whatsappLink(`Hello Beta Corporation, I'm ${displayName} checking in from my client account.`)} target="_blank" rel="noopener noreferrer" className={`${BTN_WHATSAPP} h-10 px-4`}>
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />Chat on WhatsApp
                    </a>
                  </div>
                </div>

                {projects.length > 0 && (
                  <div className={`${CARD} p-5 sm:p-6`}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold">Recent Projects</h2>
                      <button type="button" onClick={() => setTab("projects")} className={`inline-flex items-center gap-1 text-sm font-semibold hover:underline ${TEXT_PRIMARY}`}>
                        View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-4 divide-y divide-[hsl(var(--border))]">
                      {projects.slice(0, 3).map(project => {
                        const badge = projectStatusMeta(project.status);
                        return (
                          <div key={project.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{project.title}</p>
                              <p className={`truncate text-xs ${TEXT_MUTED}`}>{project.service_type} · {project.progress}% complete</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.tone}`}>{badge.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : tab === "projects" ? (
              <ProjectsPanel userId={user.id} projects={projects} />
            ) : tab === "invoices" ? (
              <InvoicesPanel userId={user.id} invoices={invoices} />
            ) : tab === "support" ? (
              <SupportPanel userId={user.id} tickets={tickets} />
            ) : (
              <ProfilePanel userId={user.id} email={user.email ?? ""} profile={profile} onSignOut={handleSignOut} />
            )}
          </div>
        </div>
      </div>

      {/* Phone sticky bottom navigation bar (< md) */}
      <nav aria-label="Mobile client account navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5! md:hidden! border-t border-[hsl(var(--border))] bg-[hsl(var(--background)/0.97)] px-1 py-1.5 backdrop-blur-md">
        {NAV_ITEMS.map(item => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg !py-1.5 text-[11px] font-semibold transition-colors ${active ? `!text-[hsl(var(--primary))] !bg-[hsl(var(--primary)/0.1)]` : TEXT_MUTED}`}
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </section>
  );
}