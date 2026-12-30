# AGENTS.md — Masoub AlQarya Admin Panel

Local development and Vercel previews use `masoub-alqarya-dev`; Vercel production uses `masoub-alqarya`. Non-Vercel production builds explicitly set `NEXT_PUBLIC_FIREBASE_ENV=production`. Server tools require credentials for the same project as the browser. See [README.md](./README.md).

## Verified checkout and free-item campaigns

New mobile and web orders require a linked Firebase Auth phone (SMS); browsing, guest history and same-request recovery stay available. No App Check: the declared channel selects the offer's `mobile`/`web` visibility, not proof of origin. Missing flags on legacy bundles mean visible. Counter sales never receive rewards.

Admin Offers manages `pricingType: "reward"` through `campaignAdmin`; only the server changes the global allocation. One fixed, non-editable zero-price line with `rewardId` is added by checkout, never copied to reorders. Reservations keep their original minimum and bundle policy. Prepared no-shows count as waste and consume the phone allowance. Unprepared cancellations release it. Handovers stay consumed. Private phone keys are never in order data. Mobile-only hero and ordered category/banner/carousel references live under `appSettings/mobile.homeLayout`, independent of website category ordering.

In Menu → Ordering → Mobile homepage, **Hide text and overlay** applies separately to hero offer slides and each inline banner or carousel. It saves as `homeLayout.heroHideText` or the section's `hideText`. The campaign countdown and remaining gift count stay visible. Missing flags leave the existing presentation unchanged.

## Single-price products and size variants

Products without attached sizes use one `price` and `calories` value. With `availableSizes`, Admin Menu requires each full positive SAR `sizePrices[id]` and nonnegative `sizeCalories[id]`, hiding the single-price inputs. `sizeImages[id]` optionally links to a gallery URL. Draft uploads resolve to saved URLs; reordering retains links, and removing a photo falls back to the cover. Single-price items without cooking choices retain menu quick add.

The mirrored pricing helper and POS authoritative checkout use the full size price plus cooking/extras. Offers, starting prices and reorders use the same calculation. Catalogs without `sizePrices` retain base-plus-surcharge pricing; editing/saving them converts their current totals without changing prices. Admin maintains the cheapest size in `price`/`calories` and derived `sizePriceAdd` deltas for older clients. New clients never add that compatibility base to `sizePrices`. Existing accepted order/option snapshots, payment binding and printing are unchanged.

Mobile/web size chips show full prices. Selection scrolls to the linked photo (or cover), respecting reduced motion; cart/reorder/offer thumbnails use the size photo. The detail calorie badge shows size or single-product calories plus selected extra calories, multiplied by quantity. Before a required size is chosen, base calories are not substituted. Mobile and builder flows require attached sizes explicitly; regular website items retain the cheapest-size default.

Release updated customer/admin clients and `submitCustomerOrder` pricing together. No live catalog writes, deployments, bulk migrations, native dependencies, builds, new collections or rule changes were performed. Focused parity and authoritative-checkout coverage is in the POS pricing tests.

Living project context for AI agents. Keep this file accurate; prefer it over stale assumptions.

## Shared mobile and website build-your-own cards

App settings includes Areeka and Masoub base-product selectors, stored as optional `appSettings/mobile.builders: {areeka: menuItemId, masoub: menuItemId}` and consumed by both mobile and website menus. Select real active catalog products; their sizes, cooking options, extras, images, prices and stock remain managed in Menu. Empty/missing links use standard IDs (`areekah`, `masoub`) or unique exact bilingual base names. Explicit deleted links never silently substitute another product; both clients render missing/inactive/out-of-stock/unpriceable targets unavailable. The form rejects duplicate explicit targets and deleted/inactive selections; catalog subscription errors disable selectors with feedback while retaining stored links for other settings saves. `useMenuItems` exposes an `error` flag. App-settings writes merge into the existing document.

Both clients' cards open their existing item customizers and require size selection for builders; orders retain real item IDs and existing size/cooking/extra snapshots. Website/POS contracts, backend pricing, stock validation and print routing stay compatible. No rules, dependencies, production writes or deployment are part of this change.

## Mandatory maintenance

**After every change you make in this repository, update `AGENTS.md` in the same turn** so it stays consistent with the codebase.

Update whenever your work affects any of the following (non-exhaustive):

- Routes / pages / navigation
- Roles, auth, or access control
- Firestore / Storage collections, fields, or security rules
- Hooks, data patterns, or shared utilities
- i18n structure or RTL/LTR conventions
- Tech stack, scripts, or project layout
- Domain models (`src/types/index.js`)
- Integrations with the mobile app or customer website

Also update [`README.md`](./README.md) when the change is user-facing or structural (new pages, setup steps, collections, roles, deploy notes). Also update [`.github/copilot-instructions.md`](./.github/copilot-instructions.md) when architecture or conventions change. Do not leave README, AGENTS.md, and Copilot instructions conflicting.

If a change is purely cosmetic with no behavioral or structural impact, a docs update is optional — when unsure, update.

## What this is

Next.js **App Router** admin panel for the **Masoub AlQarya** (معصوب القرية) food-ordering business in Saudi Arabia. Backend is **Firebase** (Auth, Firestore, Storage). A separate mobile app and customer website share the same Firestore data.

Currency is always **SAR (ر.س)**. Default UI locale is **Arabic RTL**; English LTR is toggleable.

## Employee attendance

The dual-shift attendance and 28th–27th report design is in [`docs/superpowers/specs/2026-10-21-dual-shift-attendance-period-design.md`](./docs/superpowers/specs/2026-10-21-dual-shift-attendance-period-design.md), with its implementation plan in [`docs/superpowers/plans/2026-10-21-dual-shift-attendance-period.md`](./docs/superpowers/plans/2026-10-21-dual-shift-attendance-period.md).

