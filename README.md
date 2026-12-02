# Ved Medical Agency – Medical Distribution & QR Catalogue Management System

**Business Name:** Ved Medical Agency  
**Location:** Bhadohi, Uttar Pradesh – 221409, India

A full-stack pharmaceutical distribution, tiered hospital pricing, inventory, bulk Excel/CSV import, and QR-based public hospital catalogue system built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL + Auth + RLS)**.

---

## Features

- **Admin & Staff Portal**: Role-based access (`owner_admin` and `employee`) with granular permissions (`can_view_cost_price`, `can_manage_medicines`, `can_manage_stock`, `can_manage_hospitals`, `can_manage_pricing`, `can_manage_qr`, `can_import_bulk`, `can_view_reports`).
- **Medicine & Group Management**: Full CRUD, SKU uniqueness, archiving, price history, stock movement history, and custom medicine categories with optional parent groups.
- **Hospital & Group Management**: Hospital profiles, custom hospital groups, per-hospital catalogue visibility, and availability overrides.
- **3-Tier Pricing Engine**: `Individual Hospital Price > Hospital Group Price > Default Selling Price`, optional effective date ranges, bulk percentage updates, and full price history in ₹ (INR).
- **Concurrency-Safe Inventory**: Atomic `record_stock_movement` PostgreSQL RPC with row locking (`FOR UPDATE`), preventing direct stock overwrites and tracking low-stock/out-of-stock alerts.
- **Bulk Excel/CSV Import**: Downloadable `.xlsx` template, row-level validation, duplicate SKU detection, and preview before import.
- **QR Code Catalogues**: Unguessable public tokens (`/catalogue/[token]`), PNG & printable PDF export, WhatsApp sharing, instant revocation, and token regeneration.
- **Public Mobile-First Catalogue**: No login required. Returns only whitelisted public fields via `get_public_catalogue(p_token)` RPC—never exposes `cost_price`, margins, or internal notes.
- **Reports**: Medicine, inventory, hospital, QR, and pricing reports with Excel (`.xlsx`) and CSV export.

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

1. Create a new project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and run:
   - `supabase/migrations/20261202000001_initial_schema.sql`
   - *(Optional, development only)* `supabase/seed.sql` for sample Bhadohi hospitals and medicines.
3. In **Authentication → Providers**, ensure **Email** is enabled.
4. Create your first user in **Authentication → Users** (or sign up once). The database trigger `handle_new_user()` automatically promotes the **very first user** to `owner_admin`.

### 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Security Note:** Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`. It is used strictly on the server (`/api/admin/users`).

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login).

---

## Deployment (Vercel + Supabase)

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project into [Vercel](https://vercel.com).
3. Add the four environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL` set to your production domain, e.g. `https://vedmedical.in`) in Vercel **Project Settings → Environment Variables**.
4. Connect your custom domain in Vercel **Settings → Domains** and update DNS records as instructed.
5. Deploy!
