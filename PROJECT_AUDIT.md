# 🔍 Project Audit — الحمد (Alhamd)

> **Date**: 2026-11-24  
> **Scope**: Full codebase analysis — `src/`, `prisma/`, `data/`, `public/`, `package.json`, `README.md`

---

## 1. Project Purpose & What Is Implemented

### Purpose
الحمد is an **Arabic-language e-commerce catalog & ordering site** for a cleaning-products shop in Mansoura, Egypt. Customers browse products, add them to a cart, fill out delivery details, and confirm the order via **WhatsApp** (no online payment). The admin manages products through a password-protected dashboard.

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 3 + CSS custom properties |
| Database | SQLite via Prisma 7 + better-sqlite3 adapter |
| Auth | Custom HMAC-SHA256 session tokens (no library) |
| Hosting target | Any persistent-disk server (Railway, Render, VPS) |

### Pages (App Router)

| Route | Type | Description |
|-------|------|-------------|
| `/` | Server | Home — hero, feature strip, category grid, featured products |
| `/products` | Server | Paginated catalog with search, category filter, sort |
| `/products/[slug]` | Server | Product detail — image, price, add-to-cart, WhatsApp inquiry, related products |
| `/contact` | Server | Phone, WhatsApp, address, working hours |
| `/cart` | Client | Cart with live product lookup, quantity edit, remove, total |
| `/checkout` | Client | Delivery form (name, phone, address, notes) + order summary |
| `/order/[code]` | Server | Order confirmation + WhatsApp deep-link to send order |
| `/admin/login` | Server + Client | Password login with config-safety gate |
| `/admin` | Server | Redirects to `/admin/products` |
| `/admin/products` | Server | Read-only product list (cards with image, price, badges) |
| `/admin/orders` | Server | **Placeholder** — "قريبًا" (Coming Soon) |
| `/admin/site` | Server | **Placeholder** — "قريبًا" (Coming Soon) |
| `/admin/logout` | Server | Clears session cookie, redirects |

