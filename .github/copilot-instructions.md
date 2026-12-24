# Masoub AlQarya Admin Panel — GitHub Copilot Instructions

## Verified checkout and free-item campaigns

New mobile and web orders require a linked Firebase Auth phone (SMS); browsing, guest history and same-request recovery stay available. No App Check: the declared channel selects the offer's `mobile`/`web` visibility, not proof of origin. Missing flags on legacy bundles mean visible. Counter sales never receive rewards.

Admin Offers manages `pricingType: "reward"` through `campaignAdmin`; only the server changes the global allocation. One fixed, non-editable zero-price line with `rewardId` is added by checkout, never copied to reorders. Reservations keep their original minimum and bundle policy. Prepared no-shows count as waste and consume the phone allowance. Unprepared cancellations release it. Handovers stay consumed. Private phone keys are never in order data. Mobile-only hero and ordered category/banner/carousel references live under `appSettings/mobile.homeLayout`, independent of website category ordering.

Companion to [`AGENTS.md`](../AGENTS.md). Prefer AGENTS.md for living project context; keep both files aligned when architecture changes.

## Project overview

Next.js **App Router** admin panel for **Masoub AlQarya** (معصوب القرية). Staff manage menu, offers, restaurants, orders, users, analytics. Firebase (Auth, Firestore, Storage). Currency **SAR**. Default UI **Arabic RTL**; English LTR toggleable.

**Companion mobile app:** `D:\Dev\React Native\clients\masoub-alqarya`  
**Companion customer website:** `D:\Dev\Web\clients\masoub-alqarya-website`  
See those repos’ `AGENTS.md` and `.github/copilot-instructions.md`. Same Firebase project and order status contract. Website owns marketing + web order create (`src/lib/orders.js`). Mobile and website guest checkout use Anonymous Auth before `createOrder`.

## Tech stack

- Next.js 16 (`src/app`), React 19, **JavaScript / JSX** (JSDoc types in `src/types/index.js`)
- Path alias `@/*` → `./src/*`
- Tailwind CSS 4 + Radix/shadcn UI under `src/components/ui/`
- Brand primary ≈ `#8A776F` (`src/app/globals.css`)
- Firebase client: `src/lib/firebase.js`
- Server Firebase REST: staff Auth+Firestore delete and ZKTeco ingestion use `src/lib/firebaseAdmin.js` (needs `FIREBASE_SERVICE_ACCOUNT_BASE64` on Vercel; never commit keys, never `NEXT_PUBLIC_`)
- Charts: Recharts · Icons: Lucide React

Scripts: `npm run dev` | `build` | `start` | `lint`

## Roles & routes

Staff live in Firestore `users/{uid}` (`role`, `isActive`, optional `restaurantId`).

| Role      | Access                                             |
| --------- | -------------------------------------------------- |
| `admin`   | Full sidebar                                       |
| `cashier` | nothing, used by POS app                           |
| `user`    | Mobile/website customers — blocked from this panel |

Auth: email/password → load `users/{uid}` → deny if missing, `role === "user"`, or `!isActive`. Guards: `src/hooks/useAuth.jsx`, `src/components/AppShell.jsx`.

| Route          | Purpose                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `/`            | Dashboard                                                                                                  |
| `/orders`      | Live orders                                                                                                |
| `/menu`        | Menu CRUD (item image optional; allergies catalog + extras `allergyIds`)                                   |
| `/offers`      | Offers                                                                                                     |
| `/app-settings` | Mobile homepage hero and iOS/Android optional or forced update policies |
| `/restaurants` | Locations                                                                                                  |
| `/users`       | Staff + employee roster                                                                                    |
| `/attendance`  | Daily two-shift prayer attendance, raw punches and corrections, custom-range report, shift/policy settings |
| `/analytics`   | Charts                                                                                                     |
| `/help`        | Searchable bilingual page guides, task instructions, troubleshooting and walkthrough replay                  |
| `/login`       | Auth (no shell)                                                                                            |

## Architecture