Restaurant employees live independently in `employees` (not authenticated `users` or legacy POS `shifts`) and optionally map to the SenseFace terminal through `zkUserId`. The admin-only `/attendance` dashboard calculates daily shift-aware attendance and on-demand monthly reports from immutable `attendanceEvents`; there is no materialized daily collection. Its rules are implemented in `src/lib/attendance/calculations.js` and tested in `calculations.test.mjs`. The original first phase is documented in [`docs/superpowers/specs/2026-10-21-attendance-module-design.md`](./docs/superpowers/specs/2026-10-21-attendance-module-design.md).

The public ZKTeco PUSH endpoint remains `src/app/iclock/[...path]/route.js`. It requires the server-only comma-separated `ZKTECO_ALLOWED_SERIALS` environment variable, normalizes device timestamps as Asia/Riyadh UTC+3, uses deterministic event IDs with create-only writes, and rate-limits `getrequest` heartbeat writes to once per five minutes. The known device is SenseFace 2A serial `NYU7253603435`; the UI treats a heartbeat within fifteen minutes as connected.

Configurable `shiftTemplates` define manual or Fajr/Maghrib prayer-based starts, minute offset, fixed end, next-day end, and grace. `employees.shiftIds` holds up to two assignments (one Fajr and one Maghrib); legacy `shiftId` is read only when `shiftIds` is absent and remains a hint for older corrections. Users → Employees add/edit provides separate arrival/departure adjustments beneath each assigned shift. `employees.shiftOffsets` stores signed whole-minute `startOffsetMinutes` / `endOffsetMinutes` by template ID (within ±1440); calculations fall back per field to legacy employee-wide offsets, then zero. Saving normalizes offsets for assigned shifts only. `weeklyOffDays` (JS weekday 0=Sunday) applies to both. Empty days-off means every calendar day works. Inactive templates remain calculable for already-assigned employees but cannot be newly assigned. The daily table shows an employee's name once in a cell spanning their shift rows; each shift row remains independently selectable for raw punches and corrections, with its own punch and late-minute values. Overlapping buffered windows are flagged rather than double-counted. One punch never becomes a checkout. New `attendanceOverrides/{employeeId}_{shiftDate}_{shiftId}` corrections are shift-scoped and require a reason; date-only legacy corrections apply only to the original `shiftId`. Raw events stay unchanged.

Daily attendance and reports count punches from two hours before the adjusted expected start (inclusive), even if the punch is on the previous calendar day. The window still closes 90 minutes after the adjusted expected end (exclusive). Expected times, grace and overlap handling are unchanged.

Attendance Settings owns the shift-template dialog state. Add Shift opens a fresh manual-start draft, while the edit button opens the selected template in the same dialog and saves to its existing ID.

The customizable report defaults to the range from one calendar month earlier through today, accepts an inclusive 1–366-day range, fetches all touched prayer months, and counts only completed working shifts after employee creation. It shows distinct working days and scheduled/present/missed/late shift counts. Option B sums corrected late minutes across both shifts before the threshold (`attendanceSettings/default.monthlyLateThresholdMinutes`, default 60). Users → Employees add/edit saves optional `employees.hourlyRate` (nonnegative SAR per hour; null or missing means unset). The amount uses complete deductible hours (discard remaining minutes) times the current rate. Rows with at least one deductible hour and no rate show “Hourly rate not set.” No migration or rules change is needed.

`/api/attendance/prayer-times` is an admin-authenticated server route using the existing `firebaseAdmin.js` REST helper. It fetches one AlAdhan monthly Jeddah calendar using method 4 and caches `prayerTimes/{YYYY-MM-DD}`; manual overrides with reason are never overwritten by a provider refresh. Firestore rules allow admin-only configuration and override reads/writes, server-only prayer-time writes, and still disallow client raw-event writes. `/iclock` is unchanged. historical `shifts` documents are not deleted, but the client rule for them is removed.

Prayer API access requires `users/{uid}` with `role: "admin"` and `isActive === true`, plus server Firebase service-account credentials for profile reads and cache writes. The route returns 401 only for missing/invalid Firebase ID tokens, 403 for denied staff access, and 503 for server credential or authorization-service failures. [src/hooks/useAttendance.js](./src/hooks/useAttendance.js) waits for Auth initialization and retries prayer requests once with a refreshed token after 401. The attendance table shows translated error categories; never loosen Firestore rules to work around this API's server setup. Configure credentials as documented in [README.md](./README.md) and restart the development server or redeploy after environment changes.

Users → Employees has an admin-only demo attendance upload action. `src/lib/attendance/uploadDemoSeed.js` creates or updates only tagged demo employees for ZK IDs 2–10 to assign both a morning and demo night shift, skipping IDs mapped to real staff. Existing tagged employees retain their original shift and gain the complementary assignment. It loads August/September 2026 and current-month prayer caches, then calls the admin-authenticated `POST /api/attendance/demo-seed` per employee/month. The route uses the existing `firebaseAdmin.js` REST helper for deterministic create-only synthetic `attendanceEvents` (`source: "demo"`, `demoSeedId: "attendance-demo-v1"`) for both shifts and a shift-scoped tagged waiver, while honoring an existing legacy waiver. `src/lib/attendance/demoSeed.js` contains the deterministic cases; `demoSeed.test.mjs` verifies threshold, missing/single/multiple, overnight, and dual-shift cases. The demo roster is backdated to 2026-08-01 for historical reports. There is no cleanup action, additional environment variable, or new index. Never mistake tagged demo events for terminal traffic or alter the public `/iclock` endpoint for seeding.

