# Pakka Bill

**Every bill, a promise kept.** A private, browser-only purchase and warranty ledger. Keep the bill, remember the purchase date, and know exactly when each warranty ends.

## What it does

- Save purchases with item name, purchase date, and warranty length (the three required fields), plus optional category, brand, shop, price, serial number, support contact, notes, and a photo or PDF of the bill. Prices with paise show two decimals (for example `₹4,299.50`), while whole rupees stay whole (`₹32,500`).
- See every purchase with **still covered** items first (soonest ending first), followed by **expired** items (most recently expired first), with a clear **Covered**, **Ending soon**, or **Expired** status.
- Search by item, category, brand, shop, serial number, or support contact and filter by warranty status. Counts stay visible on every filter.
- Open a receipt-style purchase record with a warranty timeline, full details, and the attached bill.
- Start a **Something broke** flow from the home screen or from a purchase record: pick the item (already chosen from a record), describe the fault, choose the date it started, and see whether the item is covered today with its end date and days left. If the fault started while covered but the warranty has since ended, the app says so and mentions it in the message.
- Build an editable complaint message in **English** or natural, polite **Hindi** (Devanagari) from the saved details. Missing details are left out with no blank labels or placeholders; expired items politely ask for paid repair options instead of claiming warranty. Switching language after editing warns before replacing the edits.
- Copy the message, open it in WhatsApp using a `wa.me` link, or open it in email using a `mailto` link. Hindi text and line breaks are URL-encoded correctly. Valid support emails and WhatsApp-usable mobile numbers are used as recipients (10-digit Indian mobiles get `91`); 1800 toll-free numbers open WhatsApp without a recipient. Nothing is sent automatically, and the app reminds you to attach your bill yourself.
- Save each complaint to the item's history with its date, fault, message, and status (**Open**, **In progress**, or **Resolved**). Change the status, reopen the message, or delete a complaint after confirming. Items with an unresolved complaint are marked on the home screen, and deleting a purchase also deletes its complaints.
- Edit any purchase or delete it with a confirmation step.
- Everything works in the browser with no account, backend, or external API calls.

## Privacy and storage

Pakka Bill keeps all data on the device where you use it:

- Purchase records and attached bills are stored in **IndexedDB** (`pakka-bill` → `purchases`), and complaints are stored in the `complaints` store in the same database.
- The database upgrades safely from version 1 to version 2 by adding the complaints store without touching existing purchases or bills.
- Bills are stored as `Blob` files, not uploaded anywhere. Image bills preview inline; PDF bills open from a local blob URL.
- WhatsApp and email buttons are ordinary links opened only when you tap them; the app never sends messages or files automatically and does not call any external API.
- The app does not use cookies, `localStorage`, analytics, or third-party requests. Fonts are bundled locally.
- Because storage belongs to one browser profile on one device, records do not sync across browsers or devices. Clearing site data, resetting the browser, or using a temporary/private session that is discarded will remove the ledger. There is no export or backup feature yet.

**Accepted bill files:** JPG, PNG, WebP, GIF, HEIC/HEIF, or PDF, up to 12 MB per file. Browsers cannot preview HEIC/HEIF inline, so those are shown as an attached file that opens separately.

## Getting started

Requires Node.js (20.19+ or 22.12+) and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (by default `http://localhost:5173`).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build the production app to `dist/` |
| `npm run preview` | Serve the built production app locally |
| `npm run typecheck` | Run TypeScript in no-emit check mode |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## How warranty dates work

Warranty logic lives in `src/lib/warranty.ts`.

- Purchase dates are stored only as local calendar dates in `YYYY-MM-DD` form and parsed as local dates, so time zones and UTC offsets never shift a date.
- The warranty end date is the purchase date plus the given number of **calendar months**, clamped to the last day of the target month when that month is shorter. For example:
  - `31 Jan 2026` + `1 month` → `28 Feb 2026`
  - `31 Jan 2026` + `13 months` → `28 Feb 2027`
  - `29 Feb 2024` + `24 months` → `28 Feb 2026`
- Status rules, using the local date at the time the app is open:
  - **Expired** — the warranty ended before today.
  - **Ending soon** — the end date is today or within the next 30 days (`0–30` days left).
  - **Covered** — more than 30 days remain.
  - The warranty end date itself is still covered.