- Client-heavy `"use client"` pages; live data via Firestore `onSnapshot`
- Domain hooks in `src/hooks/`: `useAuth`, `useOrders`, `useMenu`, `useOffers`, `useRestaurants`, `useUsers`, `useEmployees`, `useAttendance` (events/device/prayer range), `useAttendanceConfig`, `useAttendanceOverrides` — prefer extending these over inline Firestore in pages
- Layout: `providers.jsx` → Auth → I18n → `AppShell`
- Responsive shell: desktop sidebar and logical content margin only at `lg` (1024px); smaller screens use the shared Radix navigation drawer in `Sidebar.jsx`. Keep forms stacked below `sm`, headers/actions wrapping, and wide tables scrolling within their cards. Shared dialogs use dynamic viewport limits; tabs wrap. Preserve RTL/LTR, safe-area padding, 16px coarse-pointer inputs, 44px touch targets, and mobile walkthrough targets.
- i18n: `src/lib/i18n/` (`en.js` / `ar.js`); logical CSS (`start`/`end`/`ms`/`me`), not raw `left`/`right`
- UI: `src/components/ui/*` + `cn()` from `src/lib/utils.js`
- Money/orders helpers: `formatSAR`, `statusColors`, `timeElapsed` in `src/lib/utils.js`
- Update JSDoc in `src/types/index.js` when shapes change

### Order statuses (shared with mobile + website)

`pending` → `preparing` → `onTheWay` → `delivered` | `cancelled`

Status updates must keep the `statusHistory` / `arrayUnion` pattern in `useOrders`. Mobile Track Order, website `/track`, and banners subscribe to the same docs — keep field names and status strings stable. When changing order fields, update **all three** repos.

## Firestore

| Collection                                                                    | Notes                                                                                                                                         |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `categories`, `menuItems`, `sizeOptions`, `extrasOptions`, `allergiesOptions` | Public read (mobile + website); admin write                                                                                                   |
| `offers`, `restaurants`                                                       | Public read; admin write                                                                                                                      |
| `orders`                                                                      | Staff read/update; creating customer can read own (`userId == auth.uid`); server create via authenticated `submitCustomerOrder`; admin delete               |
| `users`                                                                       | Staff profiles. Helpers use `userExists()` so missing `users/{uid}` does not deny the whole rule.                                             |
| `shifts`                                                                      | Historical cashier clock records; no client access or new writes                                                                              |
| `employees`                                                                   | Independent employee attendance roster; admin CRUD; optional `zkUserId`, up to two `shiftIds` (Fajr/Maghrib), minute offsets, weekly days off |
| `attendanceEvents`                                                            | Immutable raw ZKTeco or tagged synthetic demo events; server write, admin read                                                                |
| `attendanceDevices`                                                           | ZKTeco device heartbeat/metadata; server write, admin read                                                                                    |
| `shiftTemplates`                                                              | Admin-only Fajr/Maghrib attendance templates                                                                                                  |
| `attendanceSettings/default`                                                  | Admin-only monthly threshold and prayer configuration                                                                                         |
| `prayerTimes/{YYYY-MM-DD}`                                                    | Admin-read/server-written monthly AlAdhan cache and manual adjustments                                                                        |
| `attendanceOverrides/{employeeId}_{shiftDate}_{shiftId}`                      | Admin-written per-shift corrections requiring reason; legacy date-only docs remain readable; never alter raw events                           |
| `customers`                                                                   | Owner read/create/update (`customers/{uid}`); admin delete. Written by mobile/website on full-account sign-up.                                |

Attendance demo seeding lives in `src/lib/attendance/uploadDemoSeed.js`, `src/lib/attendance/demoSeed.js`, and admin-authenticated `POST /api/attendance/demo-seed`. Users → Employees exposes a confirmation/upload action. It updates only tagged demo employees for IDs 2–10 to have both Fajr and Maghrib shifts, preserving the original assignment, and appends create-only synthetic events for August/September 2026 plus the current month. Keep demo `source: "demo"` distinct from `/iclock` ZKTeco records; never overwrite real mappings or existing raw events. There is no automatic cleanup.

