# Fullcut

**Keep your full cut.** Fullcut is a 0%-commission brand deal desk, plain-English AI contract checker, live media kit, and invoice reminder platform built for solo YouTubers and UGC creators.

**Live App:** [https://fullcut-theta.vercel.app](https://fullcut-theta.vercel.app)  
**Interactive Sandbox (No Signup Required):** [https://fullcut-theta.vercel.app/demo](https://fullcut-theta.vercel.app/demo)

> **0% Commission Promise:** Creators always get paid directly via their own saved PayPal, Stripe, bank wire, or UPI details printed on every invoice. Fullcut never touches or takes a percentage of brand-to-creator sponsorship payouts.

---

## Core Features

- **Live Creator Media Kit & YouTube Stats Sync (`/media-kit`, `/kit/[handle]`)**  
  Sync live subscriber counts and average recent views directly from **YouTube Data API v3**, showcase past collabs and rate packages, toggle between **Studio Light** and **Editorial Dark** themes, and route inbound brand inquiries directly into your workspace.
- **AI Deal / DM Parser (`/deals` → Paste a DM)**  
  Paste messy Instagram DMs, WhatsApp chats, or sponsor emails wrapped with prompt-injection guards (`<user_document>`). Gemini (`gemini-3.5-flash-lite` with automatic fallback) extracts brand contact info, pay, net terms, ad rights, and deliverables into structured JSON validated by Zod.
- **AI Contract Red-Flag Scanner (`/contracts` → Check My Contract)**  
  Upload sponsorship PDFs privately to Supabase (`contracts-private` bucket, 5-minute signed URLs only). Gemini (`gemini-3.5-flash`) reads native PDFs to catch perpetual paid-ad grabs, overly broad exclusivity, slow Net-60 terms, unlimited revisions, and missing kill fees—paired with copy-paste polite pushback emails.
- **Deliverable, Paid Usage-Rights & Approval Link Tracker (`/overview`, `/deals`, `/ad-rights`, `/portal/[token]`)**  
  Track **Your Turn** vs. **Waiting on Brand** priorities, manage drag-and-drop deal stages (`@dnd-kit`), send a zero-login **Brand Approval Link** where sponsors click **Approve Draft** or **Ask for Changes** with timestamped audit logs, and track timed paid-ad expirations with 90-day renewal pitch templates.
- **PDF Invoicing & Automated Overdue Reminders (`/invoices`, `/api/cron/daily`)**  
  Generate minimalist PDF invoices (`@react-pdf/renderer`) printing your direct payout details, email PDFs to brands in 1 click (`src/lib/mailer.ts`), and run daily idempotent Vercel Cron overdue marking, polite follow-ups, and 14-day ad-rights alerts.
- **Subscription Billing via Dodo Payments (`/settings?tab=billing`, `/api/webhooks/payments`)**  
  Supports **Free**, **Founding Creator ($9/mo)**, and **Creator Pro ($19/mo)** subscriptions with Standard Webhooks verification and idempotent `WebhookEvent` deduplication.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework & UI** | Next.js 16 (App Router, `cacheComponents`, Turbopack), React 19, TypeScript (`strict`), Tailwind CSS v4, Lucide React, `@dnd-kit`, TanStack Query |
| **Database & ORM** | Supabase PostgreSQL + Prisma 7 (`@prisma/adapter-pg`) |
| **Auth & Storage** | Supabase Auth (Google OAuth + Email Magic Link) & private bucket `contracts-private` |
| **AI Models** | `@google/genai` (`gemini-3.5-flash` & `gemini-3.5-flash-lite` with automatic model fallback and Zod schemas) |
| **Integrations** | YouTube Data API v3, `@react-pdf/renderer`, Nodemailer (Gmail SMTP App Password), Dodo Payments (`dodopayments`), Vercel Cron |

---

## Architecture & Folder Structure

```text
Projects/fullcut/
├── prisma/
│   ├── schema.prisma                # 10 relational models (User, MediaKit, Brand, Deal, Deliverable, ContractScan, Invoice, ActivityLog, SupportMessage, WebhookEvent)
│   └── seed.ts                      # Standalone idempotent demo creator seed script
├── src/
│   ├── app/
│   │   ├── (marketing)/             # Public pages (/, /pricing, /contact, /privacy, /terms, /refunds)
│   │   ├── (auth)/login/            # Google OAuth & Magic Link sign-in UI
│   │   ├── (dashboard)/             # Auth-protected workspace (/overview, /deals, /contracts, /invoices, /ad-rights, /media-kit, /settings)
│   │   ├── demo/                    # Zero-auth interactive live creator sandbox (/demo)
│   │   ├── kit/[handle]/            # Public creator Media Kit (Studio Light & Editorial Dark)
│   │   ├── portal/[token]/          # Zero-login Brand Approval Link (/portal/[token])
│   │   └── api/                     # Tenant-scoped API routes, Dodo webhooks (/api/webhooks/payments), & daily cron (/api/cron/daily)
│   ├── components/                  # Modular UI components grouped by feature domain
│   ├── lib/                         # Prisma singleton, Supabase SSR/Admin, Gemini AI, YouTube sync, PDF renderer, Mailer, Dodo helper, safe URL guards
│   └── proxy.ts                     # Next.js 16 proxy refreshing Supabase sessions & protecting dashboard routes
├── next.config.ts                   # Cache Components + production security headers
├── prisma.config.ts                 # Prisma 7 datasource & env loader
└── vercel.json                      # Daily 09:00 UTC cron configuration (/api/cron/daily)
```

---

## Local Setup

1. **Clone the repository and install dependencies**

   ```bash
   git clone https://github.com/kvijay5/fullcut.git
   cd fullcut
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Fill in your Supabase PostgreSQL (`DATABASE_URL`, `DIRECT_URL`), Supabase Auth/Storage (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), and optional integration keys (`GEMINI_API_KEY`, `YOUTUBE_API_KEY`, `SMTP_*`, `FOUNDER_EMAIL`, `CRON_SECRET`, `DODO_*`).

3. **Generate Prisma Client and sync your database schema**

   ```bash
   npx prisma generate
   npx prisma db push
   ```

   *(If managing schema changes via Prisma Migrate locally, you can initialize/run migrations with `npx prisma migrate dev`.)*

4. **Create the private storage bucket in Supabase**

   In Supabase Storage, ensure a **private** bucket named `contracts-private` exists (10 MB max file size, `application/pdf` allowed MIME type).

5. **Run locally**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` (or `http://localhost:3000/demo` to explore Maya Creates' workspace immediately without authentication).

---

## Verification & Quality Checks

```bash
npx prisma validate
npx tsc --noEmit
npm run lint
npm run build
```
