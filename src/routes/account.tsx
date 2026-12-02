import { createFileRoute } from "@tanstack/react-router";
import { AccountAuthCard } from "@/components/account/AccountAuthCard";
import { AccountPortal } from "@/components/account/AccountPortal";
import { CARD, CONTAINER, IMPORTED_DOCUMENT, SitePage, TEXT_MUTED, pageHead } from "@/components/site/PageBlocks";
import { useAuthSession } from "@/lib/use-auth-session";

export const Route = createFileRoute("/account")({
  head: () => pageHead("Client Account | Beta Corporation", "Sign in to manage your Beta Corporation projects, invoices, M-Pesa payments and support requests on phone, tablet or desktop."),
  staticData: { sitemap: true, importedDocument: IMPORTED_DOCUMENT },
  component: AccountPage,
});

function AccountPage() {
  const { isLoading, user, profile, isAdmin } = useAuthSession();

  return (
    <SitePage>
      {isLoading ? (
        <section className="py-16 md:py-24">
          <div className={`${CONTAINER} max-w-md`}>
            <div className={`${CARD} p-8 text-center`}>
              <p className={`text-sm font-medium ${TEXT_MUTED}`}>Loading your client account...</p>
            </div>
          </div>
        </section>
      ) : user ? (
        <AccountPortal user={user} profile={profile} isAdmin={isAdmin} />
      ) : (
        <AccountAuthCard />
      )}
    </SitePage>
  );
}