Rules: root `firestore.rules`, `storage.rules`. Storage: `menuItems/`, `offers/`, `restaurants/`.

Review the shared rules under the POS repository’s `firebase/` directory. Direct client order updates are denied; authorized staff use authenticated callables for status, edits and cancellations. Customer order creation/counters and POS operational writes are server-only; POS reads remain branch-scoped. Both POS configurations use this policy; there is no separate compatibility ruleset.

## ZKTeco attendance

- Public PUSH endpoint: `src/app/iclock/[...path]/route.js`; do not add Firebase client authentication.
- Required server env: `ZKTECO_ALLOWED_SERIALS` (comma-separated, never `NEXT_PUBLIC_`).
- SenseFace timestamps are local Asia/Riyadh strings and are normalized to UTC timestamps without changing `eventTimeRaw`.
- `attendanceEvents` use deterministic hash IDs and create-only writes; never update a stored raw event.
- `getrequest` updates `attendanceDevices.lastSeenAt` only when the heartbeat is at least five minutes stale.
- The attendance roster is `employees`, not staff login `users`. `shiftIds` holds up to two required templates, one Fajr and one Maghrib; old `shiftId` remains readable as a single assignment and for legacy corrections.
- Users → Employees add/edit has independent arrival/departure minute adjustments per assigned shift. `shiftOffsets[templateId]` holds `startOffsetMinutes` / `endOffsetMinutes` (signed integers within ±1440). `getEmployeeShiftOffsets` in `calculations.js` falls back per field to legacy employee-wide offsets, then zero; use it consistently for forms and calculations. Employee saves normalize only assigned shifts. Weekly days off still apply to both.
- Attendance shift windows, Riyadh time, and Option B deduction minutes are calculated on demand by `src/lib/attendance/calculations.js`; the report defaults to the range from one calendar month earlier through today but accepts an inclusive custom 1–366-day range. It counts only completed working shifts, sums late minutes across both, and flags overlapping punch windows rather than double-counting. Inactive templates still calculate for already-assigned employees. Weekly off-days are per employee; an empty array means every day is a working day. No monetary deduction is computed.
- `/api/attendance/prayer-times` verifies admin identity with the existing server helper, fetches AlAdhan monthly calendars (default Jeddah/method 4), caches date docs, and preserves manual overrides. Do not expose service credentials or require client auth on `/iclock`.
- Prayer API authorization requires an active admin profile and server service-account credentials. Missing/invalid tokens return 401, denied roles return 403, and credential/service failures return 503. Attendance prayer requests wait for Auth initialization and refresh the token once on 401; translated errors distinguish session and server setup problems. Firestore rule changes do not configure server credentials.

## Conventions

1. Keep `AGENTS.md` and this file in sync with structural changes
2. Stay JS/JSX unless asked to migrate to TypeScript
3. Match existing hooks + Radix/shadcn patterns
4. Every UI string in **both** `en.js` and `ar.js`; RTL-safe layout
5. Never expose admin-only actions to cashiers; keep cashiers restaurant-scoped
6. Use `@/lib/firebase` shared instances; prefer `onSnapshot` for live lists
7. Upload images via existing Storage helpers in menu/offers/restaurants hooks. Menu item images are optional. Extras have `calories`. Item sizes use full `sizePrices` + `sizeCalories` and optional gallery `sizeImages`; legacy catalogs without sizePrices retain surcharge pricing.
8. Do not commit `.env.local` or private keys
9. Scoped diffs only — no drive-by refactors
10. Order status changes must remain real-time-friendly for mobile Track Order and the website `/track` screen

## Key paths

```
src/app/              Routes, layout, providers, globals.css
src/components/       AppShell, Sidebar, ui/*
src/hooks/            Domain Firestore hooks
src/lib/firebase.js
src/lib/firebaseAdmin.js  # server-only Admin SDK
src/lib/i18n/
src/lib/utils.js
src/types/index.js
firestore.rules
storage.rules
AGENTS.md
```

## Pickup and car-service contract

