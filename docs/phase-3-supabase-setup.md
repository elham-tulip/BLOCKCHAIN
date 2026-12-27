# Phase 3 Setup & Verification Guide — Supabase

Give2Learn uses **Supabase PostgreSQL**, **Supabase Auth**, **private Supabase Storage**, and **Row Level Security (RLS)** directly (no Express or Prisma in Phase 3).

---

## 1. Create Your Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Copy your **Project URL** and **Anon / Publishable Key** from **Project Settings → API**.
3. **Never** copy the `service_role` key into any frontend file.

---

## 2. Run the SQL Migrations (in exact order)

Open **SQL Editor** in your Supabase Dashboard and execute each file in order:

1. `supabase/migrations/001_schema.sql` — creates all 10 tables, enums, indexes, and constraints:
   - `profiles`, `student_applications`, `campaigns`, `campaign_documents`, `verifications`, `donations`, `withdrawals`, `notifications`, `audit_logs`, `indexer_checkpoints`
2. `supabase/migrations/002_rls_policies.sql` — enables RLS on all 10 tables, adds `is_admin()`, `can_verify_campaigns()`, `can_authorize_withdrawals()`, and blocks self-escalation of roles.
3. `supabase/migrations/003_storage_buckets.sql` — creates private bucket `student-documents` (10 MB limit; PDF/JPEG/PNG/WebP only) with owner/admin policies.
4. `supabase/migrations/004_auth_trigger.sql` — automatically creates a `profiles` row on signup and hard-locks `role = 'student'`.

---

## 3. Configure Frontend Environment

```powershell
cd c:\Users\PC\give2learn\frontend
Copy-Item .env.example .env
```

Edit `frontend/.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Restart `npm run dev`.

---

## 4. Create the Owner Admin Account Securely

1. In Supabase Dashboard → **Authentication → Users**, click **Add user** and create your admin email + strong password.
2. Open `supabase/sql/promote_admin.sql`, replace `REPLACE_WITH_ADMIN_EMAIL@example.com`, and run it in the **SQL Editor**.
3. Sign in at `http://localhost:5173/login` — you will be routed to `/admin`.

---

## 5. Manual Security & Auth Verification Checklist

Run these checks after plugging in your Supabase credentials:

- [ ] **Typecheck & Build:** `cd frontend && npm run typecheck && npm run build` passes with 0 errors.
- [ ] **Public Access (no login):** `/`, `/campaigns`, `/transparency`, and `/donor` load without requiring an account.
- [ ] **Student Signup:** Register at `/register` → confirm a row appears in `public.profiles` with `role = 'student'`, `can_verify_campaigns = false`, `can_authorize_withdrawals = false`.
- [ ] **Admin Guard:** While signed in as a student, visiting `/admin` displays **Access Restricted**.
- [ ] **No Role Self-Escalation:** In browser console or SQL as a student JWT, updating `profiles.role = 'admin'` fails with `Forbidden: users cannot change their own role.`
- [ ] **Draft Privacy:** A draft row in `campaigns` or a row in `student_applications` is NOT visible to anonymous visitors or other students.
- [ ] **Document Privacy:** Confirm `student-documents` bucket has `Public = false` in **Storage → Buckets**. A student cannot read another student's file path.
- [ ] **Admin Promotion:** After running `promote_admin.sql`, the admin user can sign in and view `/admin`.
