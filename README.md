# Izumi Digital (`izumidigital.pt`)

Static editorial publication and personal hub built with **Astro 5**, **Tailwind CSS v4**, and **MDX**, designed for **Cloudflare Pages**.

## Local Development

```powershell
npm install
npm run dev      # http://localhost:4321
npm run check    # TypeScript + Astro content schema checks
npm run build    # Production build to dist/
npm run preview  # Preview production build locally
```

## Writing a New Article

Create a new `.mdx` (or `.md`) file in `src/content/articles/`, for example `src/content/articles/my-first-post.mdx`:

```mdx
---
title: "Your Article Title"
description: "A concise 1–2 sentence summary for cards and search snippets."
pubDate: 2026-12-01
topic: "security" # security | web-design | ai | branding | marketing
tags: ["hardening", "web"]
featured: false
draft: false
---

Write your article in standard Markdown or MDX here.
```

- Set `draft: true` while writing; drafts appear locally in `npm run dev` and are automatically excluded from production builds (`npm run build`).
- Set `featured: true` on the article you want highlighted at the top of the homepage.
- Commit and push to GitHub to trigger an automatic Cloudflare Pages deploy.

## Adding or Updating Projects

Add or edit Markdown files in `src/content/projects/`. Set `order` to control card ordering and `status` to `live`, `in-development`, or `archived`.

## Spam-Protected Contact Form Setup (Free Tier)

The contact form on `/about/#contact` submits to `functions/api/contact.ts` (Cloudflare Pages Function) with three anti-spam layers: honeypot trap, origin & input validation, and **Cloudflare Turnstile**, delivering emails via **Resend**.

1. **Cloudflare Turnstile (Free):**
   - In Cloudflare Dashboard → **Turnstile** → Add widget for `izumidigital.pt` (and optionally your `*.pages.dev` preview domain).
   - Copy the **Site Key** and **Secret Key**.
2. **Resend (Free tier: 3,000 emails/month):**
   - Create a free account at Resend and verify the `izumidigital.pt` domain (add the DNS TXT/DKIM records in Cloudflare DNS).
   - Create a sending API key.
3. **Cloudflare Pages Environment Variables (Production & Preview):**
   - `PUBLIC_TURNSTILE_SITE_KEY` — Turnstile Site Key *(plain variable, exposed at build time)*
   - `TURNSTILE_SECRET_KEY` — Turnstile Secret Key *(encrypted secret)*
   - `RESEND_API_KEY` — Resend API key *(encrypted secret)*
   - `CONTACT_TO_EMAIL` — `alex@izumidigital.pt`
   - `CONTACT_FROM_EMAIL` — `Izumi Digital Contact <contact@izumidigital.pt>`

## Deploying to Cloudflare Workers & Pages (Static Assets)

1. Push this repository to GitHub (`alexizumi/izumidigital-site`).
2. In Cloudflare Dashboard → **Compute → Workers & Pages → + Create application** → Import **`alexizumi/izumidigital-site`**:
   - **Project name:** `izumidigital-site`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - Click **Deploy** — Cloudflare builds `./dist` and deploys via `wrangler.jsonc` (serving static files from `./dist` with `_headers`, `_redirects`, and `404.html`, and routing `/api/contact` to `worker/index.ts`).
3. Verify the staging preview URL (`https://izumidigital-site.<your-subdomain>.workers.dev`) on desktop and mobile.
4. **DNS Cutover (keep OVH Registrar + Email intact):**
   - Add `izumidigital.pt` to Cloudflare DNS (Free plan) and verify all existing OVH `MX` (`mx1/mx2/mxb.ovh.net`) and `SPF` (`v=spf1 include:mx.ovh.com ~all`) records are copied with **DNS Only (grey cloud)**.
   - Add missing DMARC record: `_dmarc.izumidigital.pt` TXT → `v=DMARC1; p=none; rua=mailto:alex@izumidigital.pt`.
   - Switch nameservers at OVH to Cloudflare's assigned nameservers.
   - Attach Custom Domain `izumidigital.pt` in Cloudflare Workers → **Settings → Domains & Routes**, and add a Redirect Rule (`https://www.izumidigital.pt/*` → `301` `https://izumidigital.pt/$1`).
5. Run `..\check-sites.ps1 -Urls @('https://izumidigital.pt/', 'https://www.izumidigital.pt/')` and test sending/receiving mail on `alex@izumidigital.pt`.
6. Keep legacy OVH WordPress intact for 7 days as rollback, then archive offline and remove `~/www/izumidigital` from `izumidig-1`.