All four clients use the same Firebase project and `orders.fulfillmentType` (`driveThrough` or `pickup`); missing means existing car service. Pickup skips car entry, writes empty vehicle fields, and identifies collection inside the selected branch by order number. Saved car preferences are preserved. Stored statuses stay unchanged: pickup `onTheWay` displays Ready for pickup and `delivered` displays Collected. Staff actions, customer tracking/history/banners, and POS receipts/kitchen tickets reflect the method. POS print-content checks include it. Keep all four repositories compatible; no new collection or rules deployment is required for this additive field.

## Notes and receipt numbering

Customer orders carry optional trimmed `notes` (max 500 characters). Both customer clients now use authenticated `submitCustomerOrder` in the shared Firebase project / POS Functions codebase. The server creates the order and assigns `orderNumber` from a branch/day counter starting at 1 at Saudi midnight; `orderDate` identifies the day. Clients preserve an idempotent pending request until confirmation (or definitive rejection) and never generate random numbers or write orders directly. Rules deny direct creates/counter access; coordinate callable deployment, updated clients, and rules cutover. Existing receipt numbers and reprints remain unchanged. See [AGENTS.md](../AGENTS.md) for current contracts and rollout requirements.

## Stock, featured items, payment release, and printer routing

The shared catalog uses `menuItems.inStock` (missing means true), `isFeatured` (missing means false), and `featuredRank` (lowest first among featured items). Admin Menu provides a stock toggle plus featured/rank controls in item editing. Stock is global across branches. POS Settings lets active admins and cashiers update global stock through `posAction/setItemStock`. Cashiers must act through their assigned branch; the callable changes availability only, not prices, featured status, or other catalog fields. Mobile and web receive live stock updates, label unavailable products, block adding/checkout, and check offer constituents. The customer callable re-reads stock in its order/counter transaction; unavailable or removed items are rejected before allocating a receipt number. Existing accepted orders are still fulfilled. Both customer menus use the same configured category and product positions; the app has a separately ordered featured section (see Admin content and catalog presentation).

Mobile products with attached sizes require customer size selection. Offers support `pricingType: "fixed" | "percentage"` (default fixed). Fixed bundles use admin-configured `items[].sizeId`; percentage offers use `discountPercent` and customer-selected attached sizes on mobile/web. One size choice applies to the full configured row quantity. The regular total includes the selected sizes and default cooking options. `addOfferItems(offer, menuItems, sizeOptions, selectedSizes)` creates a distinct group; the optional fourth argument maps offer-row indices to customer size IDs for percentage offers. Integer-halala allocation preserves exact totals. Reorder restores valid percentage size choices and rebuilds current pricing; unavailable offers require menu review. No legacy offer/order migration is provided during development.

POS automatic processing of online-paid orders requires a server-issued verified `posPayments/{orderId}` proof matching branch, SAR amount, content binding and fingerprint. Card selection alone is not payment verification. Cash and Mada-on-collection orders stay pending until a cashier/admin explicitly transitions them to preparing, then queued printing can run; that action does not claim cash has been collected. Paid receipt success starts preparation, and no physical print is automatically retried after dispatch uncertainty.

POS `Config.routing` saves category-to-printer-ID arrays and reads legacy single strings. All enabled printers, including the first/cashier printer, can be selected per category. A category may target several printers. Receipt printers always receive one full receipt; kitchen printers receive their routed items once. Removing/disabling one destination retains the others; changing a printer template does not remove category membership. Roll out the updated POS client and callable together. No deployment or hardware verification is implied by source changes.

## Offer pricing models

Offers use the existing `offers` collection with `items: [{menuItemId, nameEn, nameAr, sizeId, qty}]` and `pricingType: "fixed" | "percentage"` (default fixed). Fixed bundles use a positive `offerPrice` below the regular total and require admin-configured sizes (`null` for unsized products). Percentage offers use numeric `discountPercent` greater than 0 and less than 100, with up to two decimals; row `sizeId` is null and customers explicitly choose any attached size. The discount applies only to configured products/quantities, including chosen size prices and default cooking additions; extras and unrelated cart items are excluded. One size choice covers the full row quantity. Full sizePrices override the base; only legacy catalogs use per-item/global additions. Percentage `offerPrice`/`originalPrice` are derived starting-price snapshots, never authoritative checkout inputs. Listings and incomplete selections show "From" prices using the cheapest remaining sizes; they do not preselect sizes in the form. Customers must complete required choices before adding.