### API Routes

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/orders` | POST | Create a new order (validated, rate-limited, honeypot) |
| `/api/cart/lookup` | POST | Bulk product lookup for cart/checkout enrichment |
| `/api/admin/login` | POST | Password check → set session cookie |
| `/api/admin/logout` | POST | Clear session cookie |
| `/api/admin/products/[id]` | PATCH | Toggle `isAvailable` / `isFeatured` |
| `/api/admin/products/[id]` | PUT | Full product update (name, slug, price, image, category) |
| `/api/admin/products/[id]` | DELETE | Delete product (blocked if has order items) |
| `/api/uploads/[...path]` | GET | Serve uploaded images with path-traversal guard + immutable cache |

### Components
`Header` (sticky, mobile hamburger, cart badge), `Footer` (contact, WhatsApp, hours), `ProductCard`, `AddToCartButton` (compact + full variants), `QuantityStepper`, `SortSelect`.

### Context
`CartContext` — client-side cart state persisted in `localStorage`, with hydration-safe pattern.

---

## 2. Prisma Models & Relations

```
Category  1──▶ n  Product  1──▶ n  OrderItem  n ◀──1  Order
```

| Model | Key Fields | Notes |
|-------|-----------|-------|
| **Category** | `id`, `name`, `slug` (unique), `sortOrder` | Simple lookup table |
| **Product** | `id`, `name`, `slug` (unique), `description`, `price` (piasters), `imagePath`, `categoryId` (FK), `isAvailable`, `isFeatured`, `createdAt` | Price stored as integer piasters (÷100 for display) |
| **Order** | `id`, `publicCode` (unique), `customerName`, `phone`, `address`, `notes`, `status` (enum), `total` (piasters), `createdAt` | Status enum: `NEW`, `CONFIRMED`, `DELIVERED`, `CANCELLED` |
| **OrderItem** | `id`, `orderId` (FK), `productId` (FK), `productName`, `unitPrice`, `quantity` | Denormalized `productName` + `unitPrice` for history |

### Seed Script

The seed script (`prisma/seed.ts`) is **well-structured and should work**:
- Uses `dotenv/config` for env vars
- Creates its own Prisma client with the better-sqlite3 adapter
- Clears all tables in correct FK order (OrderItem → Order → Product → Category)
- Seeds 5 categories and 12 products with realistic Arabic data
- Has a dedicated `tsconfig.seed.json` targeting ES2020/CommonJS

> [!NOTE]
> The seed script has its own Prisma client instantiation (separate from `src/lib/prisma.ts`), which is correct since it runs outside Next.js. The `tsconfig.seed.json` uses `moduleResolution: "bundler"` which may cause issues with `ts-node` in CommonJS mode — `"node"` or `"node16"` would be safer for a pure ts-node context.

---

## 3. Feature Completeness Assessment

### ✅ Complete

| Feature | Evidence |
|---------|----------|
| **Product catalog** | Paginated list, search, category filter, sort (newest, price ↑↓) |
| **Product detail page** | Image, description, price, availability, breadcrumb, related products, WhatsApp inquiry |
| **Shopping cart** | Client-side with localStorage, quantity stepper, live server validation, unavailable-product blocking |
| **Checkout flow** | Form with validation, honeypot anti-spam, server-side order creation in a transaction |
| **Order confirmation** | Shows order details + pre-filled WhatsApp message deep-link |
| **WhatsApp ordering** | Pre-built message with items, total, customer details, truncation handling |
| **Admin login/logout** | HMAC-SHA256 tokens, rate limiting, timing-safe comparison, CSRF origin check |
| **Admin product listing** | Read-only card grid with image, price, availability/featured badges |
| **Admin product CRUD API** | PATCH (toggle), PUT (full update with image), DELETE (with FK guard) |
| **Image upload** | Magic-byte validation (JPG/PNG/WebP), 2 MB limit, random filename, path-traversal guard |
| **Image serving** | Custom API route with path-traversal guard and immutable caching |
| **Contact page** | Phone, WhatsApp, address, working hours |
| **RTL/Arabic layout** | `dir="rtl"`, `lang="ar"`, Cairo font, Arabic strings file |

### ⚠️ Incomplete

| Feature | Status | Detail |
|---------|--------|--------|
| **Admin orders management** | Placeholder | Page exists but shows "قريبًا" (Coming Soon). No UI to view, filter, or update order status. |
| **Admin site settings** | Placeholder | Page exists but shows "قريبًا". No way to edit site name, phone, address etc. from the UI. |
| **Admin product create page** | **Missing** | The directory `src/app/admin/products/new/` exists but contains **no `page.tsx`** file. Creating products from the admin UI is impossible. |
| **Admin product edit page** | **Missing** | The directory `src/app/admin/products/[id]/edit/` exists but contains **no `page.tsx`** file. The PUT API exists but there is no UI to call it. |
| **Admin product create API** | **Missing** | There is no POST route at `/api/admin/products` for creating products. Only update/delete/toggle exist on `[id]`. |

### ❌ Not Implemented

| Feature | Notes |
|---------|-------|
| Customer accounts / registration | No user model, no auth for customers |
| Online payment integration | Relies entirely on WhatsApp confirmation |
| Order tracking for customers | No `/orders/track` page |
| Email notifications | No email integration |
| Product variants (size, color) | Single SKU per product |
| Reviews / ratings | Not present |
| Wishlist / favorites | Not present |
| Multi-language support | Arabic-only (no i18n framework) |
| Analytics / dashboards | No stats, charts, or metrics |

---

## 4. Feature Presence Checklist

| Feature | Present? | Notes |
|---------|----------|-------|
| **Cart** | ✅ Yes | Full client-side implementation with server validation |
| **Orders** | ✅ Partial | Order creation works; admin management is a placeholder |
| **Admin dashboard** | ✅ Partial | Login + product list; orders/site pages are stubs; product create/edit UI is missing |
| **Authentication** | ✅ Admin only | Custom HMAC-SHA256 session; no customer auth |
| **Search/filtering** | ✅ Yes | Text search + category filter + sort on `/products` |
| **Image upload** | ✅ Yes | Via admin API (PUT product); magic-byte + size validation |

---

## 5. SEO Analysis

| Aspect | Status | Detail |
|--------|--------|--------|
| **`<title>` / Metadata** | ✅ Good | Root layout sets default + template. Products page, product detail, contact, admin pages all have `metadata` exports. |
| **OpenGraph** | ⚠️ Partial | Only set on individual product pages (`openGraph.title`, `openGraph.description`). **Missing**: OG image, site-wide OG defaults, Twitter cards. |
| **`robots.txt`** | ✅ Present | Disallows `/admin/`, allows everything else. |
| **Sitemap** | ❌ Missing | No `sitemap.ts` or `sitemap.xml`. Search engines cannot discover product URLs. |
| **Image optimization** | ⚠️ Mixed | Uses `next/image` with `fill` and proper `sizes` attributes. However, images are served via a custom API route (`/api/uploads/...`) which **bypasses Next.js image optimization**. No `remotePatterns` or `images.domains` configured. |
| **Structured data (JSON-LD)** | ❌ Missing | No Product, Organization, or BreadcrumbList schema markup. |
| **Canonical URLs** | ❌ Missing | No canonical link tags. Paginated/filtered pages could cause duplicate content. |
| **`<meta description>`** | ✅ Set | Via Next.js `metadata.description` on key pages. |
| **Admin pages** | ✅ Protected | All admin pages set `robots: { index: false, follow: false }`. |

---

## 6. Arabic/RTL Support

| Aspect | Status | Detail |
|--------|--------|--------|
| **`dir="rtl"`** | ✅ | Set on `<html>` in both root and admin layouts. |
| **`lang="ar"`** | ✅ | Set on `<html>` in both layouts. |
| **Arabic font** | ✅ | Google Font **Cairo** loaded with `arabic` + `latin` subsets, applied via CSS variable `--font-cairo`. |
| **Centralized strings** | ✅ | All user-facing Arabic text in `src/lib/strings.ts` — excellent pattern. |
| **RTL-aware CSS** | ✅ | Uses logical properties (`start`, `end`) in some places (e.g., unavailable badge uses `start-2`). Most Tailwind utilities are direction-neutral. |
| **Currency (EGP)** | ⚠️ Partial | `formatPrice()` outputs `"25.00 جنيه"`. This works but uses **Western digits** and a simple string template. Not using `Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' })` which would render `٢٥٫٠٠ ج.م.` with Arabic numerals. Whether Western digits are preferred is a UX choice for the Egyptian market, but the format is non-standard. |
| **Phone number direction** | ✅ | Phone inputs and displays use `dir="ltr"` to prevent RTL digit reversal. |
| **Number formatting** | ⚠️ | Quantities and counts use Western digits (standard for Egyptian tech). No explicit locale formatting. |

