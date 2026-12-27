# Pakka Bill

**Every bill, a promise kept.** A private, browser-only purchase and warranty ledger. Keep the bill, remember the purchase date, and know exactly when each warranty ends.

## What it does

- Save purchases with item name, purchase date, and warranty length (the three required fields), plus optional category, brand, shop, price, serial number, support contact, notes, and a photo or PDF of the bill.
- See every purchase sorted by warranty end date, soonest first, with a clear **Covered**, **Ending soon**, or **Expired** status.
- Search by item, category, brand, shop, serial number, or support contact and filter by warranty status. Counts stay visible on every filter.
- Open a receipt-style purchase record with a warranty timeline, full details, and the attached bill.
- Edit any purchase or delete it with a confirmation step.
- Everything works in the browser with no account, backend, or external API calls.

## Privacy and storage

Pakka Bill keeps all data on the device where you use it:

- Purchase records and attached bills are stored in **IndexedDB** (`pakka-bill` → `purchases`).
- Bills are stored as `Blob` files, not uploaded anywhere. Image bills preview inline; PDF bills open from a local blob URL.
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
- The home ledger always sorts by warranty end date ascending (soonest first), with ties broken by item name. The date rolls over while the app stays open: it refreshes on focus, on tab visibility changes, and every minute.

## Project structure

```text
src/
  App.tsx                 Hash routing, load/save/delete state, toasts
  components/
    HomeView.tsx          Hero, warranty watch card, search, filters, empty states
    PurchaseCard.tsx      Ledger card
    PurchaseDetail.tsx    Receipt-style detail view, timeline, delete section
    PurchaseForm.tsx      Create/edit form, validation, bill upload
    ConfirmDialog.tsx     Native dialog for delete confirmation
    BillFileView.tsx      Bill thumbnails and previews
    StateViews.tsx        Loading, error, and not-found views
    Icon.tsx              Inline SVG icon set
  hooks/                  Hash route, local date, and blob URL helpers
  lib/
    warranty.ts           Local-date and month-clamping warranty math
    purchases.ts          Sorting, search, filtering, counts
    validation.ts         Form validation and field building
    media.ts              Bill type/size validation
    db.ts                 IndexedDB access via idb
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

The Vitest suite covers warranty date math (including leap years, month-end clamping, and the 30-day status boundaries), sorting/search/filter/count logic, form validation, bill file validation, formatting, and timeline progress. The full create/read/edit/delete, bill upload, IndexedDB persistence, routing, and responsive flows are also verified in a headless browser at 375 px and 1440 px widths.

## Notes and limitations

- Records are scoped to a single browser profile; there is no account sync, export, or import yet.
- The app is a client-side single-page application using hash routes (`#/`, `#/new`, `#/purchase/:id`, `#/edit/:id`), so it can be hosted on any static file host without server rewrites.
- No real bills or personal details belong in the repository; keep your own data in your browser.
