# SpicyyFood Design Architecture, Pages & Role Blueprint

---

## 1. Visual Rules ("Earthy Opulence & Mood Mode")

### 60-30-10 Color System (`src/styles/tokens.css`)
- **Light Theme (Warm Ivory Linen)**:
  - **60% Canvas**: `--sf-bg: #fbf8f3`, `--sf-bg-subtle: #f3ece1`
  - **30% Surface & Borders**: `--sf-surface: #ffffff`, `--sf-surface-elevated: #fffdf9`, `--sf-border: #e6dac8`
  - **10% Brand Ember & Saffron Gold**: `--sf-accent: #c83e0b`, `--sf-accent-hover: #a63106`, `--sf-gold: #c98a12`, `--sf-text: #1e1714`
- **Dark Theme (Obsidian Hearth & Champagne Gold)**:
  - **60% Canvas**: `--sf-bg: #0f0e0d`, `--sf-bg-subtle: #161412`
  - **30% Surface & Borders**: `--sf-surface: #1a1816`, `--sf-surface-elevated: #231f1c`, `--sf-border: rgba(229, 197, 136, 0.16)`
  - **10% Brand Ember & Champagne Gold**: `--sf-accent: #e8591c`, `--sf-gold: #e5c588`, `--sf-text: #f4f1ea` (warm alabaster; never harsh `#ffffff`)
  - `<meta name="theme-color">` and `color-scheme` sync live on toggle (`PreferencesContext.jsx`).

### Typography & Browser Surfaces (`src/index.css`)
- **Display**: `Playfair Display` on `h1`, `h2`, price numerals, brand wordmark.
- **UI & Body**: `Plus Jakarta Sans` with `font-variant-numeric: tabular-nums` on every price, counter, order ID, and phone number.
- Styled `::selection`, themed scrollbars, `:focus-visible` outlines, and `min-height: 44px` touch ergonomics.

### Motion Rules (Emil Kowalski Standards — `src/styles/Motion3D.css`)
- **Custom curves**: `--sf-ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--sf-ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
- **Sub-300ms UI budget**: Interactive transitions stay `<= 280ms`, zero `ease-in`, zero `scale(0)` entrances, zero `transition: all`.
- **Zero React Re-Renders per Frame**: `Tilt3DCard.jsx` and `ScrollProgressBar.jsx` mutate DOM `style.transform` via `requestAnimationFrame` instead of calling React `setState`.
- **Pointer & A11y Gating**: Hover transforms gated inside `@media (hover: hover) and (pointer: fine)`; `@media (prefers-reduced-motion: reduce)` keeps opacity fades and stops movement.

---

## 2. Page Map (What Each Page Looks Like & Does)

| Page | Route | Layout & Look | Primary Action & Behavior |
|---|---|---|---|
| **Home** | `/` | Bento hero with live clock status dot, founder showcase, 3D dish chip; swipeable story rail; shimmer loaders; menu explorer | 1-tap category switch, inline search + Diet/Spicy/Price filters, 1-click Quick View & Bag stepper |
| **Category** | `/category/:categoryId` | Cover hero banner, Veg/Non-Veg/Spicy filter pills, search input, sort dropdown | Filter & sort category dishes with unified `BestSellingCard` + Quick View |
| **Search** | `/search` | On-page search bar, popular craving tags, Diet/Price pills | Instant filtering + 1-click search-dropdown Quick View (`Header.jsx`) |
| **Favorites** | `/favorites` | Tokenized card gallery with saved count & header CTA | Bookmark/unbookmark dishes locally & add directly to cart |
| **Cart** | `/cart` | Guest/Member bag header, dish cards with thumbnails & quantity steppers, Clear Cart & subtotal bar | Adjust qty, remove items, clear bag; Guests add freely & transition to Login -> Checkout |
| **Checkout** | `/checkout` | 2-column grid (Thumbnail item summary + complimentary breakdown left; Dine-In/Takeaway + `T1–T8`/pickup chips + Kitchen Notes + Saved Payment pills + 4 payment tiles right) | Pre-fills user info & QR `?table=N`, validates upcoming pickup time, places order & triggers celebration banner |
| **Orders** | `/orders` | Status filter tabs (`All`, `Active`, `Served`, `Canceled`), live 15s auto-poll, 4-step kitchen tracker, dish thumbnails, kitchen note box | Cancel `pending` orders, 1-click Reorder to Checkout, watch live kitchen prep |
| **Notifications** | `/notifications` | Tokenized notification list with semantic icon wells & status pills | Live order state feed + persistent "Mark All Read" tracking |
| **Auth (`/login`, `/register`)** | `/login`, `/register` | Editorial 2-column split hospitality card (dark hearth brand panel + perks left; form right) | Sign in / Register with automatic Guest Bag -> Server Cart sync and `from` redirect; admin signup hidden behind `?admin=1` |
| **Account, Payments, Settings** | `/account`, `/payment`, `/settings` | Diner avatar header card with quick links + clean tokenized forms/tiles | Update profile/password, save quick UPI/cards linked to Checkout, toggle dark mode & currency (`INR`/`USD`/`EUR`) |
| **About, Contact, Help, Legal, 404** | `/about`, `/contact`, `/help`, `/legal`, `*` | Framed 3D photography, prefilled contact form, searchable FAQ accordion, tokenized 404 recovery | Learn story, submit inquiries (routed to Admin Inbox), browse help, recover gracefully |

---

## 3. Roles & Execution Matrix

1. **Guest Diner (Unauthenticated + Table QR `?table=N`)**:
   - Browse full 202-item catalog (Cloudinary-optimized responsive WebP/AVIF), search with 1-click Quick View, filter Veg/Non-Veg/Spicy, bookmark favorites, build a full **Guest Bag** (`localStorage: sf_guest_cart`) with zero forced login interruption, and scan table QR URLs (`/?table=4`) to pre-set Dine-In Table `#4`.
2. **Authenticated Customer (`authenticateUser`)**:
   - Guest Bag auto-syncs to MongoDB `Cart` on Login/Register; can customize `specialInstructions`, pick saved UPI/Cards at Checkout, track orders live with 15s polling, cancel `pending` orders, reorder past meals in 1 click, mark notifications read, and manage account/password.
3. **Kitchen & Restaurant Admin (`authenticateUser + isAdmin`)**:
   - Lazy-loaded `/admin` command center: live revenue (Total + Today), Active Queue with Dine-In/Takeaway breakdown, `/admin/orders` **Kitchen Order Board** with 15s live auto-refresh & 1-click `Accept & Prep -> Mark Ready -> Mark Served`, `/admin/items` with 1-click **In Stock / Sold Out** toggle (`isAvailable`), `/admin/categories`, `/admin/users` (searchable role & phone management), and `/admin/inquiries` (live inbox for `/contact` messages).
