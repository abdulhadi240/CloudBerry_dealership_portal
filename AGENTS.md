<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Agent Rules — Cloudberry Dealership Portal

## Before Writing Any Code
1. Read `CLAUDE.md` fully — it covers architecture, DB rules, client selection, and constraints.
2. For any routing or server component question, check `node_modules/next/dist/docs/01-app/` first.
3. Run `npx tsc --noEmit` after every change to catch type errors before reporting done.

---

## Non-Negotiable Rules

### Supabase Client Selection
Wrong client = silent empty results or RLS errors. This is the most common mistake:

```ts
// ✅ Admin server page — must use createAdminClient for all DB reads
const supabase = await createClient()           // for auth.getUser() only
const db = await createAdminClient()            // for all from() queries

// ✅ Customer server page — regular client is fine (user only sees their own data)
const supabase = await createClient()

// ✅ Client component — always browser client
const supabase = createClient()  // from lib/supabase/client.ts
```

### Never Touch These Tables
`profiles`, `vehicles`, `vehicle_listings`, `vehicle_images`, `vehicle_features`,
`dealers`, `sources`, `user_vehicle_imports`, `recon_costs`, `user_competitors`, `match_cache`

These are shared with another live production website. Only read from them, never alter schema.

### FK Joins on Applications
The `applications` table has TWO foreign keys to `profiles` (`customer_id` and `reviewed_by`).
Always specify the FK explicitly to avoid PostgREST ambiguity error:
```ts
// ✅ Correct
.select('*, profiles!applications_customer_id_fkey(full_name, email)')

// ❌ Wrong — causes "more than one relationship found" error
.select('*, profiles(full_name, email)')
```

---

## Architecture Patterns

### Server component passes data → Client component handles interactivity
Used for admin applications and customer dashboard. Fetch with `createAdminClient()` server-side,
pass as props to a `'use client'` component for filtering/tabs/UI:

```
page.tsx (server) → fetches all data → <ClientTable data={data} />
ClientTable.tsx ('use client') → filter tabs, loaders, state
```

### Submit buttons — always width-locked
Use `<SubmitButton>` from `components/SubmitButton.tsx`. It overlays the spinner with
`absolute inset-0` so the button never changes width during loading. Never swap label text.

### Supabase joins — vehicle images need sort_order
```ts
.select('*, vehicle_images(url, is_primary, sort_order)')
// Then sort client-side:
.sort((a, b) => a.sort_order - b.sort_order)
```

---

## Common Patterns

### Adding a new admin page
1. Create server component in `app/(admin)/admin/[page]/page.tsx`
2. Auth check with `createClient()` → data fetch with `createAdminClient()`
3. For interactive parts (filters, forms), extract to a `'use client'` component
4. Add route to `NAV` array in `app/(admin)/admin/layout.tsx`

### Adding a new customer page
1. Create in `app/(customer)/dashboard/[page]/page.tsx`
2. Use `createClient()` for both auth and data (RLS handles scoping)
3. Redirect to `/login` if no user

### Calling the Supabase Management API (migrations, storage policies)
Use `sbp_0e37e0350d2e1043fb563878489085cdd946c4b7` PAT — ask the user to confirm before using.
Project ref: `vzvaycgbtlgavrguepok`

---

## Storage
- `application-documents` — private bucket. Signed URLs via `/api/admin/doc-url?path=...`
  - User upload path pattern: `{userId}/{applicationId}/{documentType}.{ext}`
  - Users can read/write only their own folder (RLS: `foldername[1] = auth.uid()`)
- `vehicle-images` — public bucket. Direct URL access, no signing needed.

---

## Document Status Flow
```
Customer uploads → status: 'pending'
Admin rejects    → status: 'rejected'   → triggers under_review on application
Customer re-uploads → status: 'pending', reupload_count += 1
Admin approves   → status: 'verified'
All 4 verified   → application auto-set to 'approved' (DB trigger)
```

Required doc types (in order): `photo_id_front`, `photo_id_back`, `proof_of_income`, `bank_statement`

---

## Pagination
Inventory uses server-side pagination via `?page=N` URL param and Supabase `.range(from, to)`.
Page size = 30. Pattern in `app/(admin)/admin/inventory/page.tsx`.

---

## Running the Migration
If you need to apply new SQL to the database:
```js
// Use the Management API — see scripts/ for examples
const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${PAT}` },
  body: JSON.stringify({ query: sql })
})
```