## Companion mobile app

|                     |                                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Repo path**       | `D:\Dev\React Native\clients\masoub-alqarya`                                                                                            |
| **Agent docs**      | `AGENTS.md` in that repo (open via multi-root workspace)                                                                                |
| **Copilot docs**    | `.github/copilot-instructions.md` in that repo                                                                                          |
| **Owns**            | Customer ordering UI, cart, car plate, cash payment flow, Track Order, customer Auth → `customers/{uid}` (phone, email or Google) |
| **Shared contract** | Same Firebase project; order statuses and `createOrder` payload must stay compatible with mobile `src/firebase/orders.js`               |

## Companion customer website

|                     |                                                                                                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Repo path**       | `D:\Dev\Web\clients\masoub-alqarya-website`                                                                                                                                       |
| **Agent docs**      | `AGENTS.md` in that repo (open via multi-root workspace)                                                                                                                          |
| **Copilot docs**    | `.github/copilot-instructions.md` in that repo                                                                                                                                    |
| **Owns**            | Marketing site + web ordering (account required for new orders; legacy guest tracking); public `/privacy`, `/terms`, `/delete-account`, and `/support` pages |
| **Shared contract** | Same Firebase project; website `src/lib/orders.js` `createOrder` must stay compatible with mobile `src/firebase/orders.js` and admin `src/types/index.js`                         |

When changing order fields, statuses, menu shapes, or security rules: update **all three** repos’ docs and keep admin `src/types/index.js` aligned with mobile and website order writes.

The customer website’s public privacy, terms, account-deletion, and support pages direct customer requests to `info@masoubalqariyah.com`. `/terms` covers both website and mobile-app use. Account deletion is currently an email-request flow; it does not call an admin-panel endpoint or change Firestore rules.

## Pickup and car-service orders (all four clients)

Shared orders can carry optional `customerName` and `cashierName` receipt snapshots. Customer submission copies the account profile name; `posAction` saves the acting staff name on counter sales and when accepting cash/Mada orders, including acceptance through Admin. These fields are not required for existing orders and do not change the status pipeline.

The mobile app and website now write `fulfillmentType: "driveThrough" | "pickup"` on the existing shared `orders`. Missing means legacy car service. Pickup is collected inside the chosen branch using the order number, with empty vehicle fields. [src/lib/fulfillment.js](./src/lib/fulfillment.js) centralizes the method check and status-label mapping. Dashboard/orders show the method; pickup details omit vehicle rows.

Keep the stored status pipeline unchanged: pickup `onTheWay` means **Ready for pickup** and pickup `delivered` means **Collected**. Orders offers corresponding ready/collected actions; status filters group both methods under their existing stored values. The [POS](../masoub-alqarya-pos/AGENTS.md) uses the same field in its board, receipts/kitchen tickets, and print-content checks. Coordinate schema/status changes across all four repositories. The additive field needs no new Firebase project, collection, or rules deployment.

## Responsive admin layout

The admin shell uses a fixed 256px sidebar only at `lg` (1024px) and above. Below that, [Sidebar](./src/components/Sidebar.jsx) provides a sticky branded header and an RTL/LTR Radix modal navigation drawer, with focus trapping, Escape/outside dismissal, scroll locking, and close-on-navigation/desktop resize. Reuse its shared navigation content; keep page content free of an unconditional sidebar margin. Walkthrough navigation steps target the mobile menu button when the desktop controls are hidden.

Forms and dense ingredient/cooking rows stack below `sm`; page headers/actions wrap. Shared tabs wrap, and tables retain a readable minimum width with horizontal scrolling inside their cards. Dialogs have viewport gutters, dynamic-height limits and their own scrolling; mobile forms avoid a nested body scroller. Shared coarse-pointer styles keep text inputs at 16px and controls at least 44px high without disabling zoom. The Next.js viewport export enables safe-area insets and keyboard resizing. Preserve these conventions in both Arabic RTL and English LTR. No auth, Firebase contracts, dependencies or live data changed. Browser component-preview checks covered 320–1440px, drawer direction/focus/dismissal/resize, and short landscape dialogs; authenticated pages and real-device keyboard/safe-area behavior still need device QA.

## Tech stack

| Layer       | Choice                                                                                                                                                                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework   | Next.js 16 (`src/app`), React 19                                                                                                                                                                                                          |
| Language    | **JavaScript / JSX** — no TypeScript sources; types live as JSDoc in `src/types/index.js`                                                                                                                                                 |
| Paths       | `@/*` → `./src/*` (`jsconfig.json`)                                                                                                                                                                                                       |
| Styling     | Tailwind CSS 4 + shadcn-style Radix UI under `src/components/ui/`                                                                                                                                                                         |
| Brand color | Warm earthy primary ≈ `#8A776F` (HSL in `src/app/globals.css`)                                                                                                                                                                            |
| Data        | Firebase client SDK with environment selection in `src/lib/firebase-config.js`. Staff Auth delete and ZKTeco ingestion use Identity Toolkit / Firestore REST via `src/lib/firebaseAdmin.js` (no `firebase-admin` SDK — it breaks on Vercel) |
| Walkthrough | React Joyride 3.2.0 (React 19 compatible), persistent AppShell host and localized custom tooltips |
| Charts      | Recharts                                                                                                                                                                                                                                  |
| Icons       | Lucide React                                                                                                                                                                                                                              |

Scripts: `npm run dev` | `build` | `start` | `lint`

## Keep code simple

- Choose the simplest readable implementation that meets the task goals and preserves existing behavior unless the task calls for changing it.
- Reuse existing patterns when they fit. Avoid abstractions, branches, or dependencies that the task does not need; keep the checks required for correctness.

