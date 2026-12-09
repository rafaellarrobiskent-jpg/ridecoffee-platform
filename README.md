# RideCoffee

RideCoffee is a multi-business, pickup-only coffee ordering and shop management platform built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Supabase** (PostgreSQL, Authentication, Storage, Row Level Security), and **Vercel**.

## Features

- **Zero Fake Data:** Starts cleanly with zero customers, businesses, products, staff, or orders, showing helpful empty states until real coffee shops register.
- **Multi-Business & Scoped Staff Access:** One account can act as a customer, own multiple independent coffee shops, and hold business-scoped staff roles (`manager`, `barista`, `staff`) via single-use expiring invitations or approved requests. No public Platform Administrator role exists.
- **Pickup-Only Ordering (Cash on Pickup):** Single-business cart enforcement, drink customization (sizes, sugar level, ice level, add-ons), live order status progression (`Pending` → `Accepted` → `Preparing` → `Ready for Pickup` → `Completed` / `Cancelled`), and counter cash payment confirmation.
- **Inventory & Recipe Tracking:** Automatic ingredient stock verification and atomic deductions on preparation, plus automatic reversal on cancellation.
- **Promotions, Events & Collectible Profile Borders:** Every user starts with the `RideCoffee Starter Border` and can unlock permanent event-exclusive borders from local coffee shop events.
- **Cross-Device Authentication & Multi-Tenant RLS:** Supports email/password, cross-device confirmation & password recovery (`/auth/confirm`), OAuth callbacks (`/auth/callback`), and database-enforced tenant isolation across Postgres tables and Storage buckets.

## Tech Stack

- **Frontend & Server:** Next.js 16 (App Router, `proxy.ts`, Server Actions), React 19, TypeScript, Tailwind CSS v4
- **Backend & Security:** Supabase PostgreSQL, Row Level Security (RLS), Transactional PL/pgSQL RPCs, Supabase Auth, Supabase Storage
- **Hosting & Observability:** Vercel (Fluid Compute Node.js runtime, `@vercel/functions` custom metrics)

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local` or secrets):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Database Migrations

Ordered SQL migrations live under `supabase/migrations/`:

1. `202612090001_core_schema.sql` — Core tables, composite tenant foreign keys, indexes, system categories, and `RideCoffee Starter Border`.
2. `202612090002_rls_and_security.sql` — Private security helper functions, lifecycle triggers, signup trigger, and RLS policies.
3. `202612090003_transactional_rpcs.sql` — Atomic RPCs for pickup order creation, status transitions, inventory deductions/reversals, cash confirmation, staff invitations, ownership transfers, and border equipping.
4. `202612090004_storage_buckets.sql` — Public media buckets and private `verification-documents` bucket with scoped RLS policies.
5. `202612090005_performance_index_and_policy_cleanup.sql` — Composite FK covering indexes and split write policies.
6. `202612090006_fix_events_rls_recursion.sql` — Non-recursive event participation RLS helper.

## Local Verification

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
