# Ved Medical Agency — Medical Distribution & QR Catalogue Management System

A production-ready B2B pharmaceutical distribution, tiered hospital pricing, and QR-based public rate-list platform built for **Ved Medical Agency** (Bhadohi, Uttar Pradesh – 221409, India).

| Attribute | Details |
| :--- | :--- |
| **Client Business** | **Ved Medical Agency** — Bhadohi, Uttar Pradesh – 221409, India |
| **Contact Phone** | `+91 9696485947` |
| **Commissioned By** | **Ved Prakash Maurya** |
| **Developed & Maintained By** | **[Pixel Sphere](https://github.com/PixelSphereApps)** (Founder: **Aditya Yadav**) |
| **Primary Stack** | Next.js 16 (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + RLS), Vercel |

---

## Table of Contents

1. [Why This System Was Built](#1-why-this-system-was-built)
2. [Key Features & Capabilities](#2-key-features--capabilities)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture & Security Model](#4-system-architecture--security-model)
5. [Database Schema Overview](#5-database-schema-overview)
6. [Application Routes](#6-application-routes)
7. [Local Development Setup](#7-local-development-setup)
8. [Production Deployment (Supabase + Vercel + Custom Domain)](#8-production-deployment-supabase--vercel--custom-domain)
9. [Project Structure](#9-project-structure)
10. [Ownership, Terms & Legal Notice](#10-ownership-terms--legal-notice)

---

## 1. Why This System Was Built

Pharmaceutical distributors frequently supply the same medicines to multiple categories of buyers—Government Hospitals, Private Hospitals, Nursing Homes, and Clinics—at different negotiated rates. Traditional workflows rely on static PDFs or manual spreadsheets shared over WhatsApp, which creates three major operational problems:

1. **Outdated Price Lists:** Every time a manufacturer or distributor updates a rate, new PDFs must be regenerated and re-sent to every hospital.
2. **Confidentiality Risk:** Internal **Cost Price (CP)**, profit margins, and other hospitals' negotiated rates must never leak to buyers or unauthorized staff.
3. **Friction for Hospitals:** Busy hospital procurement teams should not have to install a mobile app or remember a username/password just to check current approved rates.

**Ved Medical Agency** commissioned **Pixel Sphere** (founded by **Aditya Yadav**) on the special request of **Ved Prakash Maurya** to solve these exact problems with a single, fast web platform:

- Every hospital receives a **permanent, unique QR code** pointing to `/catalogue/[token]`.
- When scanned on any smartphone browser, it fetches the hospital's **live, approved Selling Price (SP) and MRP** directly from PostgreSQL—never exposing Cost Price (CP), internal stock counts, or other hospitals' rates.
- Updating a price in the admin dashboard updates all affected hospital QR catalogues **immediately**, without changing or reprinting any QR code.

---

## 2. Key Features & Capabilities

### Medicine & Price Management (`CP / SP / MRP`)
- Maintain **Cost Price (CP)**, **Default Selling Price (SP)**, **MRP**, SKU/code, category, pack size, unit, generic name, manufacturer, HSN code, and GST rate.
- **Quick Add / Quick Edit Modal** directly on `/medicines` for rapid entry without page reloads, plus inline category creation.
- **Cost Price Isolation:** Only the Owner/Admin or staff explicitly granted `can_view_cost_price` can view or query `cost_price` and margins; server-side queries omit `cost_price` entirely for standard staff.
- **Bulk Import:** Downloadable `.xlsx` template with row-level validation, duplicate SKU detection, and preview before importing `.xlsx` or `.csv` files.

### 3-Tier Hospital Pricing Engine
Supports automatic price resolution with strict precedence:
1. **Individual Hospital Price** *(highest priority)*
2. **Hospital Group Price** *(e.g., Government Hospitals, Private Hospitals)*
3. **Default Selling Price** *(fallback)*

Also supports optional `effective_from` / `effective_to` dates, bulk percentage adjustments, and an immutable `medicine_price_history` audit trail.

### Hospital & QR Catalogue Management
- Manage hospital profiles (`hospital_code`, group, contact person, address, city, PIN code, phone, email, and private internal notes).
- Create hospital groups inline while adding a hospital or via `/hospital-groups`.
- **QR Code Generator:**
  - Auto-generates an unguessable public token (`vma_...`) when a hospital catalogue is activated.
  - Download as high-contrast **PNG** or printable **A4 PDF** (branded for Ved Medical Agency).
  - One-click **Copy URL** and **WhatsApp Share**.
  - **Revoke / Deactivate** or **Regenerate** a QR token at any time (immediately invalidating the old QR link).
- **Per-Hospital Catalogue Controls:** Hide or show specific medicines for individual hospitals and set custom catalogue titles.

### Public Hospital QR Catalogue (`/catalogue/[token]`)
- **Zero-login, mobile-first** web page optimized for smartphone screens.
- Displays **Ved Medical Agency** branding, Bhadohi location, hospital name, custom catalogue title, and last updated timestamp.
- Instant client-side **search**, **category filter**, **A–Z / Z–A sorting**, and a **Print Rate List** button.
- Displays only **Selling Price (SP)**, **MRP**, category, strength, pack size, and manufacturer—**stock status, Cost Price (CP), and internal notes are never shown**.
- Includes clickable agency phone (`+91 9696485947`) and mandatory pricing confirmation disclaimer.

### Role-Based Access Control (`/settings`)
- **Owner / Admin (`owner_admin`):** Full system access, user creation, role assignment, and granular permission toggles.
- **Employee (`employee`):** Controlled by 8 granular permissions (`can_view_cost_price`, `can_manage_medicines`, `can_manage_stock`, `can_manage_hospitals`, `can_manage_pricing`, `can_manage_qr`, `can_import_bulk`, `can_view_reports`).

### Additional Built-In Modules
- **Inventory Tracking (`/inventory`):** Concurrency-safe stock movements (`opening`, `purchase`, `adjustment_in`, `adjustment_out`, `damaged`, `expired`, `sold`) via `record_stock_movement` PostgreSQL RPC.
- **Reports (`/reports`):** Exportable Excel (`.xlsx`) and CSV reports for medicines, low/out-of-stock items, hospitals, active QR catalogues, hospital prices, and price history.

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack, TypeScript) |
| **Styling & UI** | Tailwind CSS v4, custom shadcn-style primitives, Lucide React icons |
| **Database & Auth** | Supabase (PostgreSQL, Supabase Auth, Row Level Security, RPCs) |
| **Validation** | Zod |
| **QR & PDF** | `qrcode` (PNG/DataURL), `jspdf` (printable A4 QR sheets) |
| **Excel / CSV** | `exceljs` |
| **Charts & Dates** | `recharts`, `date-fns` |
| **Hosting** | Vercel (App + Serverless Functions) + Supabase (Managed PostgreSQL) |

---

## 4. System Architecture & Security Model

- **Zero Anonymous Table Access:** PostgreSQL Row Level Security (RLS) is enabled on all 12 tables. Anonymous (`anon`) users have **zero** direct `SELECT`, `INSERT`, `UPDATE`, or `DELETE` access to any table.
- **Whitelisted Public RPC:** `/catalogue/[token]` calls the `SECURITY DEFINER` PostgreSQL function `get_public_catalogue(p_token)`, which verifies that both the hospital and its catalogue are active and returns **only** safe public fields.
- **IP Rate Limiting:** Public catalogue requests are rate-limited per client IP in [rate-limit.ts](file:///Users/aditya/Development/Ved%20Medical%20Agency/src/lib/rate-limit.ts).
- **Server-Only Admin Client:** `SUPABASE_SERVICE_ROLE_KEY` is used strictly on the server inside `/api/admin/users` ([admin.ts](file:///Users/aditya/Development/Ved%20Medical%20Agency/src/lib/supabase/admin.ts)) after verifying `profile.role === 'owner_admin'`.
- **Fast Request Pipeline:**
  - `src/middleware.ts` validates session cookies locally via `getSession()` (avoiding redundant auth round-trips on every click).
  - `getCurrentStaffProfile()` in [server.ts](file:///Users/aditya/Development/Ved%20Medical%20Agency/src/lib/supabase/server.ts) uses `React.cache()` so layouts and pages share one profile query per request.
  - [vercel.json](file:///Users/aditya/Development/Ved%20Medical%20Agency/vercel.json) pins serverless execution to a single region (`bom1` / Mumbai) to minimize database latency.

---

## 5. Database Schema Overview

Defined in [supabase/migrations/20261202000001_initial_schema.sql](file:///Users/aditya/Development/Ved%20Medical%20Agency/supabase/migrations/20261202000001_initial_schema.sql). All monetary columns use `NUMERIC(12, 2)`.

| Table | Purpose |
| :--- | :--- |
| `profiles` | Staff accounts, `role` (`owner_admin` / `employee`), and JSONB `permissions` |
| `medicine_groups` | Custom medicine categories with optional `parent_group_id` |
| `medicines` | Master product catalogue (`sku`, `cost_price`, `default_selling_price`, `mrp`, stock thresholds) |
| `hospital_groups` | Custom hospital tiers (e.g., Private, Government) |
| `hospitals` | Hospital directory (`hospital_code`, contact info, private `notes`) |
| `hospital_medicine_prices` | Individual hospital price overrides with optional effective dates |
| `hospital_group_medicine_prices` | Hospital-group-level pricing rules with optional effective dates |
| `stock_movements` | Immutable inventory movement ledger |
| `hospital_catalogues` | Per-hospital `public_token`, `custom_title`, and active/revoked status |
| `catalogue_medicines` | Per-hospital medicine visibility and availability overrides |
| `medicine_price_history` | Historical log of `default`, `group`, `hospital`, and `cost` price changes |
| `audit_logs` | Audit trail for sensitive administrative operations |

**Key PostgreSQL Functions & Triggers:**
- `handle_new_user()` — Automatically creates a `profiles` row on signup and promotes the **very first user** to `owner_admin`.
- `resolve_medicine_price(p_hospital_id, p_medicine_id)` — Resolves `Individual > Group > Default` pricing.
- `record_stock_movement(...)` — Atomically locks the medicine row (`FOR UPDATE`), prevents negative stock, records the movement, and logs to `audit_logs`.
- `get_public_catalogue(p_token)` — Returns whitelisted public catalogue JSON for active QR tokens.

---

## 6. Application Routes

### Admin & Staff Routes (Protected)
| Route | Description |
| :--- | :--- |
| `/login` | Staff & Owner authentication portal |
| `/dashboard` | Overview of active medicines (CP/SP/MRP) and hospital QR catalogues |
| `/medicines` | Medicine master list with search, category filter, and Quick Add/Edit modal |
| `/medicines/add` | Full medicine creation form |
| `/medicines/[id]` | Full medicine editor, price history, and stock movement history |
| `/medicine-groups` | Manage medicine categories and subcategories |
| `/hospitals` | Hospital directory with search, group filter, and archive/restore |
| `/hospitals/add` | Register a new hospital (with inline group creation and auto-QR provisioning) |
| `/hospitals/[id]` | Hospital profile, QR controls, and per-medicine visibility overrides |
| `/hospital-groups` | Manage hospital groups |
| `/pricing` | 3-tier pricing matrix (`Hospital > Group > Default`) and bulk % updates |
| `/inventory` | Record stock movements and view low/out-of-stock alerts |
| `/bulk-import` | Download `.xlsx` template, preview/validate, and bulk import medicines |
| `/qr-catalogues` | Generate, preview, download (PNG/PDF), share (WhatsApp), or revoke QRs |
| `/reports` | Exportable Excel/CSV operational reports |
| `/settings` | Owner-only staff account creation and permission management |

### Public & Legal Routes (No Login Required)
| Route | Description |
| :--- | :--- |
| `/catalogue/[token]` | Public mobile-first hospital medicine rate list |
| `/legal/terms` | Terms of Service & Platform Ownership |
| `/legal/privacy-policy` | Privacy Policy & Data Isolation |
| `/legal/disclaimer` | Pricing, Medical & Software Maintainer Disclaimer |

---

## 7. Local Development Setup

### Prerequisites
- Node.js `20+` and `npm`

### Option A: Quick Offline Local Demo Mode (No Supabase Required)
A file-backed JSON store (`.local-db.json`, gitignored) is included for local testing:

```bash
npm install
```

Create `.env.local`:
```env
LOCAL_DEMO_MODE=true
NEXT_PUBLIC_LOCAL_DEMO=true
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Run the dev server:
```bash
npm run dev
```
Open [http://localhost:3000/login](http://localhost:3000/login) and use the one-click **Enter as Owner** or **Enter as Staff** demo buttons.

### Option B: Local Development with Supabase
1. Create a Supabase project and run [20261202000001_initial_schema.sql](file:///Users/aditya/Development/Ved%20Medical%20Agency/supabase/migrations/20261202000001_initial_schema.sql) in the SQL Editor *(and optionally [seed.sql](file:///Users/aditya/Development/Ved%20Medical%20Agency/supabase/seed.sql))*.
2. Copy `.env.example` to `.env.local` and fill in your Supabase keys (do **not** set `LOCAL_DEMO_MODE`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-secret-or-service-role-key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
3. Run `npm run dev`.

---

## 8. Production Deployment (Supabase + Vercel + Custom Domain)

1. **Supabase Setup:**
   - Create a project in **Mumbai (`ap-south-1`)** *(note: keep [vercel.json](file:///Users/aditya/Development/Ved%20Medical%20Agency/vercel.json) aligned with your Supabase region—`bom1` for Mumbai, `sin1` for Singapore)*.
   - Run [20261202000001_initial_schema.sql](file:///Users/aditya/Development/Ved%20Medical%20Agency/supabase/migrations/20261202000001_initial_schema.sql) in **SQL Editor**.
   - Create the Owner user in **Authentication → Users** (check **Auto Confirm User**).
   - Under **Authentication → URL Configuration**, set **Site URL** and **Redirect URLs** (`https://yourdomain.com/**`).

2. **Vercel Deployment:**
   - Import the GitHub repository into Vercel.
   - Add the 4 environment variables in **Settings → Environment Variables**:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `NEXT_PUBLIC_APP_URL`
   - Connect your custom domain under **Settings → Domains** and redeploy.

---

## 9. Project Structure

```text
├── public/
├── supabase/
│   ├── migrations/20261202000001_initial_schema.sql
│   └── seed.sql
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (admin)/          # Dashboard, Medicines, Hospitals, Pricing, QR, Reports, Settings
│   │   ├── catalogue/[token]/# Public hospital QR catalogue + dynamic OG metadata
│   │   ├── legal/            # Terms, Privacy Policy, Disclaimer
│   │   ├── api/              # Admin user management & local demo adapter
│   │   ├── icon.svg          # Custom SVG favicon
│   │   ├── apple-icon.tsx    # Apple touch icon
│   │   └── opengraph-image.tsx
│   ├── components/
│   │   ├── layout/           # AdminShell, BrandLogo, SiteFooter
│   │   ├── modules/          # Domain modules (Medicines, Hospitals, Pricing, QR, etc.)
│   │   └── ui/               # Reusable UI primitives
│   ├── lib/
│   │   ├── supabase/         # Browser, Server (cached), and Admin clients
│   │   ├── validations/      # Zod schemas
│   │   ├── local-db.ts       # Local dev JSON database & RPCs
│   │   ├── rate-limit.ts     # Public endpoint IP rate limiter
│   │   └── utils.ts          # INR formatting, date helpers, token generator
│   ├── types/database.ts
│   └── middleware.ts         # Session check & route protection
├── vercel.json
├── .env.example
└── package.json
```

---

## 10. Ownership, Terms & Legal Notice

- **Data Controller & Content Owner:** **Ved Medical Agency** (Bhadohi, Uttar Pradesh – 221409, India, `+91 9696485947`). All medicine details, purchase prices, selling prices, MRP values, stock levels, hospital records, and QR catalogue visibility are entered, verified, and managed solely by Ved Medical Agency.
- **Software Developer & Technical Maintainer:** **[Pixel Sphere](https://github.com/PixelSphereApps)**, founded by **Aditya Yadav**. Pixel Sphere built this platform specially for Ved Medical Agency on the request of **Ved Prakash Maurya** and provides technical maintenance only. Pixel Sphere bears no responsibility or liability for pricing accuracy, stock availability, pharmaceutical regulatory compliance, or commercial transactions.
- Full legal documents are available in-app at `/legal/terms`, `/legal/privacy-policy`, and `/legal/disclaimer`.