---

## 7. Security

### ✅ Strong Points

| Area | Implementation |
|------|---------------|
| **Admin auth** | HMAC-SHA256 signed tokens; timing-safe comparison via `crypto.timingSafeEqual`; 8-hour expiry |
| **Password hashing comparison** | Both sides SHA-256 hashed before `timingSafeEqual` — prevents timing attacks |
| **CSRF protection** | Origin/Referer header validation on all admin POST/PUT/DELETE routes |
| **Login brute-force** | Rate limiter: 5 failed attempts per IP per 15 minutes; 400ms delay on failure |
| **Config safety gate** | Login page blocks access entirely if `ADMIN_PASSWORD` or `SESSION_SECRET` are weak/default |
| **Session cookie** | `httpOnly: true`, `sameSite: 'strict'`, `secure` in production, path `/` |
| **Image upload** | Magic-byte validation (not just MIME type), random filename (no client name), 2 MB limit, path-traversal guard |
| **File serving** | Resolved path must start with uploads directory; traversal returns 403 |
| **Order creation** | Honeypot field, rate limiting (5 orders per IP per 10 min), server-authoritative prices |
| **Input validation** | Thorough: name length, phone regex (Egyptian mobile), address length, notes length, quantity range, item count |
| **SQL injection** | Prisma ORM prevents it; no raw queries anywhere |
| **XSS** | React auto-escapes; no `dangerouslySetInnerHTML` usage found |

### ⚠️ Concerns

| Area | Issue | Severity |
|------|-------|----------|
| **`.env` file defaults** | `.env.example` contains `ADMIN_PASSWORD=your_strong_password_here` and a recognizable session secret. The config gate catches this, but if someone copies `.env.example` to `.env` without editing, the admin panel is locked — not vulnerable. | Low |
| **In-memory rate limiting** | Both login and order rate limiters use `Map` — lost on server restart, and not shared across multiple instances. | Medium |
| **No HTTPS enforcement** | No redirect from HTTP to HTTPS in the application code (relies on infra). | Low |
| **Admin API routes — no POST create** | The admin product create API doesn't exist yet, so this isn't an attack surface, but when added it must include the same `isAdmin` + `checkOrigin` checks. | Info |
| **Cart lookup API — no auth** | `/api/cart/lookup` accepts any array of product IDs and returns product data. This is by design (public catalog) but could be used for data scraping. No rate limit. | Low |
| **Order publicCode bias** | `CODE_CHARS[b % CODE_CHARS.length]` — 256 mod 55 = 36 remainder values, so 36 of 55 characters have ~1.85% probability and 19 have ~1.82%. Very minor bias, negligible for 10-char codes. | Negligible |

