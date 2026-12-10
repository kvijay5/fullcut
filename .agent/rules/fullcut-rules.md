# Fullcut — Project Rules & Design System (Always Follow)

## 1. Product Identity & Tone
- Product Name: **Fullcut**
- Purpose: A 0%-commission brand deal, AI contract checker, live media kit, and invoice reminder platform built for solo YouTubers and UGC creators.
- **Plain-English Copy Rule (STRICT):** Write every heading, button, empty state, tooltip, and email like a calm, helpful friend—never corporate accounting or CRM jargon.
  - Use "Your Brand Deals" (not "Sponsorship Pipeline CRM")
  - Use "Waiting to Get Paid" (not "Accounts Receivable")
  - Use "What You Promised to Post" (not "Deliverables Management")
  - Use "When Brands Must Stop Running Your Ad" / "Ad Rights" (not "Usage Rights Compliance")
  - Use "Your Turn" vs. "Waiting on Brand" (not "Counterparty Pending")
  - Use "Check My Contract" (not "AI Contractual Liability Scanner")
  - Use "Brand Approval Link" (not "Unauthenticated Client Portal")

## 2. Locked $0 Month-1 Tech Stack (DO NOT introduce paid services)
- Framework: Next.js (App Router), TypeScript (strict), Tailwind CSS, shadcn/ui, Lucide React icons.
- Database & ORM: Supabase PostgreSQL + Prisma ORM.
- Auth & File Storage: Supabase Auth (Google OAuth + Email Magic Link) + Supabase Private Storage bucket (`contracts-private`, max 10 MB PDF).
- AI: Google GenAI SDK (`@google/genai`) using:
  - `gemini-2.5-flash` (or latest free-tier Flash model via env var `GEMINI_CONTRACT_MODEL`) for native multimodal PDF contract scanning.
  - `gemini-2.5-flash-lite` (via env var `GEMINI_FAST_MODEL`) for fast DM/email-to-deal text parsing.
  - Always enforce structured JSON output validated by Zod. Never throw raw unparsed LLM text into the UI.
- PDFs: `@react-pdf/renderer` (never Puppeteer/Playwright for PDF generation).
- Email: Unified `src/lib/mailer.ts` wrapper using Nodemailer + Gmail SMTP App Password in Month 1 (designed for a 1-file swap to Resend in Month 2).
- Cron Jobs: Vercel daily cron (`/api/cron/daily`) secured with `CRON_SECRET`.
- Payments (Merchant of Record): Dodo Payments (`dodopayments`) for Fullcut subscriptions ONLY.
- **0% Commission Rule:** Creators ALWAYS receive sponsorship money directly via their own saved PayPal/Stripe/Bank/UPI link printed on invoices. Fullcut NEVER processes or holds brand-to-creator funds.

## 3. Exact Design System Tokens
### Typography (Google Fonts via `next/font/google`)
- `--font-sans`: `Plus Jakarta Sans` (weights 400, 500, 600, 700, 800) — primary UI & tight-tracked display headings (`tracking-[-0.03em]`).
- `--font-mono`: `JetBrains Mono` (weights 400, 500) — uppercase metadata stamps, `NET-30`, invoice numbers, countdowns, and `tabular-nums` currency alignment.
- `--font-serif`: `Instrument Serif` (weight 400, italic) — exclusively for the optional Editorial Dark theme on `/kit/[handle]`.

### Color Palette
- **Marketing Pages (`(marketing)`):**
  - Canvas: `#FAF9F6` (warm paper off-white)
  - Card Surface: `#FFFFFF`
  - Primary Ink: `#111111` | Secondary Ink: `#64646A`
  - Primary Pill CTA: `#111111` bg, `#FFFFFF` text (`rounded-full`)
  - Highlight Accent Blocks (for hero keywords & timeline blocks): Citrus Yellow `#FDE047`, Coral `#FF6B4A`, Mint/Lagoon `#2DD4BF`, Soft Pink `#F472B6`
  - Outlined Mono Pill Tags: `1px solid #111111`, uppercase `11px` mono, `rounded-full`
- **Dashboard Workspace (`(dashboard)`):**
  - Canvas: `#F4F6FA` (calm airy blue-gray)
  - Sidebar Rail & Cards: `#FFFFFF` with `rounded-[20px]` and soft diffuse shadow `0 8px 30px rgba(15, 23, 42, 0.04)` (avoid heavy dark borders)
  - Primary Action Button: `#2563EB` or `#111111` (`rounded-xl`)
  - Semantic Status Squircles & Badges:
    - `Your Turn` / Info: Soft Blue `#3B82F6` (bg `#EFF6FF`)
    - `Waiting on Brand` / Watch Out: Warm Amber `#F59E0B` (bg `#FEF3C7`)
    - `Late` / `Risky Clause`: Coral Red `#EF4444` (bg `#FEE2E2`)
    - `Approved` / `Paid` / `Safe`: Emerald `#10B981` (bg `#D1FAE5`)
- **Public Media Kit (`/kit/[handle]`):**
  - `STUDIO_LIGHT` theme: `#FFFFFF` canvas, `1px solid #111111` top hairline rule, 2-column Swiss layout (left fixed bio/stats rail, right visual grid).
  - `EDITORIAL_DARK` theme: `#222222` charcoal canvas, `#F5F5F4` ink, oversized `Instrument Serif` name heading, clean bottom/grid visual gallery.

## 4. Non-Negotiable Security & Quality Rules
1. **Tenant Isolation:** Every database query inside authenticated API routes MUST scope by `userId` derived from the verified Supabase session—never trust `userId` from request bodies or query params.
2. **Private Contracts:** Never store contract PDFs in a public bucket. Always generate short-lived (5-min) signed URLs on demand for the owning user only.
3. **Public Portal Security:** `portalToken` must be a 32-byte cryptographically random hex string. Public POST routes (`/api/support`, `/api/public/kit/[handle]/inquire`, `/api/public/portal/[token]`) must have basic IP rate limiting and Zod validation.
4. **Prompt Injection Safety:** Wrap pasted DM text and extracted contract text in `<user_document>...</user_document>` delimiters before sending to Gemini, and always show a clear non-legal-advice disclaimer on Contract Guard reports.
5. **Idempotency:** Payment webhooks (`WebhookEvent` table) and daily invoice reminders (`lastReminderSentAt` check) MUST be strictly idempotent.
6. **Code Hygiene:** No `any` types, no placeholder `// TODO` stubs in shipped features, run `npm run build` and verify zero TypeScript errors at the end of every phase.
