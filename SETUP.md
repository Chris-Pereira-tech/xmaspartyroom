# Xmas Room — Supabase & Deployment Setup

This guide walks through setting up the Supabase backend, Edge Functions, Storage bucket, and frontend environment variables for **Xmas Room**.

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` (for local development) and add the same variables to your hosting provider (Netlify / Vercel):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

> **Note:** Both `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are supported by `vite.config.ts`. Never place `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or any frontend code.

---

## 2. Enable Anonymous Sign-Ins

1. Open your Supabase Dashboard → **Authentication** → **Providers** (or **Sign In / Providers**).
2. Enable **Allow anonymous sign-ins** and save.

---

## 3. Run Database & Storage Migrations

Open **Supabase Dashboard → SQL Editor → New query**, and paste/run the four files in `supabase/migrations/` in exact order:

1. `supabase/migrations/001_schema.sql` — Extensions (`pgcrypto`), tables, constraints, `leaderboard` view, photo limits trigger, and Realtime publication (`rooms`, `members`, `chits`, `games`, `scores`, `photos`).
2. `supabase/migrations/002_rls.sql` — Non-recursive membership helper functions, Row Level Security policies, and strict lockdown of `santa_assignments`, `member_pins`, and `pin_recovery_attempts`.
3. `supabase/migrations/003_functions.sql` — `SECURITY DEFINER` RPCs (`get_room_preview_by_code`, `create_room`, `join_or_recover_room`, `pick_chit`, `pick_chit_for_member`, `reveal_my_giftee`, `reveal_member_giftee_pass_phone`, `reset_draw`).
4. `supabase/migrations/004_storage.sql` — Creates the private `party-photos` bucket (10 MB file size limit; JPEG/WebP/PNG) and storage RLS policies scoped to room members.

---

## 4. Deploy Edge Functions (Phase 2)

Edge Functions live in `supabase/functions/` (the `draw` function will be added in Phase 2). Once added, deploy with the Supabase CLI:

```bash
npx supabase login
npx supabase functions deploy draw --no-verify-jwt --use-api --remote=YOUR_PROJECT_REF
```

> `--use-api` bundles the function server-side without requiring Docker on Windows.

Supabase automatically injects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into deployed Edge Functions.

---

## 5. Security & Access Model Summary

| Resource | Guests (Room Members) | Room Host | Non-Members / Anon without Membership |
| :--- | :--- | :--- | :--- |
| `rooms` | Read own joined rooms | Read & update own rooms (until closed) | No direct read (`get_room_preview_by_code` exposes only `id`, `code`, `name`, `status`) |
| `members` | Read room guest list | Read & remove non-host guests in `lobby` | No access |
| `member_pins` | **No direct access** | **No direct access** | **No access** (verified only inside `SECURITY DEFINER` RPCs) |
| `pin_recovery_attempts` | **No direct access** | **No direct access** | **No access** (locks target after 5 wrong PINs for 5 minutes) |
| `exclusions` | No direct access | Read, add, remove in `lobby` | No access |
| `santa_assignments` | **No direct access** | **No direct access** | **No access** (written only by `draw` Edge Function; read only for caller via `pick_chit` / `reveal_my_giftee`) |
| `chits` | Read chits in room; claim 1 via `pick_chit` | Same as member + `reset_draw` | No access |
| `games` & `scores` | Read live; insert scores if `allow_all_scores` enabled | Read, create/rename/delete games, add/delete scores | No access |
| `photos` & `party-photos` | Read, upload (max 30/member, 200/room), delete own | Same + delete any photo | No access |