---

## 8. Performance & Mobile Responsiveness

### Performance

| Aspect | Status | Detail |
|--------|--------|--------|
| **Server Components** | ✅ | Home, products, product detail, contact, admin pages are all Server Components — minimal client JS. |
| **Client Components** | ✅ Minimal | Only Header (nav state), cart page, checkout, AddToCartButton, QuantityStepper, SortSelect, LoginForm, AdminNav, ClearCartOnLoad. |
| **`force-dynamic`** | ⚠️ | Most pages use `export const dynamic = 'force-dynamic'` — no static generation or ISR. Every page hit runs DB queries. Acceptable for a small-scale catalog but won't scale. |
| **Image serving** | ⚠️ | Custom `/api/uploads/...` route with `fs.readFileSync` — synchronous and blocks the event loop. `immutable` caching header is good. No image resizing or WebP conversion server-side. |
| **Font loading** | ✅ | Google Fonts with `display: 'swap'` — avoids FOIT. |
| **Bundle size** | ✅ | Minimal dependencies (no UI library, no auth library). Tiny client JS footprint. |
| **Database** | ⚠️ | SQLite is single-writer; fine for low traffic. `better-sqlite3` is synchronous, which is fast for reads but blocks Node event loop during writes. |
| **Prisma singleton** | ✅ | Properly cached in `globalThis` to avoid dev-mode connection exhaustion. |

### Mobile Responsiveness

| Aspect | Status |
|--------|--------|
| **Layout** | ✅ Responsive grid: 1 → 2 → 3 → 4 columns for product cards |
| **Header** | ✅ Hamburger menu on mobile, sticky navigation |
| **Typography** | ✅ Responsive text sizes (`text-4xl md:text-5xl`) |
| **Touch targets** | ✅ Large buttons (`py-3`, `py-4`), adequate spacing |
| **Cart/Checkout** | ✅ Single-column layout, full-width buttons |
| **Footer** | ✅ Stacks to single column on mobile |
| **Viewport meta** | ✅ Next.js sets it automatically |

---

## 9. TODOs, Dead Code, TypeScript/ESLint Issues

### Dead Code / Unused

| Item | Location | Issue |
|------|----------|-------|
| Empty directories | `src/app/admin/products/new/`, `src/app/admin/products/[id]/edit/` | Directories exist but contain no files — scaffolded but never implemented |
| `postcss.config.mjs` | Root | Standard Tailwind boilerplate; not dead but could be checked |
| `tsconfig.seed.json` `moduleResolution` | Root | Set to `"bundler"` which is unusual for ts-node/CommonJS |

### Implicit TODOs

| Feature | Evidence |
|---------|----------|
| Admin orders page | Shows "قريبًا" (Coming Soon) placeholder |
| Admin site settings page | Shows "قريبًا" (Coming Soon) placeholder |
| Admin product create page | Empty directory at `products/new/` |
| Admin product edit page | Empty directory at `products/[id]/edit/` |
| Admin product create API | No POST handler at `/api/admin/products/` |

### TypeScript Concerns

| Issue | File | Detail |
|-------|------|--------|
| `searchParams` type | `src/app/products/page.tsx` | Next.js 14 `searchParams` should be `Promise<...>` in some versions; the sync access pattern used may show warnings. |
| `params` type | Multiple `[slug]` and `[id]` pages | Same concern — `params` may need `await` in newer Next.js 14 patch versions. |
| Unused `eslint-disable` | `ClearCartOnLoad.tsx:15` | Legitimate disable for `react-hooks/exhaustive-deps` (intentional run-once). |

### ESLint

| Item | Detail |
|------|--------|
| Config | Extends `next/core-web-vitals` + `next/typescript` — solid defaults. |
| Known suppression | One `eslint-disable-next-line` in `ClearCartOnLoad.tsx` — justified. |

---

## 10. Prioritized Missing Items

### 🔴 Critical (Blocking core functionality)

| # | Item | Why |
|---|------|-----|
| 1 | **Admin product create page + API** | Admin cannot add new products at all. The edit directories exist but are empty; no POST API route exists. The seed script is the only way to populate products. |
| 2 | **Admin product edit page** | The PUT API exists but there is no UI to invoke it. Admin can only toggle availability/featured via API, but cannot change name, price, description, or image from any UI. |
| 3 | **Admin orders management** | Orders are created but admin has no way to view, search, or change order status (CONFIRMED, DELIVERED, CANCELLED). Currently a "Coming Soon" stub. |

