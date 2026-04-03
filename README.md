# BOS — Business Operating System
### Developer Setup Guide · v1.0 · April 2026

---

## What This Is

BOS is a purpose-built production operations system for a print packaging manufacturing business. It manages 20–45 concurrent jobs from order intake to dispatch.

**Stack:** Next.js 14 (App Router) · Supabase (Postgres + Auth + Realtime) · Vercel · Tailwind CSS

**Read before touching any code:**
- `BOS_Developer_Handover_v1_1.docx` — complete system specification
- `BOS_M2_Complete_v1_2.docx` — operational workflow logic
- `BOS_M3_Complete_v1_0.docx` — dashboard design

---

## Build Sequence — Non-Negotiable

```
Phase 1 — Documentation   ← COMPLETE. You are here.
Phase 2 — Master Data Library (MDL tables in Supabase)
Phase 3 — Job Card System (built on validated MDL)
Phase 4 — Dashboard (built on live job card data)
Phase 5 — Team Onboarding & Go-Live
```

**Do not skip phases. Do not build Phase 3 before Phase 2 is validated.**

---

## Local Setup

### 1. Prerequisites
- Node.js 18+
- A Supabase project (create free at supabase.com)

### 2. Install dependencies
```bash
npm install
```

### 3. Environment variables
```bash
cp .env.example .env.local
# Fill in your Supabase URL and keys from:
# Supabase Dashboard → Project Settings → API
```

### 4. Run database migrations

**Phase 2 first — MDL tables:**
```
Supabase Dashboard → SQL Editor → paste and run:
supabase/migrations/001_phase2_master_data_library.sql
```

**Phase 3 second — Job card system (only after MDL validated):**
```
supabase/migrations/002_phase3_job_card_system.sql
```

### 5. Create users
Users are created through Supabase Auth (not manually):
```
Supabase Dashboard → Authentication → Users → Add user
```
After creating each user, insert their profile:
```sql
INSERT INTO public.user_profiles (id, full_name, role)
VALUES ('<user-uuid-from-auth>', 'Full Name', 'owner');
```

User roles: `owner` · `production_manager` · `production_resource` · `accounts_resource` · `dispatch_resource`

> Owner and Brother both use role `owner`. Two users, one role.

### 6. Seed development data (optional)
```
Supabase Dashboard → SQL Editor → run:
supabase/seed/seed_dev.sql
```
**Never run the seed file in production.**

### 7. Start dev server
```bash
npm run dev
# Opens at http://localhost:3000
```

---

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── login/              # Login page (public)
│   ├── dashboard/          # Main dashboard (protected)
│   ├── job-cards/          # Job card list + detail + new
│   ├── orders/             # Orders list
│   ├── clients/            # Clients list + detail
│   ├── vendors/            # Vendors list
│   ├── sales-orders/       # Sales orders
│   ├── purchase-orders/    # Purchase orders
│   ├── grns/               # Goods receipt notes
│   ├── dispatch/           # Dispatch queue
│   ├── alerts/             # Flags and escalations
│   ├── reports/            # Weekly/monthly reports
│   └── settings/           # User management
├── components/
│   ├── dashboard/          # SummaryStrip, IntakeQueue, FloorView, DispatchQueue
│   ├── job-cards/          # Job card components
│   └── shared/             # AppShell, Badges, etc.
├── lib/
│   ├── supabase/
│   │   ├── client.ts       # Browser Supabase client
│   │   └── server.ts       # Server Supabase client
│   └── utils.ts            # Helpers, formatters, permission checks
├── hooks/
│   └── useAuth.tsx         # Auth context and hook
├── types/
│   └── index.ts            # ALL TypeScript types (source of truth)
└── middleware.ts            # Session refresh + route protection

supabase/
├── migrations/
│   ├── 001_phase2_master_data_library.sql
│   └── 002_phase3_job_card_system.sql
└── seed/
    └── seed_dev.sql
```

---

## Key Design Decisions

| Decision | Reason |
|----------|--------|
| Server Components by default | Data fetched on server. No loading spinners for main data. |
| Client Components only where needed | Forms, toggles, real-time subscriptions |
| Middleware handles auth | Every route protected. Unauthenticated → /login |
| RLS on every table | DB-level security. Role enforced at DB, not just UI |
| Audit log is append-only | Immutable. No UPDATE or DELETE ever |
| Soft delete on comments | `is_deleted = true`, never hard delete. Audit integrity |
| Job number format: RW-[ORDER]-[SEQ] | e.g. RW-015-03. Matches Rewynd Job Docket template |

---

## Business Rules Enforced by the System

These are in the code AND the database. Both layers enforce them.

| Rule | Where Enforced |
|------|---------------|
| Job card cannot be released if artwork is Pending/On Hold | UI: Release button disabled · DB: Application check |
| Delivery date locked until material confirmed | UI: Field disabled · DB: Application check |
| A Class jobs sort above B and C (default, cannot remove) | UI: Default sort · DB: Query order |
| Client classification change: Owner only | UI: Field locked to owner role · DB: RLS policy |
| Audit log: no UPDATE or DELETE | DB: RLS policy blocks it |
| Comments: soft delete only | DB: is_deleted flag, no hard delete |

---

## Phase 2 Validation Checklist

Before running `002_phase3_job_card_system.sql`, each MDL table must be validated:

- [ ] MDL 1 — Clients: 10+ real clients entered with correct classification
- [ ] MDL 2 — Product Types: All 8 types confirmed (seeded in migration)
- [ ] MDL 3 — Base SKUs: 10+ real SKUs linked to real clients
- [ ] MDL 4 — Materials: 10+ real materials with correct specs and vendors
- [ ] MDL 5 — Print Methods: All 3 methods with correct machine options
- [ ] MDL 6 — Finishing Processes: All processes the business uses
- [ ] MDL 7 — Fabrication Styles: All styles the business uses
- [ ] MDL 8 — Tools & Tooling: Real tools serialized with correct client links
- [ ] MDL 9 — Artwork: Artwork records linked to real variants (after Phase 3)
- [ ] MDL 10 — Size Standards: All standard sizes in use

**Owner sign-off required before Phase 3 build begins.**

---

## Open Items (from Developer Handover)

| Item | Owner | Needed Before |
|------|-------|---------------|
| DC template — draft for Owner review | Developer | Phase 3 |
| Job Card print format — A4 landscape or portrait | Owner | Phase 3 |
| Business name, logo, branding for document headers | Owner | Phase 3 |
| Client A/B/C classification — full list of existing clients | Owner | Phase 3 |
| Prepress tracker format — for artwork sync design | Owner + Developer | Phase 3 |
| Time standards per stage (4–6 weeks floor data) | Owner | Phase 4 |
| Production Resource hire and onboard | Owner | Phase 5 |

---

## Deployment (Vercel)

```bash
# Connect to Vercel
npx vercel

# Set environment variables in Vercel Dashboard:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
# (SUPABASE_SERVICE_ROLE_KEY — server-side only, never expose)
```

---

*BOS Developer Guide · Prepared with Guru Om · Do not begin Phase 3 build without Owner sign-off on Phase 2 validation*
