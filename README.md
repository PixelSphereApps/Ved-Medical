# Medicine Sphere by Pixel Sphere

**B2B Pharmaceutical Distribution, Tiered Hospital Pricing & QR Catalogue Platform**

Developed & Maintained by **[Pixel Sphere](https://github.com/PixelSphereApps)** (Founder: **Aditya Yadav**)

---

## Table of Contents

1. [Overview & Purpose](#1-overview--purpose)
2. [Core Capabilities](#2-core-capabilities)
3. [Technology Stack](#3-technology-stack)
4. [Architecture & Security Model](#4-architecture--security-model)
5. [Database Schema & PostgreSQL RPCs](#5-database-schema--postgresql-rpcs)
6. [Application Routes](#6-application-routes)
7. [Project Structure](#7-project-structure)
8. [Local Development Setup](#8-local-development-setup)
9. [Production Deployment (Supabase + Vercel)](#9-production-deployment-supabase--vercel)
10. [Ownership, Legal & Maintenance](#10-ownership-legal--maintenance)

---

## 1. Overview & Purpose

**Medicine Sphere** is a commercial B2B software platform built for pharmaceutical distributors and medical agencies that supply medicines to hospitals, nursing homes, and clinics at negotiated institutional rates.

### Problems Solved
- **Eliminates Static Price Lists:** Replaces manual WhatsApp PDFs and spreadsheets with live, hospital-specific web catalogues.
- **Protects Sensitive Margins:** Separates internal **Cost Price (CP)** and profit margins from **Selling Price (SP)** and **MRP** using database-level isolation and role-based access control.
- **Zero-Friction Hospital Access:** Hospitals scan a permanent **QR code** in any smartphone browser—no app download or login required—and always see their latest approved rates without reprinting QR codes when prices change.

---

## 2. Core Capabilities

### Medicine & Price Management (`CP / SP / MRP`)
- **Quick Add / Quick Edit Modal** on `/medicines` for fast entry of Medicine Name, SKU, Category (with inline category creation), Pack Size, Unit, **CP (Cost Price)**, **SP (Default Selling Price)**, and **MRP**.
- **Full Product Editor** (`/medicines/add` & `/medicines/[id]`) with generic name, manufacturer, strength, dosage form, HSN code, GST rate, price change history, and stock movement history.
- **Cost Price Isolation:** `cost_price` is omitted from server queries unless the signed-in user is `owner_admin` or has `can_view_cost_price`.
- **Bulk Import (`/bulk-import`):** Downloadable `.xlsx` template, row-level Zod validation, duplicate SKU detection, and preview before importing `.xlsx` or `.csv` files.

### 3-Tier Hospital Pricing Engine (`/pricing`)
Automatic price resolution with strict precedence:
1. **Individual Hospital Price** *(highest priority)*
2. **Hospital Group Price** *(e.g., Private Hospitals, Government Hospitals)*
3. **Default Selling Price** *(fallback)*

Supports optional `effective_from` / `effective_to` dates, bulk percentage adjustments, and an immutable `medicine_price_history` audit trail.

### Hospital & QR Catalogue Management (`/hospitals`, `/qr-catalogues`)
- Manage hospital profiles (`hospital_code`, group, contact person, address, city, PIN code, phone, email, and private internal notes) with inline **Hospital Group** creation.
- **QR Code Generator:**
  - Auto-provisions an unguessable `public_token` (`vma_...`) per hospital.
  - Download as high-contrast **PNG** or printable **A4 PDF**.
  - One-click **Copy URL**, **WhatsApp Share**, **Revoke / Deactivate**, and **Regenerate Token**.
- **Per-Hospital Catalogue Controls (`/hospitals/[id]`):** Show/hide individual medicines per hospital and set custom catalogue titles.

### Public Hospital QR Catalogue (`/catalogue/[token]`)
- Mobile-first, print-ready rate list requiring **no login**.
- Displays only **Medicine Name**, **Generic Name**, **Category**, **Strength**, **Pack Size**, **Manufacturer**, **Hospital Rate (SP)**, and **MRP**.
- Never exposes **Cost Price (CP)**, stock status, or internal notes.
- Instant search, category filter, and A–Z / Z–A sorting.

### Role-Based Access Control (`/settings`)
- **Owner / Admin (`owner_admin`):** Full access, staff account creation (`/api/admin/users`), role assignment, and permission management.
- **Employee (`employee`):** Scoped by 8 granular permissions (`can_view_cost_price`, `can_manage_medicines`, `can_manage_stock`, `can_manage_hospitals`, `can_manage_pricing`, `can_manage_qr`, `can_import_bulk`, `can_view_reports`).

### Inventory & Reports (`/inventory`, `/reports`)
- Concurrency-safe stock movements via `record_stock_movement` RPC (`opening`, `purchase`, `adjustment_in`, `adjustment_out`, `damaged`, `expired`, `sold`).
- Exportable Excel (`.xlsx`) and CSV reports for medicines, low/out-of-stock alerts, hospitals, active QR catalogues, hospital prices, and price history.

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS v4, custom UI primitives, Lucide React icons |
| **Backend & DB** | Supabase (PostgreSQL, Supabase Auth, Row Level Security, RPCs) |
| **Validation** | Zod |
| **QR & PDF** | `qrcode` (PNG/DataURL), `jspdf` (A4 printable QR sheets) |
| **Excel / CSV** | `exceljs` |
| **Hosting** | Vercel + Supabase |

---

## 4. Architecture & Security Model

- **Strict Row Level Security (RLS):** Enabled on all 12 PostgreSQL tables. Anonymous (`anon`) users have **zero** direct `SELECT`, `INSERT`, `UPDATE`, or `DELETE` access to any table.
- **Whitelisted Public RPC:** `/catalogue/[token]` calls `get_public_catalogue(p_token)` (`SECURITY DEFINER`), verifying both hospital and catalogue are active and returning only whitelisted public fields.
- **IP Rate Limiting:** Public catalogue requests are rate-limited per IP via [src/lib/rate-limit.ts](src/lib/rate-limit.ts).
- **Server-Only Service Role Key:** `SUPABASE_SERVICE_ROLE_KEY` is restricted to server-only code in [src/lib/supabase/admin.ts](src/lib/supabase/admin.ts) and `/api/admin/users`.
- **Fast Request Pipeline:**
  - [src/middleware.ts](src/middleware.ts) checks session cookies locally (`getSession()`) to avoid extra auth round-trips on every click.
  - `getCurrentStaffProfile()` in [src/lib/supabase/server.ts](src/lib/supabase/server.ts) uses `React.cache()` to deduplicate profile lookups per request.
  - [vercel.json](vercel.json) pins serverless functions to a single region (`bom1` / Mumbai) to match your Supabase database region.

---

## 5. Database Schema & PostgreSQL RPCs

Full migration SQL: [supabase/migrations/20261202000001_initial_schema.sql](supabase/migrations/20261202000001_initial_schema.sql)  
All monetary columns use `NUMERIC(12, 2)`.

| Table | Purpose |
| :--- | :--- |
| `profiles` | Staff accounts, `role`, and JSONB `permissions` |
| `medicine_groups` | Medicine categories with optional `parent_group_id` |
| `medicines` | Master product catalogue (`sku`, `cost_price`, `default_selling_price`, `mrp`) |
| `hospital_groups` | Hospital pricing tiers |
| `hospitals` | Hospital directory (`hospital_code`, contact info, private `notes`) |
| `hospital_medicine_prices` | Individual hospital price overrides with effective dates |
| `hospital_group_medicine_prices` | Hospital-group price rules with effective dates |
| `stock_movements` | Immutable inventory movement ledger |
| `hospital_catalogues` | Per-hospital `public_token`, `custom_title`, and active/revoked flag |
| `catalogue_medicines` | Per-hospital medicine visibility and availability overrides |
| `medicine_price_history` | Audit log of `default`, `group`, `hospital`, and `cost` price changes |
| `audit_logs` | Audit trail for sensitive administrative operations |

**Key Database Functions & Triggers:**
- `handle_new_user()` — Auto-creates a `profiles` row on signup; promotes the **first user** to `owner_admin`.
- `resolve_medicine_price(p_hospital_id, p_medicine_id)` — Resolves `Individual > Group > Default`.
- `record_stock_movement(...)` — Row-locked (`FOR UPDATE`) atomic stock update + audit log.
- `get_public_catalogue(p_token)` — Returns safe public catalogue JSON for active QR tokens.

---

## 6. Application Routes

| Scope | Routes |
| :--- | :--- |
| **Auth** | `/login` |
| **Admin (Protected)** | `/dashboard`, `/medicines`, `/medicines/add`, `/medicines/[id]`, `/medicine-groups`, `/hospitals`, `/hospitals/add`, `/hospitals/[id]`, `/hospital-groups`, `/pricing`, `/inventory`, `/bulk-import`, `/qr-catalogues`, `/reports`, `/settings` |
| **Public (No Login)** | `/catalogue/[token]` |
| **Legal (Public)** | `/legal/terms`, `/legal/privacy-policy`, `/legal/disclaimer` |

---

## 7. Project Structure

```text
├── public/
│   └── brand/
│       ├── logo.png
│       └── logo-transparent.png
├── supabase/
│   ├── migrations/20261202000001_initial_schema.sql
│   └── seed.sql
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (admin)/              # Protected dashboard & management routes
│   │   ├── catalogue/[token]/    # Public hospital QR catalogue + dynamic OG tags
│   │   ├── legal/                # Terms of Service, Privacy Policy, Disclaimer
│   │   ├── api/                  # Admin user creation API
│   │   ├── icon.png              # Favicon
│   │   ├── apple-icon.png        # Apple touch icon
│   │   └── opengraph-image.tsx   # Social preview card
│   ├── components/
│   │   ├── layout/               # AdminShell (dynamic top navbar), BrandLogo, SiteFooter
│   │   ├── modules/              # Domain modules (Medicines, Hospitals, Pricing, QR, etc.)
│   │   └── ui/                   # Reusable UI primitives
│   ├── lib/
│   │   ├── supabase/             # Browser, Server (cached), and Admin clients
│   │   ├── validations/          # Zod schemas
│   │   ├── rate-limit.ts         # Upstash Redis + fallback IP rate limiter
│   │   └── utils.ts              # INR formatting, date helpers, token generator
│   ├── types/database.ts
│   └── proxy.ts                  # Session validation & route protection
├── vercel.json
├── .env.example
└── package.json
```

---

## 8. Local Development Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run [supabase/migrations/20261202000001_initial_schema.sql](supabase/migrations/20261202000001_initial_schema.sql) in your Supabase **SQL Editor**.
3. Copy `.env.example` to `.env.local` and add your Supabase keys:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-secret-or-service-role-key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
4. Create your first owner user in **Supabase → Authentication → Users** (check **Auto Confirm User**).
5. Run `npm run dev` and open [http://localhost:3000/login](http://localhost:3000/login).

---

## 9. Production Deployment (Supabase + Vercel)

1. **Supabase:**
   - Create a project in **Mumbai (`ap-south-1`)** *(or update [vercel.json](vercel.json) to match your Supabase region, e.g. `sin1` for Singapore)*.
   - Run [supabase/migrations/20261202000001_initial_schema.sql](supabase/migrations/20261202000001_initial_schema.sql) in **SQL Editor**.
   - Create the first owner account in **Authentication → Users** (check **Auto Confirm User**).
   - Set **Site URL** and **Redirect URLs** (`https://yourdomain.com/**`) under **Authentication → URL Configuration**.
2. **Vercel:**
   - Import the repository into Vercel.
   - Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL` under **Settings → Environment Variables**.
   - Attach your custom domain under **Settings → Domains** and redeploy.

---

## 10. Ownership, Legal & Maintenance

- **Data Controller:** Each subscribing medical agency owns and manages its own medicine records, Cost/Selling/MRP prices, hospital directory, and QR catalogue visibility.
- **Software Provider & Maintainer:** **[Pixel Sphere](https://github.com/PixelSphereApps)** (Founder: **Aditya Yadav**). Pixel Sphere provides and maintains the software platform only and bears zero liability for medicine pricing, regulatory/drug-license compliance, stock fulfillment, or commercial disputes.
- Full legal documents are published in-app at `/legal/terms`, `/legal/privacy-policy`, and `/legal/disclaimer`.