- The home ledger puts still-covered items first (including ending-soon items), ordered by warranty end date ascending (soonest first). Expired items come after them, ordered by warranty end date descending (most recently expired first). Ties are broken by item name, then id. The date rolls over while the app stays open: it refreshes on focus, on tab visibility changes, and every minute.
- Complaint fault dates cannot be in the future or before the purchase date. A fault date on or before the warranty end date counts as starting while covered, even if the warranty has since expired.

## How complaint messages and links work

- Message templates live in `src/lib/complaints.ts` and use saved purchase details: item name, optional brand, serial number and shop (omitted cleanly when missing), purchase date, warranty end date, days left, fault description, and fault start date. Covered items ask for repair or replacement under warranty; expired items politely ask about paid repair options and make no legal claims.
- Support-contact parsing lives in `src/lib/support.ts`. A valid email is used for `mailto`; a 10-digit Indian mobile number (or one already prefixed with `91`/`+91`) is used for `wa.me`, adding `91` when needed. `1800` toll-free numbers are never used as WhatsApp recipients, so WhatsApp opens without a recipient instead.
- `wa.me` and `mailto` payloads encode Hindi text and line breaks with `encodeURIComponent`. Copy, WhatsApp and email actions never send anything automatically; the user is reminded to attach the bill themselves.
- Each complaint saves its created date, fault, fault start date, message, language, and status (`open`, `in-progress`, or `resolved`). Deleting a purchase removes its complaints in the same IndexedDB transaction.

## Project structure

```text
src/
  App.tsx                 Hash routing, load/save/delete state, toasts
  components/
    HomeView.tsx          Hero, warranty watch card, search, filters, empty states
    PurchaseCard.tsx      Ledger card with unresolved-complaint flag
    PurchaseDetail.tsx    Receipt-style detail view, timeline, complaint history, delete section
    BrokenFlow.tsx        Something broke flow: item, fault, date, coverage, message editor
    ComplaintHistory.tsx  Complaint list, status changes, reopen message, delete confirmation
    MessageActions.tsx    Copy, WhatsApp, and email actions with attach-bill reminder
    PurchaseForm.tsx      Create/edit form, validation, bill upload
    ConfirmDialog.tsx     Native dialog for confirmations (delete purchase/complaint, replace edits)
    BillFileView.tsx      Bill thumbnails and previews
    StateViews.tsx        Loading, error, and not-found views
    Icon.tsx              Inline SVG icon set
  hooks/                  Hash route, local date, and blob URL helpers
  lib/
    warranty.ts           Local-date and month-clamping warranty math
    purchases.ts          Sorting, search, filtering, counts
    complaints.ts         Fault-date validation, coverage, English/Hindi templates
    support.ts            WhatsApp/email recipient parsing and encoded links
    validation.ts         Form validation and field building
    media.ts              Bill type/size validation
    db.ts                 IndexedDB access via idb (v2: purchases + complaints)
    format.ts / display.ts / timeline.ts
    *.test.ts             Vitest suites
  styles.css              Mobile-first visual system
```

Built with React 19, TypeScript, Vite, `idb`, and Vitest. Typography uses locally bundled Fraunces, DM Sans, and IBM Plex Mono via Fontsource.

## Testing

```bash
npm test
npm run typecheck
npm run build
```

The Vitest suite covers warranty date math (including leap years, month-end clamping, and the 30-day status boundaries), sorting/search/filter/count logic (including still-covered-first and recently-expired-first ordering), form validation, bill file validation, rupee/paise formatting, complaint date validation and coverage, complaint templates in English and Hindi for covered, expired, covered-when-it-broke and missing-detail cases, WhatsApp and email link encoding and recipient rules, and the IndexedDB upgrade/cascade delete using `fake-indexeddb`. The full create/read/edit/delete, bill upload, IndexedDB persistence, routing, complaint flow, and responsive flows (including the compact 375 × 812 home layout with purchases) are also verified in a headless browser at 375 px and 1440 px widths.

## Notes and limitations

- Records are scoped to a single browser profile; there is no account sync, export, or import yet.
- The app is a client-side single-page application using hash routes (`#/`, `#/new`, `#/purchase/:id`, `#/edit/:id`, `#/broken`, `#/broken/:id`), so it can be hosted on any static file host without server rewrites.
- No real bills or personal details belong in the repository; keep your own data in your browser.
