# SpicyyFood Design Architecture, Pages & Role Blueprint

> Master execution roadmap lives in `master_redesign_plan.md`. This document captures the current target design system, space-density rules, page map, and roles.

---

## 1. Visual System ("Chalk & Roasted Tomato" / "Carbon Bistro")

### 60-30-10 Color Tokens (`src/styles/tokens.css`)
- **Light Theme (Chalk & Roasted Tomato)**:
  - **60% Canvas**: `--sf-bg: #f8f5ef`
  - **30% Surface & Hairlines**: `--sf-surface: #ffffff`, `--sf-surface-muted: #ede7dc`, `--sf-border: rgba(31, 27, 24, 0.11)`
  - **10% Accent & Brass**: `--sf-accent: #b8381f`, `--sf-accent-hover: #9b2c17`, `--sf-gold: #9a6b16`, `--sf-text: #1f1b18`, `--sf-text-muted: #645c54`
  - **Semantic Status Pairs** (all defined in Light & Dark): `--sf-veg`/`--sf-success`, `--sf-success-soft`, `--sf-warning`, `--sf-warning-soft`, `--sf-danger`, `--sf-danger-soft`, `--sf-info`, `--sf-info-soft`
- **Dark Theme (Carbon Bistro)**:
  - **60% Canvas**: `--sf-bg: #111110`
  - **30% Surface & Hairlines**: `--sf-surface: #1b1a18`, `--sf-surface-muted: #252320`, `--sf-border: rgba(243, 241, 236, 0.1)`
  - **10% Accent & Gold**: `--sf-accent: #e25536`, `--sf-accent-text: #ff8e75`, `--sf-gold: #e0b354`, `--sf-text: #f3f1ec`, `--sf-text-muted: #a09b93`

### Typography & Density Rules
- **Display**: `Bricolage Grotesque` (`500`, `600`, `700`, `-0.03em` tracking) on headings, prices, brand wordmark.
- **UI & Body**: `Figtree` (`400`, `500`, `600`, `700`) with `font-variant-numeric: tabular-nums` on every price, quantity, counter, order ID, table number, and KPI.
- **Compact Space Discipline**: Minimal padding (`12px` mobile / `20px` desktop gutters; `52px` mobile header; `54px` mobile bottom nav; single-border flat surfaces, zero double-boxing; zero text overlays on food photos).
- **Screen 1 Mandate (`360×800`)**: Slim welcome/status/search bar + category chip rail + filter pills + Row 1 of real 2-column food cards with `+ Add` buttons ALL visible above the fold.

### Motion Rules (`src/styles/Motion3D.css`)
- **Zero hover tilt wobble** across cards; selective static architectural offset (`.sf-depth-frame`) at rest only.
- **Curves & Timing**: `--sf-ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, UI transitions `<= 220ms`, `:active { transform: scale(0.97); }`.
- **Pointer & A11y Gating**: Hover transforms strictly inside `@media (hover: hover) and (pointer: fine)`; `@media (prefers-reduced-motion: reduce)` honored everywhere.

---

## 2. Page Map

| Page | Route | Layout & Look | Primary Action & Click Target |
|---|---|---|---|
| **Home** | `/` | Slim welcome/status strip with avatar, single category story rail, filter pills, 2-col mobile / 4-col desktop dish grid, compact specials rail, compact trust strip, slim footer | 1-tap category filter, 1-tap `+ Add` on Screen 1, 1-tap Quick View |
| **Quick Bag Drawer** | Global slide-over | Live qty steppers, Dine-In/Takeaway + `T1–T8`/pickup chips, payment chips, kitchen note | 2-tap Express Checkout from anywhere (zero `/cart` -> `/checkout` detour) |
| **Category** | `/category/:categoryId` | Compact header, Veg/Non-Veg/Spicy pills, inline search, sort dropdown | Filter & sort category dishes with unified `BestSellingCard` |
| **Search** | `/search` | Compact search bar, craving chips, Diet/Price pills | Instant filtering + 1-tap header search Quick View |
| **Favorites** | `/favorites` | Clean gallery using `BestSellingCard` (preserves dietary/spice/stock flags) | Bookmark locally & add directly to bag |
| **Cart / Checkout** | `/cart`, `/checkout` | Compact horizontal bag rows; 2-column checkout with table QR prefill & saved payment shortcuts | Fallback full-page bag & checkout |
| **Orders / Notifications** | `/orders`, `/notifications` | Compact status filter tabs (`All`, `Active`, `Served`, `Canceled`), live 15s polling (paused when hidden), unified `Placed -> Preparing -> Ready -> Served` tracker | 1-click Reorder to QuickBagDrawer, cancel `pending`, synced read state |
| **Auth** | `/login`, `/register` | Compact 2-column split hospitality card | Honors `?redirect=/...` + auto-syncs Guest Bag to server cart |
| **Account / Payments / Settings** | `/account`, `/payment`, `/settings` | Compact profile header with skeleton loader, tokenized forms | Profile/password, validated saved methods, theme & currency |
| **Admin Command Center** | `/admin/*` | Persistent top tab bar (`Overview · Orders · Menu · Categories · Users · Inquiries`) + compact KPIs + live Pending Orders quick-accept strip | 1-click tab switching, 1-click `Accept -> Ready -> Served`, 1-click Stock toggle, Enter-to-submit modals |

---

## 3. Roles Matrix

1. **Guest Diner (`?table=N` QR ready)**: Browse catalog, filter, save favorites, build Guest Bag (`sf_guest_cart`), open Express Checkout drawer (`?redirect=/checkout` preserved across Login/Register).
2. **Authenticated Customer**: Auto-synced MongoDB cart, 2-tap Express Checkout, live order status tracking, cancel `pending`, 1-click Reorder, synced notifications, profile/password management.
3. **Kitchen & Restaurant Admin**: 1-click persistent tabs across `/admin` (KPIs + live pending queue), `/admin/orders`, `/admin/items` (stock toggle + image preview), `/admin/categories`, `/admin/users`, and `/admin/inquiries` (live inbox).