## Minimal validation — no builds

- Use the smallest check that verifies the change. For documentation-only or cosmetic changes, review the diff; do not run lint, typecheck, or tests.
- For code changes, start with existing editor diagnostics for changed files. Run only the tests needed to verify the change; prefer focused existing tests over full suites. Use targeted lint or typechecking only when needed.
- Do not automatically run full-repository lint, full test suites, integration/emulator suites, Expo Doctor, dependency installation, or repeated checks. Broaden checks only for a concrete unresolved issue or an explicit user request.
- **Do not run builds unless the user explicitly asks for a build or release that requires one.** This includes app, web, native, backend, and EAS builds, plus `expo prebuild` and bundle exports.
- Stop after the minimal relevant check passes. Report what was checked and any material limitation; do not fix unrelated baseline failures.

**Client mirror:** pushes to `main` on `Hadionly/masoub-alqarya-admin-panel` sync to `masoubalqarya/masoub-alqariyah-admin` via `.github/workflows/sync-client.yml` (`CLIENT_GITHUB_TOKEN` secret).

## Roles & routing

Staff profiles live in Firestore `users/{uid}` (`role`, `isActive`, optional `restaurantId`).

| Role      | Access                                                                                       |
| --------- | -------------------------------------------------------------------------------------------- |
| `admin`   | Full sidebar UI: dashboard, orders, menu, offers, restaurants, users, attendance, analytics. |
| `cashier` | **Only** used to login on the POS app. Scoped to their `restaurantId`.                       |
| `user`    | Blocked from the admin panel (mobile/website customers).                                     |

Auth flow: email/password → load `users/{uid}` → deny if missing, `role === "user"`, or `!isActive`. Guarded in `src/hooks/useAuth.jsx` and `src/components/AppShell.jsx`.

### Pages