The pure offer-pricing helper is mirrored in admin/mobile/web and checked against the POS shared implementation by focused tests. Percentage rates use integer basis points; each single-bundle total is rounded to the nearest halala, then multiplied by bundle quantity. Largest-remainder allocation splits a configured row into at most two unit-price lines where needed. Cart/order lines carry `offerId`, a distinct `offerGroupId`, `offerQty`, and `offerLineIndex`. Group quantity changes scale every constituent. `offerSizeChoices` recovers one consistent size per row from split lines for server validation and reorder. Size, cooking, and extra snapshots include stable IDs.

`submitCustomerOrder` re-reads offers, products, sizes and extras in the order/counter transaction, validates complete active groups, configured discount rates, and exact quantities/options/prices, and writes canonical snapshots/totals. Ordinary catalog prices are also verified so removing offer metadata cannot retain discounted prices. Stale/tampered carts fail with `failed-precondition` and `{reason: "cart-changed"}` before receipt allocation; clients explain how to remove/re-add affected lines. Reorders use current pricing and reject unavailable offers. Update the callable and customer/admin clients together; no rules/collection changes, dependencies, builds, or deployments are implied. This is the development contract, with no legacy fallback or data migration.

## Admin content and catalog presentation

- Admin `/app-settings` edits the mobile homepage hero and independent iOS/Android disabled, optional or forced store-update policies in `appSettings/mobile`. The app prompts only versions below the configured target; optional prompts can be dismissed, while forced prompts block app use. Enter a valid platform store URL and a published target version before enabling a policy. The release version comes from mobile `app.json` (`expo.version`).
- Admin Menu/Offers support image drops and handle/arrow gallery reordering (first image is the cover), category images, drag-and-drop category/product ordering, and editable Arabic/English size names. Mobile/web details show image carousels and share category and product ordering. Categories and their products follow saved positions, with natural Arabic name tie-breaks; featured products have their own order and section on the app homepage. Mobile receives these catalog updates live.
- Manual setup remains: publish the reviewed shared Firestore/Storage rules when authorized, release the changed clients, then enter hero content, gallery/category images, positions and store policies in admin. Rules sources are synchronized with POS. No dependencies, builds, deployments or live settings changes were made.

