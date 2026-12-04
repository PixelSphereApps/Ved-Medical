# Medicine Sphere by Pixel Sphere — Medical Distribution & QR Catalogue Platform

A production-ready B2B pharmaceutical distribution, tiered hospital pricing, and QR-based public rate-list platform developed by **[Pixel Sphere](https://github.com/PixelSphereApps)** (Founder: **Aditya Yadav**) for medical agencies and pharmaceutical distributors.

| Attribute | Details |
| :--- | :--- |
| **Product Name** | **Medicine Sphere** |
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
9. [Ownership, Terms & Legal Notice](#9-ownership-terms--legal-notice)

---

## 1. Why This System Was Built

Pharmaceutical distributors frequently supply the same medicines to multiple categories of buyers—Government Hospitals, Private Hospitals, Nursing Homes, and Clinics—at different negotiated rates. Traditional workflows rely on static PDFs or manual spreadsheets shared over WhatsApp, which creates three major operational problems:

1. **Outdated Price Lists:** Every time a distributor updates a rate, new PDFs must be regenerated and re-sent to every hospital.
2. **Confidentiality Risk:** Internal **Cost Price (CP)**, profit margins, and other hospitals' negotiated rates must never leak to buyers or unauthorized staff.
3. **Friction for Hospitals:** Busy hospital procurement teams should not have to install a mobile app or remember a username/password just to check current approved rates.

**Medicine Sphere by Pixel Sphere** solves these exact problems:

- Every hospital receives a **permanent, unique QR code** pointing to `/catalogue/[token]`.
- When scanned on any smartphone browser, it fetches the hospital's **live, approved Selling Price (SP) and MRP** directly from PostgreSQL—never exposing Cost Price (CP), stock status, or other hospitals' rates.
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

### Hospital & QR Catalogue Management
- Manage hospital profiles (`hospital_code`, group, contact person, address, city, PIN code, phone, email, and private internal notes).
- Create hospital groups inline while adding a hospital or via `/hospital-groups`.
- **QR Code Generator:** Download high-contrast **PNG** or printable **A4 PDF**, one-click **Copy URL**, **WhatsApp Share**, and instant **Revoke / Regenerate**.
- **Public Hospital QR Catalogue (`/catalogue/[token]`):** Zero-login, mobile-first web page with instant search, category filter, A–Z sorting, and Print Rate List button. Displays only **Selling Price (SP)**, **MRP**, category, strength, pack size, and manufacturer.

### Role-Based Access Control (`/settings`)
- **Owner / Admin (`owner_admin`):** Full system access, user creation, role assignment, and granular permission toggles.
- **Employee (`employee`):** Controlled by 8 granular permissions (`can_view_cost_price`, `can_manage_medicines`, `can_manage_stock`, `can_manage_hospitals`, `can_manage_pricing`, `can_manage_qr`, `can_import_bulk`, `can_view_reports`).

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
| **Hosting** | Vercel + Supabase |

---

## 4. System Architecture & Security Model

- **Zero Anonymous Table Access:** PostgreSQL Row Level Security (RLS) is enabled on all 12 tables. Anonymous (`anon`) users have **zero** direct access to any table.
- **Whitelisted Public RPC:** `/catalogue/[token]` calls `get_public_catalogue(p_token)` (`SECURITY DEFINER`), returning **only** safe public fields.
- **IP Rate Limiting:** Public catalogue requests are rate-limited per client IP in [rate-limit.ts](file:///Users/aditya/Development/Ved%20Medical%20Agency/src/lib/rate-limit.ts).
- **Server-Only Admin Client:** `SUPABASE_SERVICE_ROLE_KEY` is used strictly on the server inside `/api/admin/users`.

---

## 5. Database Schema Overview

Defined in [supabase/migrations/20261202000001_initial_schema.sql](file:///Users/aditya/Development/Ved%20Medical%20Agency/supabase/migrations/20261202000001_initial_schema.sql). All monetary columns use `NUMERIC(12, 2)`.

Tables: `profiles`, `medicine_groups`, `medicines`, `hospital_groups`, `hospitals`, `hospital_medicine_prices`, `hospital_group_medicine_prices`, `stock_movements`, `hospital_catalogues`, `catalogue_medicines`, `medicine_price_history`, `audit_logs`.

---

## 6. Application Routes

- **Admin (Protected):** `/login`, `/dashboard`, `/medicines`, `/medicines/add`, `/medicines/[id]`, `/medicine-groups`, `/hospitals`, `/hospitals/add`, `/hospitals/[id]`, `/hospital-groups`, `/pricing`, `/inventory`, `/bulk-import`, `/qr-catalogues`, `/reports`, `/settings`
- **Public (No Login):** `/catalogue/[token]`, `/legal/terms`, `/legal/privacy-policy`, `/legal/disclaimer`

---

## 7. Local Development Setup

### Option A: Quick Offline Local Demo Mode
```bash
npm install
```
Ensure `.env.local` has:
```env
LOCAL_DEMO_MODE=true
NEXT_PUBLIC_LOCAL_DEMO=true
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
Run `npm run dev` and open [http://localhost:3000/login](http://localhost:3000/login).

### Option B: Local Development with Supabase
1. Run [20261202000001_initial_schema.sql](file:///Users/aditya/Development/Ved%20Medical%20Agency/supabase/migrations/20261202000001_initial_schema.sql) in your Supabase SQL Editor.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL` to `.env.local` (without `LOCAL_DEMO_MODE`).
3. Run `npm run dev`.

---

## 8. Production Deployment (Supabase + Vercel + Custom Domain)

1. Create a Supabase project, run the migration SQL, and create the first owner user in **Authentication → Users**.
2. Push to GitHub and import into **Vercel**.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL` in **Vercel → Settings → Environment Variables**.
4. Connect your custom domain under **Settings → Domains** and redeploy.

---

## 9. Ownership, Terms & Legal Notice

- **Data Controller:** Each subscribing medical agency owns and manages its own medicine, pricing, stock, and hospital data.
- **Software Developer & Technical Maintainer:** **[Pixel Sphere](https://github.com/PixelSphereApps)** (Founder: **Aditya Yadav**). Pixel Sphere provides and maintains the software platform and bears no liability for medicine pricing, stock availability, or commercial transactions.
- Full legal pages are available at `/legal/terms`, `/legal/privacy-policy`, and `/legal/disclaimer`.
