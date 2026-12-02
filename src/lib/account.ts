import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type ClientProfile = Tables<"profiles">;
export type ClientProject = Tables<"client_projects">;
export type ClientInvoice = Tables<"client_invoices">;
export type SupportRequest = Tables<"support_requests">;

export const PROJECT_SERVICES = [
  "Website Design & Development",
  "E-Commerce Store",
  "Custom Web Application",
  "Domain & Hosting",
  "Branding & Graphic Design",
  "Digital Marketing & SEO",
  "Printing & Publications",
] as const;

export const SUPPORT_CATEGORIES = [
  "Website Issue",
  "Content Change",
  "Email & Hosting",
  "Billing & Invoices",
  "New Feature Request",
  "Other",
] as const;

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  companyName: z.string().trim().max(120).default(""),
  phone: z.string().trim().max(30).default(""),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters for your password"),
});

export const resetEmailSchema = z.object({
  email: z.string().trim().email("Enter the email linked to your account"),
});

export const newPasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine(data => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(100),
  company_name: z.string().trim().max(120),
  phone: z.string().trim().max(30),
});

export const projectRequestSchema = z.object({
  title: z.string().trim().min(3, "Give your project a short title").max(120),
  service_type: z.string().trim().min(2, "Choose a service"),
  summary: z.string().trim().min(10, "Share a few details about what you need").max(1500),
});

export const supportRequestSchema = z.object({
  subject: z.string().trim().min(3, "Enter a short subject").max(140),
  category: z.string().trim().min(2),
  priority: z.enum(["low", "normal", "urgent"]),
  message: z.string().trim().min(10, "Describe the issue or change needed").max(2000),
});

export const mpesaRefSchema = z
  .string()
  .trim()
  .transform(value => value.toUpperCase().replace(/\s+/g, ""))
  .refine(value => value.length >= 6 && value.length <= 32 && /^[A-Z0-9-]+$/.test(value), {
    message: "Enter a valid M-Pesa code (e.g. TK48AB12CD)",
  });

export function formatKes(amount: number): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
  return `KES ${safe.toLocaleString("en-KE")}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

export function outstandingBalanceKes(invoices: Pick<ClientInvoice, "amount_kes" | "status">[]): number {
  return invoices.reduce((sum, inv) => (inv.status === "pending" || inv.status === "overdue" ? sum + Math.max(0, inv.amount_kes) : sum), 0);
}

export function paidTotalKes(invoices: Pick<ClientInvoice, "amount_kes" | "status">[]): number {
  return invoices.reduce((sum, inv) => (inv.status === "paid" ? sum + Math.max(0, inv.amount_kes) : sum), 0);
}

export function projectStatusMeta(status: string): { label: string; tone: string } {
  switch (status) {
    case "in_progress":
      return { label: "In Progress", tone: "bg-[hsl(var(--primary)/0.12)] !text-[hsl(var(--primary))]" };
    case "in_review":
      return { label: "In Review", tone: "bg-[hsl(var(--accent)/0.25)] !text-[hsl(var(--foreground))]" };
    case "completed":
      return { label: "Completed", tone: "bg-emerald-500/15 !text-emerald-700" };
    default:
      return { label: "Requested", tone: "bg-[hsl(var(--secondary))] !text-[hsl(var(--foreground)/0.8)]" };
  }
}

export function invoiceStatusMeta(status: string): { label: string; tone: string } {
  switch (status) {
    case "paid":
      return { label: "Paid", tone: "bg-emerald-500/15 !text-emerald-700" };
    case "overdue":
      return { label: "Overdue", tone: "bg-red-500/15 !text-red-700" };
    default:
      return { label: "Pending", tone: "bg-[hsl(var(--accent)/0.25)] !text-[hsl(var(--foreground))]" };
  }
}

export function supportStatusMeta(status: string): { label: string; tone: string } {
  switch (status) {
    case "in_progress":
      return { label: "In Progress", tone: "bg-[hsl(var(--primary)/0.12)] !text-[hsl(var(--primary))]" };
    case "resolved":
      return { label: "Resolved", tone: "bg-emerald-500/15 !text-emerald-700" };
    default:
      return { label: "Open", tone: "bg-[hsl(var(--accent)/0.25)] !text-[hsl(var(--foreground))]" };
  }
}

export function clientInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name?.trim() || email?.split("@")[0] || "BC").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}