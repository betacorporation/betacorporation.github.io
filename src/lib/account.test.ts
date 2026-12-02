import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  clientInitials,
  formatKes,
  mpesaRefSchema,
  outstandingBalanceKes,
  paidTotalKes,
  projectRequestSchema,
  supportRequestSchema,
} from "@/lib/account";

describe("client account rules", () => {
  it("calculates outstanding balance from pending and overdue invoices only", () => {
    const invoices = [
      { amount_kes: 35000, status: "pending" },
      { amount_kes: 12000, status: "overdue" },
      { amount_kes: 50000, status: "paid" },
    ];
    expect(outstandingBalanceKes(invoices)).toBe(47000);
    expect(paidTotalKes(invoices)).toBe(50000);
    expect(formatKes(47000)).toBe("KES 47,000");
    expect(formatKes(-500)).toBe("KES 0");
  });

  it("normalizes and validates M-Pesa transaction references", () => {
    expect(mpesaRefSchema.parse(" tk48 ab12cd ")).toBe("TK48AB12CD");
    expect(mpesaRefSchema.safeParse("abc").success).toBe(false);
    expect(mpesaRefSchema.safeParse("bad!code#").success).toBe(false);
  });

  it("rejects incomplete project requests, support tickets, and mismatched passwords", () => {
    expect(projectRequestSchema.safeParse({ title: "Hi", service_type: "Web", summary: "short" }).success).toBe(false);
    expect(
      projectRequestSchema.safeParse({
        title: "Company Website Redesign",
        service_type: "Website Design & Development",
        summary: "Rebuild our main site with online booking and M-Pesa checkout.",
      }).success,
    ).toBe(true);

    expect(supportRequestSchema.safeParse({ subject: "", category: "Website Issue", priority: "normal", message: "help" }).success).toBe(false);
    expect(
      changePasswordSchema.safeParse({ currentPassword: "oldpassword", newPassword: "newpassword1", confirmPassword: "different" }).success,
    ).toBe(false);
  });

  it("derives readable initials from name or email", () => {
    expect(clientInitials("Amina Wanjiku", "amina@example.co.ke")).toBe("AW");
    expect(clientInitials("", "josh@betacorp.co.ke")).toBe("JO");
  });
});