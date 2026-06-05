@AGENTS.md

# Cloudberry Dealership Portal

## Project Overview
Customer-facing financing portal for **Capital City Used Auto Sales** (Sacramento, CA).
Customers apply for vehicle financing, upload documents, and track application status.
Admins review documents, approve/reject applications, and manage inventory.

Built with **Next.js 16 App Router** + **Supabase** (auth, PostgreSQL, storage).

---

## Tech Stack
- **Framework:** Next.js 16.2.7 (App Router — read `node_modules/next/dist/docs/` before writing routing code)
- **Auth + DB + Storage:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Styling:** Tailwind CSS v4
- **Language:** TypeScript

---

## Environment Variables
Copy `.env.local.example` → `.env.local` and fill in:
```
NEXT_PUBLIC_SUPABASE_URL=https://vzvaycgbtlgavrguepok.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...          # server-only, never expose to client
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_DEALER_ID=57a36341-08c9-49b4-98b4-9d19e9a3f83e
NEXT_PUBLIC_DEALER_NAME=Capital City Used Auto Sales
```

---

## Supabase Clients — Critical Rule
**Always use the right client:**

| Location | Client | Key used |
|---|---|---|
| Client components (`'use client'`) | `lib/supabase/client.ts` → `createClient()` | anon key + user session |
| Server components / API routes (auth check only) | `lib/supabase/server.ts` → `createClient()` | anon key + user session |
| Server components / API routes (data fetching in admin pages) | `lib/supabase/server.ts` → `createAdminClient()` | service role — bypasses RLS |

**Admin pages MUST use `createAdminClient()` for all DB queries** because `profiles` has RLS that only shows each user their own row. Using the regular client in admin pages returns empty results.

---

## App Structure

```
app/
  (auth)/login/           — Login page (email + password)
  (customer)/dashboard/   — Customer dashboard + applications + profile
    ApplicationsList.tsx  — Client component with filter tabs
    application/          — New application flow (3-step)
      reupload/[id]/      — Re-upload rejected documents
    application/[id]/     — Application detail page
    profile/              — Customer profile form
  (admin)/admin/          — Admin sidebar layout
    page.tsx              — Overview with stats
    applications/         — All applications with filter tabs
      ApplicationsTable.tsx  — Client component (receives server-fetched data)
    customers/            — Customer list + invite
      [id]/               — Customer detail + doc review + approve/reject
    inventory/            — Vehicle grid with pagination (30/page)
      new/                — Add vehicle form
      [id]/edit/          — Edit existing listing
  api/
    auth/signout/         — POST → signs out + redirects
    admin/invite-user/    — POST → creates Supabase user + profile
    admin/doc-url/        — GET → generates signed storage URL for admin
```

---

## Key Components

| Component | Purpose |
|---|---|
| `components/Logo.tsx` | CloudBerry logo (blue gradient cloud) |
| `components/StatusBadge.tsx` | App status + doc status badges (semantic colors) |
| `components/VehicleCard.tsx` | Car card used in customer listing selection |
| `components/VehicleForm.tsx` | Shared add/edit vehicle form with multi-image support |
| `components/DocUploadFlow.tsx` | Sequential doc upload modal (step-by-step with preview) |
| `components/SubmitButton.tsx` | Button with spinner overlay (width-locked, no layout shift) |
| `app/(admin)/admin/customers/[id]/DocReview.tsx` | Per-doc approve/reject with reupload count |
| `app/(admin)/admin/customers/[id]/ReviewActions.tsx` | Application-level approve/reject + notes |

---

## Database Schema

### Existing tables (DO NOT MODIFY — connected to another site)
`profiles`, `vehicles`, `vehicle_listings`, `vehicle_images`, `vehicle_features`,
`dealers`, `sources`, `user_vehicle_imports`, `recon_costs`, `user_competitors`, `match_cache`

### Portal-specific tables (added by `supabase/migration.sql`)
- `customer_profiles` — extended customer info (address, employment, income)
- `applications` — financing applications linking customer → dealer → vehicle
- `application_documents` — uploaded docs with `status` (pending/verified/rejected) and `reupload_count`
- `customer_invitations` — invitation records when admin invites a customer

### Key DB behaviors
- **Auto status trigger:** `trg_sync_application_status` on `application_documents` — automatically updates `applications.status` when doc statuses change:
  - All 4 required docs verified → `approved`
  - All 4 rejected → `rejected`
  - Any rejected → `under_review`
  - Otherwise → `documents_submitted`
- Required doc types: `photo_id_front`, `photo_id_back`, `proof_of_income`, `bank_statement`

---

## Storage Buckets

| Bucket | Access | Purpose |
|---|---|---|
| `application-documents` | Private | Customer financing docs (ID, income, bank statements) |
| `vehicle-images` | Public | Inventory vehicle photos |

---

## Roles & Auth Flow
- **`admin`** — can see all customers/applications for their dealership, approve docs, manage inventory
- **`user`** — can only see their own applications and documents

Admin invites customer via `/admin/customers/new` → calls `/api/admin/invite-user` → Supabase `auth.admin.inviteUserByEmail()` sends magic link → customer sets password → redirected to `/dashboard`.

Middleware (`middleware.ts`) enforces route protection:
- `/admin/*` → must be role=admin
- `/dashboard/*` → must be authenticated
- `/login` → redirects authenticated users to correct dashboard

---

## Dealership
This portal is hard-coded to **Capital City Used Auto Sales**:
- Dealer ID: `57a36341-08c9-49b4-98b4-9d19e9a3f83e`
- Set in `NEXT_PUBLIC_DEALER_ID`
- All inventory queries filter by this dealer ID

---

## Design System
- **Brand color:** Blue only — `#2563EB` (dark) / `#3B82F6` (light)
- **Gradient:** `cb-gradient` CSS class → light blue to dark blue
- **Status colors:** Semantic — green=approved, red=rejected, amber=under_review (intentional, do not change to blue)
- **Font:** Geist Sans
- **Theme:** Light, clean, professional

---

## Test Credentials
- **Customer:** `testcustomer@cloudberry.demo` / `Demo1234!` (linked to Capital City dealer)
- **Admin:** `abdulhadiusllc@gmail.com` (linked to Capital City dealer)
- **Admin:** `biggbuy1@gmail.com` (linked to Capital City dealer)

---

## Running Locally
```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build check
npx tsc --noEmit   # type check only
```
