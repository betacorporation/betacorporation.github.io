<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Imported site

- Imported pages keep their markup in their own route file (`src/routes/index.tsx` with `src/styles/site.css`; other pages with `src/styles/pages/<slug>.css`). Why: the importer and later repairs rely on that layout.
- Header, footer and floating widgets (chat, quote popup, ChatGPT button) live once in `src/components/site/SiteChrome.tsx` and every page renders them. Why: one fix or detail change reaches every page.
- Business contact details (brand, phone, WhatsApp, email, socials) come only from `src/lib/site-contact.ts`. Why: details stay identical across pages.
- `src/styles/site.css` is unlayered and beats Tailwind's layered utilities, so new markup that conflicts with its base/utility rules uses `!` utilities or inline styles. Why: otherwise spacing, display and colours silently lose.
- Videos over 10 MB are stored as hosted assets (`src/assets/*.asset.json`) and referenced by their `url`. Why: repository files have a 10 MB limit.
- Pages not captured from the source site are built from `src/components/site/PageBlocks.tsx` with their copy/data in `src/lib/content/*`. Why: they keep the imported look while staying easy to edit.

## GitHub Pages export

- The site is also published to GitHub Pages by `.github/workflows/github-pages.yml`: `GITHUB_PAGES=true` turns on prerendering of every URL from `src/lib/static-pages.ts` (new routes or content collections must be added there). Why: GitHub Pages serves only plain files, and normal Lovable builds must stay unchanged.
- The export assumes the site lives at the domain root (`<user>.github.io` repo) and uses `trailingSlash: "preserve"` only when `VITE_GITHUB_PAGES=true`. Why: markup uses root-relative `/site-assets` paths and Pages serves pages as `/path/`.

## Sitemap

- `/sitemap.xml` is built from each route's required `staticData.sitemap` plus the portfolio, blog and service lists; new content collections must be added to its handler and to `src/lib/static-pages.ts`. Why: both the Lovable site and the GitHub Pages export list every page from the same source.
- The sitemap address comes from `SITE_URL` (set by the GitHub Pages workflow, which also rewrites the `Sitemap:` line in robots.txt) and falls back to the Lovable URL. Why: each host must list its own addresses.
- Every sitemap-included page gets a canonical link and og:url to the GitHub Pages address (`SITE_ORIGIN` in `src/lib/canonical.ts`, trailing slash), set once in the root head; the sitemap uses the same origin. Why: one main address per page for Google.

## Lead forms

- The quote popup (`src/components/site/QuoteForm.tsx`, rules in `src/lib/lead-form.ts`) posts to FormSubmit's AJAX endpoint for the owner's email from `site-contact.ts`, with no backend or database. Why: the GitHub Pages copy is static files only, and the owner chose email delivery through a free form service.

## Client account

- `/account` and `/reset-password` are public routes backed by Lovable Cloud Auth + RLS tables (`profiles`, `user_roles`, `client_projects`, `client_invoices`, `support_requests`) and the `submit_mpesa_reference` RPC, with modular UI under `src/components/account/` and a single `onAuthStateChange` subscriber in `src/routes/__root.tsx`. Why: public routes prerender cleanly for GitHub Pages while RLS protects all client data and adapts the portal across phone, tablet, and desktop.