| Route          | Purpose                                                                                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`            | Dashboard KPIs / recent orders                                                                                                                                                                             |
| `/orders`      | Live orders management                                                                                                                                                                                     |
| `/menu`        | Menu items, categories, sizes, extras, **allergies catalog** CRUD (item **image upload is optional**; items carry `calories`, `availableSizes`, `sizeCalories`, `ingredients`, `allergies` as catalog ids) |
| `/offers`      | Promotional offers + images                                                                                                                                                                                |
| `/app-settings` | Mobile homepage hero and iOS/Android optional or forced update policies |
| `/restaurants` | Locations, contact numbers, and open/closed controls. Missing text fields in older records open as blank, editable values. |
| `/users`       | Admin/cashier account management plus independent employee attendance roster CRUD                                                                                                                          |
| `/attendance`  | Daily prayer/shift-aware attendance, raw punches and corrections, monthly report, shift/policy settings, SenseFace status                                                                                  |
| `/help`        | Searchable bilingual page guides, troubleshooting and walkthrough replay |
| `/analytics`   | Charts (orders, revenue, payments)                                                                                                                                                                         |
| `/login`       | Auth (no shell)                                                                                                                                                                                            |

## Architecture patterns

- **Client-heavy:** pages and hooks are `"use client"`. Real-time data via Firestore `onSnapshot`.
- **Data layer:** domain hooks in `src/hooks/` — prefer extending these over putting Firestore calls in page components.
  - `useAuth`, `useOrders`, `useMenu`, `useOffers`, `useRestaurants`, `useUsers`, `useEmployees`, `useAttendance` (events/device/prayer), `useAttendanceConfig`, `useAttendanceOverrides`
- **Staff delete:** `deleteUser` in `useUsers` calls `DELETE /api/users/[uid]`, which removes the Firebase Auth account and the Firestore `users/{uid}` doc via Google REST APIs (not the `firebase-admin` package). Requires `FIREBASE_SERVICE_ACCOUNT_BASE64` on Vercel (preferred), or `FIREBASE_SERVICE_ACCOUNT` JSON / `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` locally. Do not commit those secrets or prefix them with `NEXT_PUBLIC_`.
- **Layout:** `providers.jsx` wraps Auth → I18n → `AppShell` (sidebar + role redirects).
- **i18n:** `src/lib/i18n/` — dictionaries `en.js` / `ar.js`. Use logical CSS (`start`/`end`/`ms`/`me`/`border-e`), not raw `left`/`right`. Add **both** EN and AR strings for any new UI copy.
- **UI:** reuse `src/components/ui/*`. Compose with `cn()` from `src/lib/utils.js`.
- **Money / orders:** `formatSAR`, `statusColors`, `timeElapsed` in `src/lib/utils.js`.
- **Types:** update JSDoc in `src/types/index.js` when changing data shapes.
- **MenuItem extended fields:** `calories` (single-price kcal or cheapest-size compatibility mirror), `availableSizes` (ids from `sizeOptions`), `sizeCalories` (`{[sizeId]: number}`), `sizePrices` (full SAR per size), `sizeImages` (gallery URL per size), and legacy/derived `sizePriceAdd` (surcharges for older clients). `ingredients` (`[{ nameEn, nameAr }]`), `allergies` (ids from `allergiesOptions` — **base** allergens). `availableExtras` (ids from `extrasOptions`). Extras carry `calories` and `allergyIds`; mobile shows extra kcal on the extra row and extra allergies only after the extra is selected. Catalog seed: mobile `src/firebase/uploadData.js`.

### Order statuses

`pending` → `preparing` → `onTheWay` → `delivered` | `cancelled`

Status updates should keep the audit trail pattern in `useOrders` (`statusHistory` via `arrayUnion`).

## Firestore collections

| Collection                                                                    | Notes                                                                                                                                                                              |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `categories`, `menuItems`, `sizeOptions`, `extrasOptions`, `allergiesOptions` | Public read (mobile + website); admin write                                                                                                                                        |
| `offers`, `restaurants`                                                       | Public read; admin write                                                                                                                                                           |
| `orders`                                                                      | Staff read/update (cashier only own restaurant); creating customer can read own (`userId == auth.uid`), including legacy guest orders; server create via authenticated `submitCustomerOrder` with a full account after rollout; admin delete |
| `users`                                                                       | Admin manage; users may read own doc. Staff helpers use `userExists()` so missing `users/{uid}` (customers) does not deny the whole rule.                                          |
| `shifts`                                                                      | Historical cashier clock records only; no client access or new writes                                                                                                              |
| `employees`                                                                   | Independent attendance roster; admin read/write; optional `zkUserId`, up to two `shiftIds`, minute offsets, weekly days off                                                        |
| `attendanceEvents`                                                            | Immutable raw SenseFace punches; server write, admin read                                                                                                                          |
| `attendanceDevices`                                                           | SenseFace metadata and rate-limited `lastSeenAt`; server write, admin read                                                                                                         |
| `shiftTemplates`                                                              | Admin-managed prayer-start attendance shifts                                                                                                                                       |
| `attendanceSettings/default`                                                  | Admin-managed monthly lateness threshold and prayer provider config                                                                                                                |
| `prayerTimes/{YYYY-MM-DD}`                                                    | Admin-read, server-written AlAdhan cache and manual overrides                                                                                                                      |
| `attendanceOverrides/{employeeId}_{shiftDate}_{shiftId}`                      | Admin-written, reasoned per-shift corrections; legacy date-only docs remain readable; raw events never edited                                                                      |
| `customers`                                                                   | Written by mobile/website on full-account sign-up (`customers/{uid}`); owner read/create/update; admin delete; not managed in this panel UI                                        |

Shared policy sources are in the POS repository under `firebase/`. Storage paths: `menuItems/`, `offers/`, `restaurants/`, `categories/`, `appSettings/`, and `customerAvatars/{uid}/avatar.jpg`. The avatar path allows non-anonymous owners to get and upload one JPEG (up to 512 KiB). The mobile editor stores the resulting download URL in the existing Firebase Auth/customer profile. Publish the avatar Storage rule before releasing the mobile editor; existing catalog permissions and Firestore rules are unchanged.

The self-service customer deletion callable lives in the POS backend. Its server-only `customerDeletions/{uid}` marker prevents new orders and blocks customer profile/avatar writes from cached tokens during and after deletion. Deploy both rules fences before enabling the mobile/web deletion path. Preserve the synchronized POS Firestore mirror; staff accounts aren't deleted by this flow.

[POS Firestore rules](../masoub-alqarya-pos/firebase/firestore.rules) deny client order writes and protect campaign records, including against direct admin deletion. The deprecated Admin copies are no longer present.

## Conventions for agents

1. **Keep `AGENTS.md`, Copilot instructions, and README when relevant in sync** — see Mandatory maintenance above.
2. **Stay in JS/JSX** — do not convert the project to TypeScript unless explicitly asked.
3. **Match existing style** — functional components, hooks for data, Radix/shadcn UI primitives, Lucide icons.
4. **Bilingual + RTL** — every user-facing string in `en.js` and `ar.js`; keep layout RTL-safe.
5. **Respect roles** — never expose admin-only pages or actions to cashiers; cashiers stay restaurant-scoped.
6. **Firebase** — use shared `auth` / `db` / `storage` from `@/lib/firebase`. Prefer `onSnapshot` for live lists.
7. **Images** — upload via Firebase Storage helpers already used in menu/offers/restaurants hooks. Menu item images are **optional** (empty `image` string is allowed).
8. **Secrets** — do not commit `.env.local`. Do not paste service-account or private keys into the repo.
9. **Scope** — change only what the task needs; avoid drive-by refactors and unsolicited markdown docs beyond AGENTS/README sync.
10. **Order contract** — order status changes in Firestore must remain real-time-friendly for mobile Track Order and the website `/track` screen. Keep `createOrder` payloads compatible across admin, mobile, and website.

## Key files

```
src/app/                 # Routes + layout + providers + globals.css
src/components/          # AppShell, Sidebar, ui/*
src/hooks/               # Auth + Firestore domain hooks
src/lib/firebase.js      # Firebase client init
src/lib/firebaseAdmin.js # Admin SDK (server-only; staff Auth delete)
src/lib/i18n/            # Locale provider + dictionaries
src/lib/utils.js         # cn, SAR, order helpers
src/types/index.js       # JSDoc domain models
firestore.rules          # AuthZ source of truth
storage.rules
AGENTS.md                # This file — update after each agent change
.github/copilot-instructions.md
README.md                # Human-facing docs — keep aligned with AGENTS.md
```

## Customer notes and daily receipt numbers

Orders now include optional trimmed `notes` (max 500 characters), shown on cards and in the details dialog. Arabic pickup labels are complete UTF-8 text. The mobile app and website submit through authenticated `submitCustomerOrder` in the shared Firebase project (`europe-west1`, Functions codebase `pos`, source in the POS repo). The server creates `pending` orders and allocates `orderNumber` atomically from `orderCounters/{restaurantId}__{YYYY-MM-DD}`. Numbers start at 1 for each branch each Saudi calendar day (Asia/Riyadh); `orderDate` records that day. Mobile and web use one branch/day sequence. Old orders, retries, and reprints retain their assigned numbers.

[firestore.rules](./firestore.rules) denies direct order creation and all client counter access. Customer Auth/own-order reads and existing admin/cashier status updates remain supported. Deploy the callable before updated customer clients and coordinate the rules cutover; older direct-write clients require updating. Never reset counters or generate receipt numbers from the admin client.

## Stock, featured items, payment release, and printer routing

The shared catalog uses `menuItems.inStock` (missing means true), `isFeatured` (missing means false), and `featuredRank` (lowest first among featured items). Admin Menu provides a stock toggle and featured selection in item editing; Arrange menu controls positions. Stock is global across branches. POS Settings lets active admins and cashiers update global stock through `posAction/setItemStock`. Cashiers must act through their assigned branch; the callable changes availability only, not prices, featured status, or other catalog fields. Mobile and web receive live stock updates, label unavailable products, block adding/checkout, and check offer constituents. The customer callable re-reads stock in its order/counter transaction; unavailable or removed items are rejected before allocating a receipt number. Existing accepted orders are still fulfilled. Both customer menus use the same configured category and product positions; the app has a separately ordered featured section (see Admin content and catalog presentation).

Mobile products with attached sizes require customer size selection. Offers support `pricingType: "fixed" | "percentage"` (default fixed). Fixed bundles use admin-configured `items[].sizeId`; percentage offers use `discountPercent` and customer-selected attached sizes on mobile/web. One size choice applies to the full configured row quantity. The regular total includes the selected sizes and default cooking options. `addOfferItems(offer, menuItems, sizeOptions, selectedSizes)` creates a distinct group; the optional fourth argument maps offer-row indices to customer size IDs for percentage offers. Integer-halala allocation preserves exact totals. Reorder restores valid percentage size choices and rebuilds current pricing; unavailable offers require menu review. No legacy offer/order migration is provided during development.

POS automatic processing of online-paid orders requires a server-issued verified `posPayments/{orderId}` proof matching branch, SAR amount, content binding and fingerprint. Card selection alone is not payment verification. Cash and Mada-on-collection orders stay pending until a cashier/admin explicitly transitions them to preparing, then queued printing can run; that action does not claim cash has been collected. Paid receipt success starts preparation, and no physical print is automatically retried after dispatch uncertainty.

POS `Config.routing` saves category-to-printer-ID arrays and reads legacy single strings. All enabled printers, including the first/cashier printer, can be selected per category. A category may target several printers. Receipt printers always receive one full receipt; kitchen printers receive their routed items once. Removing/disabling one destination retains the others; changing a printer template does not remove category membership. Roll out the updated POS client and callable together. No deployment or hardware verification is implied by source changes.

## Offer pricing models

Offers use the existing `offers` collection with `items: [{menuItemId, nameEn, nameAr, sizeId, qty}]` and `pricingType: "fixed" | "percentage"` (default fixed). Fixed bundles use a positive `offerPrice` below the regular total and require admin-configured sizes (`null` for unsized products). Percentage offers use numeric `discountPercent` greater than 0 and less than 100, with up to two decimals; row `sizeId` is null and customers explicitly choose any attached size. The discount applies only to configured products/quantities, including chosen size prices and default cooking additions; extras and unrelated cart items are excluded. One size choice covers the full row quantity. Full sizePrices override the base; legacy catalogs without sizePrices use per-item additions before global additions. Percentage `offerPrice`/`originalPrice` are derived starting-price snapshots, never authoritative checkout inputs. Listings and incomplete selections show "From" prices using the cheapest remaining sizes; they do not preselect sizes in the form. Customers must complete required choices before adding.

The pure offer-pricing helper is mirrored in admin/mobile/web and checked against the POS shared implementation by focused tests. Percentage rates use integer basis points; each single-bundle total is rounded to the nearest halala, then multiplied by bundle quantity. Largest-remainder allocation splits a configured row into at most two unit-price lines where needed. Cart/order lines carry `offerId`, a distinct `offerGroupId`, `offerQty`, and `offerLineIndex`. Group quantity changes scale every constituent. `offerSizeChoices` recovers one consistent size per row from split lines for server validation and reorder. Size, cooking, and extra snapshots include stable IDs.

`submitCustomerOrder` re-reads offers, products, sizes and extras in the order/counter transaction, validates complete active groups, configured discount rates, and exact quantities/options/prices, and writes canonical snapshots/totals. Ordinary catalog prices are also verified so removing offer metadata cannot retain discounted prices. Stale/tampered carts fail with `failed-precondition` and `{reason: "cart-changed"}` before receipt allocation; clients explain how to remove/re-add affected lines. Reorders use current pricing and reject unavailable offers. Update the callable and customer/admin clients together; no rules/collection changes, dependencies, builds, or deployments are implied. This is the development contract, with no legacy fallback or data migration.

## Admin content and catalog presentation

The shared catalog uses `categories.sortOrder` and `categories.image`, and `menuItems.sortOrder` plus ordered `menuItems.images` / `offers.images` URL arrays. Admin gallery editing supports file drops, uploads, removal and handle/arrow reordering (up to 10 images, 5 MB each); the first URL is also written to `image` for covers and cart thumbnails. Item and offer detail screens in mobile/web render swipeable carousels; web also has keyboard-accessible image selectors. Category images are uploaded under `categories/`; app hero images under `appSettings/`. These new Storage paths allow public reads and image writes only by active admins. Existing upload paths remain unchanged.

Both clients use the mirrored `catalog-order.js`: categories sort by numeric `sortOrder` (default 0), then natural Arabic name (English fallback), then ID, independently of the display language. The all-products view groups by that category order. Products within a category use only `sortOrder` and the same name/ID tie-breaks; featured flags never override this order. Admin Menu provides an Arrange menu tab with category, per-category product, and featured lists; handle dragging and arrow buttons replace manual numeric editing. Saving atomically writes contiguous 1-based positions. New categories/products and newly featured products append to their respective lists. Size Options edits both `sizeOptions.nameEn` / `nameAr` and price additions without changing IDs. Mobile subscribes to categories, items, offers and sizes and caches refreshed values; web already subscribes live.

Admin `/app-settings` manages the public `appSettings/mobile` document in the existing Firebase project. `hero` contains `titleEn`, `titleAr`, `descriptionEn`, `descriptionAr`, `image`; a configured hero appears before active offers in the mobile homepage carousel. Clearing all hero text and its image restores the default presentation. `updates.ios` and `updates.android` each contain `{mode: "off"|"optional"|"forced", version: "major.minor.patch", url: "https://..."}`. Enabled policies require the matching App Store / Google Play app URL. Older app versions see a dismissible optional prompt or a blocking forced prompt; equal/newer versions and web are unaffected. Dismissal lasts for the current app session/policy. The client caches the last known settings in `@app_settings_v1` for offline use and retains a cached forced policy until server-confirmed removal or change. A first-ever offline launch without a cached policy cannot enforce a remote update.

The mobile release version is bundled from `app.json` (`expo.version`); update it for each store release. This is a store-update prompt, not an OTA publisher. Before enabling any policy, verify the target release is available on that platform and enter its real store URL. New clients must first include this gate. Use Disabled to turn off a policy. No migration, dependencies, build, deployment or live configuration changes were performed.

Manual rollout, when separately authorized: review and publish the admin Firestore and Storage rules in the same existing project (including Storage-to-Firestore access for active-admin checks), release the updated clients, then configure content, images, positions and platform policies through the admin. The POS Firestore rules mirror remains synchronized; POS behavior and backend order contracts do not change.

## Visual ordering and featured products

Admin Menu has an Arrange menu tab, plus shortcuts from Categories and each product group. Staff choose categories, products within a category, or featured products, drag handles with mouse/touch, or use up/down buttons and keyboard arrows/Home/End. Position numbers reflect the visible order. Save order commits the list atomically; drafts survive switching lists/tabs and failed saves. Concurrent list changes require Reload order. Orders contain at most 500 entries per save. Images support file drops; single-image fields can be replaced by dropping a new photo. Image ordering stays in the enclosing form draft until that form is saved.

`sortProducts` respects only category/product positions. `sortFeaturedProducts` uses `isFeatured` and independent `featuredRank`. The app homepage shows a virtualized horizontal Featured picks section of available products, ordered by featured rank. It reuses product cards and their existing detail/quick-add behavior; the section hides when empty or a category filter is selected. Featured products remain in the normal catalog too. No dependencies, collections, rules, builds, deployments or live writes were added for this change. Focused ordering/move/parity tests: `node src/lib/catalog-order.test.mjs` from the admin repository.


## Pay-on-collection checkout and audited order changes

The uncollected-order pilot is enabled in the admin UI for one branch via `NEXT_PUBLIC_NO_SHOW_PILOT_BRANCH_ID`. Only the admin cancel form for cash/Mada customer orders at that branch offers the preset: ready (`onTheWay`) for pickup, still `preparing` for car service once staff confirm physical readiness. Both locales save the same reason (`NO_SHOW_PILOT_REASON`); the audit view recognizes that reason on admin cancellations even after the preset is disabled. This uses existing revision-checked `changeCustomerOrder`, with no callable, schema, payment, rules or customer-client changes. Hold time, contact, payment verification and waste are handled manually per the [POS shift runbook](../masoub-alqarya-pos/docs/no-show-pilot.md).

Mobile/web checkout accepts `cash` or `cardOnDelivery` ("(مدى) شبكة"). Mada is collected in person using the employee's terminal and skips cash/change entry; it is distinct from online `card`, which customer submission still rejects. Cash keeps its amount/change flow. Both collection methods wait for staff acceptance before preparation/printing; acceptance never records payment collection.

Authenticated `changeCustomerOrder` in `europe-west1` (existing POS Functions codebase/project) handles edits/cancellations for customers and staff. The owner or active branch cashier may change an order only while `pending`, without `preparationStartedAt`, and strictly less than 60 seconds after its immutable server creation time. Active admins may correct/cancel later with a mandatory reason, except an already cancelled order. UI editing covers quantities (zero removes a line), whole offer-group quantities, per-line/order notes and car details; accepted sizes/options/unit prices are retained. Empty orders use cancellation. Branch, ownership, profile revocation, expected `revision` and the server clock are checked transactionally. A request ID makes retries idempotent; a different payload cannot reuse a request ID. Changes never allocate a new receipt number. Cash-change tender amounts must still cover the new total.

Every edit/cancellation creates immutable `orders/{id}/changeHistory/{requestId}` with actor, role, reason and before/after snapshots. Cancellations also update the legacy status history and revisioned POS status audit. Active staff can read branch audit records; clients cannot write them. Shared admin/POS Firestore rules now deny direct order updates, including status changes. Admin status advancement uses `posAction/transition` so preparation and audit checks cannot be bypassed by a client write. Deploy updated callables and clients together before the reviewed rules cutover; no deployment is implied by source edits.

Active printer claims and unresolved dispatch uncertainty block changes until printing/recovery is settled. Changed pending jobs are invalidated, and `printRevision` versions future initial jobs. An edit after preparation sets `printReviewRequired`, suppressing automatic replacement printing. Staff must review existing paper and explicitly use the audited reprint controls for affected printers. Canonical ticket binding, category routing, dispatch fencing and no automatic resend after ambiguity remain intact.


## Manual attendance starts and XLSX reports

Shift templates accept `startType: "fixed" | "prayer"` and `startTime: "HH:mm"` in Asia/Riyadh. New templates default to a manual start. Fixed starts do not depend on prayer fetches or prayer offsets; employee offsets, end times, grace, overnight ownership, overlap detection and corrections still use the existing calculation functions. `startPrayer` remains the reference/morning-evening grouping for staff assignment, and prayer times remain available in the attendance reference panel. Existing prayer-based templates can still be selected explicitly. Manual-only reports can calculate/export even when the optional prayer service is unavailable.

The editable report range defaults to today through one calendar month earlier, clamped to the preceding month's last day when needed; both endpoints are included. Employee checkboxes filter the displayed monthly report and its Excel export. XLSX export uses the same `monthlyRows` and summaries, with Summary, Attendance records, Fingerprint records and Report filters sheets; it includes delays, original/waived minutes, whole deductible hours, SAR deductions, totals and selected dates/employees. The monetary total is shown only when all deductions can be calculated. The browser dynamically loads `exceljs` only for export. Completed-shift scoring and existing attendance calculation/threshold logic are reused. Focused checks: `node --test --experimental-test-isolation=none src/lib/attendance/calculations.test.mjs src/lib/attendance/export.test.mjs`.

An admin's first authorized visit starts a React Joyride 3.2.0 interactive walkthrough with 42 spotlight steps across eleven chapters covering sign-in guidance, every admin page and the Help center. The persistent AppShell host navigates between real pages and opens the relevant Menu, Users and Attendance tabs. Localized RTL/LTR tooltips provide chapter selection, progress, previous/next, skip/close, Escape cancellation and full-guide links. The sidebar can replay it; the Help center can start a specific chapter. Completion/skip is stored locally as `admin_walkthrough_v1:{uid}`; existing completion flags are retained and no server data changes.

## Walkthrough and Help center

The admin-only `/help` route is available in the sidebar and inherits the existing `AppShell` access guard. It contains searchable, categorized page guides with expandable task instructions, troubleshooting, page links and full/per-page walkthrough replay. Search includes titles, task text and troubleshooting, supports multiple words, and normalizes Arabic diacritics, tatweel and alef variants. Empty search results provide a reset action. Search expands matching guides' instructions.

[`src/lib/admin-guides.js`](./src/lib/admin-guides.js) owns the UI page registry used by Sidebar, AdminWalkthrough and Help center. Keep it aligned when adding routes; login is documented but excluded from authenticated navigation/page-opening links. Shared bilingual guidance lives in [`src/lib/i18n/help-en.js`](./src/lib/i18n/help-en.js) and [`src/lib/i18n/help-ar.js`](./src/lib/i18n/help-ar.js), imported by the main locale dictionaries. Keep their guide IDs, section structure and interface keys aligned. Interactive step definitions and route/tab preparation live in [`src/lib/admin-tour.js`](./src/lib/admin-tour.js); maintain their `data-tour`, `data-tour-tab` and `data-tour-page` anchors when changing UI structure. React Joyride v3 uses `useJoyride`, `onEvent` and asynchronous `before` hooks; do not substitute the v2 callback API. Await visible page/tab targets with cancellable observers before measuring. The tour only activates tabs, never save/status/stock/demo-upload controls; highlighted controls block interaction. Sign-in guidance uses the authenticated shell and never routes an admin to `/login`. Missing record controls fall back to the page heading. Slow/missing routes stop with translated retry/help feedback; cancelling/unmounting disconnects pending observers. Browser navigation away ends the tour. React Joyride is pinned in the npm manifest/lockfile; no Firebase collections/rules, mobile configuration or deployments change. Focused validation: `node src/lib/admin-tour.test.mjs` (route/content coverage, anchors, delayed/hidden targets, cancellation/timeouts and route/tab preparation).

## Mada on collection

`paymentMethod: "cardOnDelivery"` identifies "(مدى) شبكة", paid in person using the employee's terminal. It is separate from online `card`. Mobile submits from payment directly to confirmation, bypassing `/cashpayment`; cash retains its change flow. Both pickup and car service work, with terminal instructions appropriate to the method. Confirmation, tracking, history, admin orders and analytics distinguish Mada from cash/online cards.

The customer callable accepts only cash/Mada and clears Mada cash/change fields. Staff explicitly accept either collection method before preparation/printing; acceptance and receipt success do not verify collection. Existing online proofs remain required for `card`. Cashier/kitchen tickets remind staff to bring the terminal, and Mada participates in content binding without changing legacy bindings. Audited edits keep Mada cash fields at zero and preserve existing windows/revisions/print fences. Pending Mada demo data and focused customer-order/domain/demo tests cover the flow.

Release the updated `submitCustomerOrder`, `changeCustomerOrder`, `posAction` and affected clients together. No rules, collections, dependencies, builds or deployments were changed.

## Customer push notifications

The customer mobile app (runtime 1.8.0) registers permitted native devices with `configureCustomerPush` in the shared Firebase project (POS Functions codebase, europe-west1). The server-only `customerPushDevices` collection associates an Expo token with its authenticated owner and language. `notifyCustomerOrder` watches existing order status transitions; it does not change orders, payments or printing. Foreground alerts are suppressed. Account → Promotion notifications controls a separate per-device opt-in; Offers → Send promotion calls `sendOfferPromotion` for an active offer and requires an active admin. Counts indicate Expo acceptance, not confirmed device delivery.

For rollout, deploy the three notification functions and the updated `deleteCustomerProfile` cleanup, configure APNs and FCM v1 push credentials for the customer EAS project, and release a new native customer binary plus the admin UI. Existing binaries cannot gain native push via OTA. Test a permitted device in foreground, background and after closing the app; confirm pickup/car-service text, sign-out and marketing opt-out. No Firestore rules change is needed.