See [AGENTS.md](../AGENTS.md#admin-content-and-catalog-presentation) for fields, caching, security paths and rollout details.

Menu ? Arrange menu provides drag handles and up/down controls for category, per-category product, and app featured-section ordering. Save order commits the numbered list. Image editors also accept file drops. Feature a product in its edit form, then arrange it under Featured section. Normal category positions are independent of featured placement. Focused check: `node src/lib/catalog-order.test.mjs`.

## Pay-on-collection orders and operational updates

Customer checkout offers `cash` and `cardOnDelivery` ("(مدى) شبكة", collected using the employee's terminal). Online `card` remains separate and unavailable for new customer submissions. Customers/branch cashiers can edit quantities, notes and car details or cancel during the first 60 seconds before preparation. Active admins can correct/cancel later with a reason and immutable before/after history. The shared callables enforce ownership, branch, timing, revisions and print fences; direct client order updates are denied by the synchronized rules. Prepared-order edits require staff review and an explicit audited reprint.

Attendance supports manual shift starts while keeping prayer references. Monthly dates default to today and one calendar month earlier; employee/date filters apply equally to the table and XLSX export. Exports contain summaries, calculated attendance, raw punches, delays and deduction minutes; no monetary rate is invented.

The admin-only `/help` route inherits `AppShell` protection and provides categorized, searchable Arabic/English guides, expandable instructions, troubleshooting, page links and full/per-page tour replay. `src/lib/admin-guides.js` is the page registry shared by Sidebar, AdminWalkthrough and Help center; keep it aligned with UI routes. `src/lib/i18n/help-en.js` / `help-ar.js` supply identical guide IDs/structure through the main dictionaries. Search normalizes Arabic text and matches all query words across guide content. The walkthrough covers all eleven UI pages/topics, including sign-in guidance (without linking signed-in admins back to login). React Joyride 3.2.0 provides 42 spotlight steps, chapter selection, progress, previous/next, skip/close/Escape and full-guide links, preserving `admin_walkthrough_v1:{uid}` flags. The persistent AppShell host uses the v3 `useJoyride`/`onEvent` API and async `before` hooks to navigate and open tabs. Definitions/preparation live in `src/lib/admin-tour.js`; maintain `data-tour`, `data-tour-tab` and `data-tour-page` anchors. Only tabs are activated; highlighted action controls block interaction and nothing is saved. Sign-in guidance stays in the authenticated shell. Cancellable observers wait for page/tab targets; missing record controls fall back to headings, route failures provide retry/help, and external browser navigation ends the tour. Dependency/lockfile changes add React Joyride; no shared backend changes. Focused check: `node src/lib/admin-tour.test.mjs`.

Source changes do not deploy services or rules. Review the shared callable/rules/client rollout together when authorized. No builds, deployments, live changes or hardware acceptance were performed. See AGENTS.md for the contract and device limits.

## Shared mobile and website build-your-own cards

App settings manages optional `appSettings/mobile.builders.{areeka,masoub}` base menuItem links shared by mobile and website. Empty/missing means automatic standard ID/unique exact base-name matching; explicit deleted links never fall back. Configure sizes, cooking, extras, prices and stock on the real Menu products. Both clients open their existing item customizers and keep the shared order/printing contracts. Settings writes merge fields; menu subscription failures disable selectors with feedback and preserve links during unrelated settings saves. See [AGENTS.md](../AGENTS.md).

## Mada on collection

Checkout now offers `cardOnDelivery` ("(مدى) شبكة") alongside cash. It skips cash/change entry and collects payment in person with the employee's terminal, including branch pickup. POS staff accept these orders before preparation/printing; receipts and kitchen tickets remind them to bring the terminal. Online `card` keeps its verified-payment requirement. Audited edits, retries and admin reports retain the distinction. Release updated callables and clients together; no deployment was performed. See the shared payment contract in [AGENTS.md](../AGENTS.md).

## Size pricing and photos

Admin Menu supports either one price/calorie count or full prices and calories for each attached size. Each size can link to a gallery photo. Mobile/web use that photo in the customizer and cart, add preparation/extras to the selected price, and include extras and quantity in the calorie badge.

The catalog adds `sizePrices` and `sizeImages` alongside `sizeCalories`. Older catalog entries retain base-plus-surcharge pricing until edited/saved; Admin then maintains compatibility mirrors for older clients. Release updated `submitCustomerOrder` pricing with admin/mobile/web. Existing accepted orders and POS printing are unchanged. No rules change, bulk migration or native dependency is needed; source edits do not deploy or mutate live data.

## Customer push notifications

The customer mobile app (runtime 1.8.0) registers permitted native devices with `configureCustomerPush` in the shared Firebase project (POS Functions codebase, europe-west1). The server-only `customerPushDevices` collection associates an Expo token with its authenticated owner and language. `notifyCustomerOrder` watches existing order status transitions; it does not change orders, payments or printing. Foreground alerts are suppressed. Account → Promotion notifications controls a separate per-device opt-in; Offers → Send promotion calls `sendOfferPromotion` for an active offer and requires an active admin. Counts indicate Expo acceptance, not confirmed device delivery.

For rollout, deploy the three notification functions and the updated `deleteCustomerProfile` cleanup, configure APNs and FCM v1 push credentials for the customer EAS project, and release a new native customer binary plus the admin UI. Existing binaries cannot gain native push via OTA. Test a permitted device in foreground, background and after closing the app; confirm pickup/car-service text, sign-out and marketing opt-out. No Firestore rules change is needed.