### 🟠 Important (Significantly impacts usability or quality)

| # | Item | Why |
|---|------|-----|
| 4 | **Sitemap generation** | No `sitemap.ts` — search engines won't discover product pages efficiently. Critical for SEO. |
| 5 | **OpenGraph images** | Only title/description set on product pages; no OG image. Social sharing looks poor. |
| 6 | **Structured data (JSON-LD)** | No Product, Organization, or BreadcrumbList schema. Missed rich snippet opportunities. |
| 7 | **Image optimization pipeline** | Images bypass `next/image` optimization (served via custom API). No resizing, no WebP conversion, no lazy loading optimization for uploaded images. |
| 8 | **Admin "Add Product" button** | Product list page has no link/button to navigate to a create form — even once the page is built. |
| 9 | **Admin "Edit" links per product** | Product cards in admin have no edit/delete action buttons in the UI. |
| 10 | **Error handling on the cart lookup** | Cart page `.catch(() => {})` silently swallows errors — user sees stale data with no feedback. |
| 11 | **`formatPrice` locale awareness** | Uses `toFixed(2)` with Western digits + `" جنيه"`. Should use `Intl.NumberFormat` or at least standardize for the Egyptian market (EGP symbol `ج.م.`). |
| 12 | **Rate limiter durability** | In-memory `Map` resets on deploy/restart. Consider SQLite-backed or Redis-backed limiting for production. |
| 13 | **Category CRUD in admin** | Categories can only be added via seed script or Prisma Studio. No admin UI to manage them. |
| 14 | **`tsconfig.seed.json` moduleResolution** | `"bundler"` is incorrect for ts-node CommonJS — should be `"node"` or `"node16"`. May cause import resolution failures. |

### 🟢 Nice-to-Have (Polish, DX, future growth)

| # | Item | Why |
|---|------|-----|
| 15 | **Global 404 page** | No custom `not-found.tsx` at the app root — Next.js shows its default. |
| 16 | **Global error page** | No `error.tsx` or `global-error.tsx` for runtime crashes. |
| 17 | **Loading states** | No `loading.tsx` files for Server Component streaming. |
| 18 | **Canonical URLs** | Prevents duplicate content from paginated/filtered pages. |
| 19 | **WhatsApp number validation** | `WHATSAPP_NUMBER` env var is used directly in URLs with no format validation. |
| 20 | **Favicon variants** | Only `favicon.ico` present. Missing `apple-touch-icon`, `manifest.json` for PWA. |
| 21 | **Customer order lookup** | No page for customers to look up an existing order by code. |
| 22 | **Admin dashboard stats** | No overview metrics (total orders today, revenue, top products). |
| 23 | **Image upload on product create** | The upload infrastructure exists (via PUT) but needs to be wired into a create form. |
| 24 | **Product stock / inventory** | Only boolean `isAvailable` — no quantity tracking. |
| 25 | **Tests** | No test files, no test framework configured. |
| 26 | **CI/CD** | No GitHub Actions, Dockerfile, or deployment scripts. |
| 27 | **Accessibility audit** | Good basics (aria-labels, roles, `aria-live`), but no comprehensive audit. |
| 28 | **Dark mode** | Not implemented — all colors are light-theme only. |
| 29 | **Admin pagination** | Product list loads all products at once — will slow down with hundreds of items. |
| 30 | **Search case sensitivity** | SQLite `contains` is case-sensitive by default; Arabic search may miss matches. |

---

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Client
        A["Browser (Arabic RTL)"]
        B["CartContext (localStorage)"]
    end

    subgraph "Next.js App Router"
        C["Server Components"]
        D["Client Components"]
        E["API Routes"]
    end

    subgraph Data
        F["SQLite (data/alhamd.db)"]
        G["File System (data/uploads/)"]
    end

    A --> C
    A --> D
    D --> B
    D --> E
    C --> F
    E --> F
    E --> G
    C -->|"next/image"| A
    E -->|"/api/uploads/*"| A
```

---

## Summary

The project is a **solid, well-architected MVP** for a small cleaning-products catalog with WhatsApp-based ordering. The code quality is high: strong typing, centralized strings, proper security (HMAC auth, CSRF, rate limiting, upload validation), and clean component structure.

**The critical gap is the admin product management UI** — the API backend for CRUD exists but the frontend pages were scaffolded (empty directories) and never built. Without them, the admin can only view products (not create, edit, or delete them through the UI), and cannot manage orders at all. Addressing items 1–3 in the priority list would make this a fully functional production application.
