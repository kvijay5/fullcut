# Fullcut

**Keep your full cut.** Fullcut is a 0%-commission brand deal desk, plain-English contract checker, live media kit, and invoice reminder platform built for solo YouTubers and UGC creators.

> Creators always get paid directly using their own PayPal, Stripe, bank wire, or UPI details. Fullcut never takes a cut or touches brand-to-creator payouts.

---

## Features

- **Home Action Center (`/overview`)**: Highlights whose turn it is (**Your Turn** vs. **Waiting on Brand**), urgent reminders, expiring paid ad rights, and money waiting to land.
- **Your Brand Deals (`/deals`)**: Drag-and-drop Kanban board (`@dnd-kit`) and table view, slide-over deal drawer with editable **What We Agreed** notes, **What You Promised to Post** deliverable checklists, and 1-click **Paste a DM** AI deal extraction.
- **Check My Contract (`/contracts`)**: Private PDF upload (Supabase private bucket + short-lived signed URLs) scanned natively with Gemini Flash to flag perpetual ad rights, broad exclusivity, slow Net-60 payment clauses, and missing kill fees—complete with copy-paste polite pushback emails.
- **Waiting to Get Paid (`/invoices`)**: Crisp PDF invoices (`@react-pdf/renderer`) printing your direct payout details (`PayPal.me`, Stripe Payment Link, Bank Wire, UPI), 1-click email delivery with PDF attachment, and automated escalating reminders for Pro/Founding users.
- **Ad Rights Tracker (`/ad-rights`)**: Tracks paid-ad license expiry dates and perpetual-usage traps with ready-to-send 90-day renewal pitch emails.
- **Live Media Kit (`/media-kit` & `/kit/[handle]`)**: Syncs verified YouTube stats, switches cleanly between **Studio Light** and **Editorial Dark** themes, showcases past work & rate packages, and routes inbound brand inquiries directly into Your Brand Deals.
- **Brand Approval Link (`/portal/[token]`)**: Zero-login review link where brands view drafts and click **Approve Draft** or **Ask for Changes** with timestamped audit logs.
- **Interactive Live Demo (`/demo`)**: Try Maya Creates' complete workspace immediately—no signup or database writes required.

---

## Tech Stack ($0 Month-1 Architecture)

- **Framework:** Next.js 16 (App Router, Turbopack), TypeScript (`strict`), Tailwind CSS v4, Lucide React, TanStack Query
- **Database & ORM:** Supabase PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- **Auth & Private Storage:** Supabase Auth (Google OAuth + Email Magic Link) + private bucket `contracts-private`
- **AI:** `@google/genai` (`gemini-2.5-flash` for PDF contracts, `gemini-2.5-flash-lite` for pasted DMs) with Zod schema enforcement & `<user_document>` delimiters
- **PDFs:** `@react-pdf/renderer` (standard offline PDF fonts)
- **Email:** Unified `src/lib/mailer.ts` wrapper (Nodemailer + Gmail SMTP App Password in Month 1, console fallback in dev, 1-file swap ready for Resend)
- **Billing & Crons:** Dodo Payments (`dodopayments`) for Fullcut subscriptions + Vercel Daily Cron (`/api/cron/daily`) secured with `CRON_SECRET`

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create `.env.local`**

   Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

3. **Generate Prisma Client & push schema**

   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Optional: seed Maya's demo creator workspace into PostgreSQL**

   ```bash
   npx tsx prisma/seed.ts
   ```

5. **Run the dev server**

   ```bash
   npm run dev
   ```

   Visit `http://localhost:3000` for the marketing site and `http://localhost:3000/demo` to explore the interactive sandbox without auth setup.

---

## Production Deployment Checklist

### 1. Supabase (Database, Auth & Private Contract Storage)
- Create a Supabase project and copy the pooled `DATABASE_URL` (`?pgbouncer=true`) and direct `DIRECT_URL` (port `5432`).
- Run `npx prisma db push` against your production database.
- Create a **private** storage bucket named **`contracts-private`** (10 MB max file size, `application/pdf`). Never make this bucket public.
- Enable **Email Magic Link** and **Google OAuth** in **Authentication → Providers**.
- Under **Authentication → URL Configuration**, set:
  - **Site URL:** `https://your-domain.com`
  - **Redirect URLs:** `https://your-domain.com/auth/callback`
- In Google Cloud Console (OAuth Client), add the Supabase callback URI plus `https://your-domain.com/auth/callback` if needed by your OAuth setup.

### 2. Google AI, YouTube & Gmail SMTP
- Set `GEMINI_API_KEY` (keep `GEMINI_CONTRACT_MODEL=gemini-2.5-flash` and `GEMINI_FAST_MODEL=gemini-2.5-flash-lite`).
- Set `YOUTUBE_API_KEY` (YouTube Data API v3 enabled) for Live Media Kit channel stats sync.
- Set `SMTP_USER` (Gmail address), `SMTP_PASS` (Gmail App Password), and `FOUNDER_EMAIL` for support messages, brand inquiries, approval alerts, and invoice emails.

### 3. Dodo Payments (Subscriptions Only)
- Create two subscription products in Dodo Payments (**Founding Creator** and **Creator Pro**) and set `DODO_FOUNDING_PRODUCT_ID`, `DODO_PRO_PRODUCT_ID`, `DODO_API_KEY`, and `DODO_ENVIRONMENT` (`test_mode` or `live_mode`).
- Register webhook endpoint `https://your-domain.com/api/webhooks/payments` in Dodo Payments, subscribe to subscription & payment events, and save the signing key as `DODO_WEBHOOK_SECRET`.

### 4. Vercel Deployment & Daily Cron
- Push the repository to GitHub/GitLab and import into Vercel with root directory configured as the Next.js app directory.
- Add all variables from `.env.example` in **Vercel Project → Settings → Environment Variables** and set `NEXT_PUBLIC_APP_URL=https://your-domain.com`.
- Set a strong random string for `CRON_SECRET` so Vercel Cron (`vercel.json` → `/api/cron/daily` at `09:00 UTC` daily) authenticates overdue invoice marking, auto-reminders, and 14-day ad-rights alerts securely.
