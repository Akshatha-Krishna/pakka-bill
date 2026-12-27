# Pakka Bill

**Every bill, a promise kept.** A private, browser-only purchase and warranty ledger. Keep the bill, remember the purchase date, and know exactly when each warranty ends. Works offline as an installable app and in English or Hindi.

## What it does

- Save purchases with item name, purchase date, and warranty length (the three required fields), plus optional category, brand, shop, price, serial number, support contact, notes, and a photo or PDF of the bill. Prices with paise show two decimals (for example `₹4,299.50`), while whole rupees stay whole (`₹32,500`).
- See every purchase with **still covered** items first (soonest ending first), followed by **expired** items (most recently expired first), with a clear **Covered**, **Ending soon**, or **Expired** status.
- Search by item, category, brand, shop, serial number, or support contact and filter by warranty status. Counts stay visible on every filter.
- Open a receipt-style purchase record with a warranty timeline, full details, and the attached bill.
- Start a **Something broke** flow from the home screen or from a purchase record: pick the item (already chosen from a record), describe the fault, choose the date it started, and see whether the item is covered today with its end date and days left. If the fault started while covered but the warranty has since expired, the app says so and mentions it in the message. Visible sections are numbered `01`, `02`, `03` without gaps as items are chosen.
- Build an editable complaint message in **English** or natural, polite **Hindi** (Devanagari) from the saved details. Missing details are left out with no blank labels or placeholders; expired items politely ask for paid repair options instead of claiming warranty. Switching language after editing warns before replacing the edits. The complaint message language is a separate choice from the interface language.
- Copy the message, open it in WhatsApp using a `wa.me` link, or open it in email using a `mailto` link. Hindi text and line breaks are URL-encoded correctly. Valid support emails and WhatsApp-usable mobile numbers are used as recipients (10-digit Indian mobiles get `91`); 1800 toll-free numbers open WhatsApp without a recipient. Nothing is sent automatically, and the app reminds you to attach your bill yourself. The message body has no `Subject:` / `विषय:` line; the subject appears only in the email subject field.
- Save each complaint to the item's history with its date, fault, message, and status (**Open**, **In progress**, or **Resolved**). Change the status, reopen the message, or delete a complaint after confirming. Items with an unresolved complaint are marked on the home screen, and deleting a purchase also deletes its complaints.
- **Backup and restore:** export every purchase, bill file and complaint to one JSON backup file. Import checks and validates the whole file before changing any data, explains a damaged or wrong file, and asks the user to choose **Merge** (keeps current records, adds/updates matching IDs) or **Replace** (clears this browser's ledger first) with a confirmation warning before replacing. Imports run in one IndexedDB transaction, so a failed import leaves existing data untouched.
- **Sample data:** load sample entries from the empty screen, with dates relative to today so there is a covered item, an ending-soon item, an expired item and one complaint. Samples are clearly marked and only samples can be removed, leaving the user's own records, bills and complaints untouched.
- **Calendar reminders:** download an `.ics` file with an all-day event 30 days before the warranty ends. If that day has already passed, the reminder uses the warranty end date instead. It is not offered for expired items.
- **Installable PWA:** includes a web manifest, proper app icons, and a service worker that caches the app shell, assets, styles and locally bundled fonts so the app opens and works offline after the first visit. Relative asset URLs and service-worker registration make it work under a sub-path such as `/pakka-bill/` on GitHub Pages.
- **Languages:** switch the whole interface between English and Hindi, including statuses, dates, errors, dialogs and empty states. The choice is remembered, the page `lang` attribute is updated, and Hindi copy uses simple, natural wording.
- **Accessibility:** labelled inputs and controls, full keyboard use, visible focus outlines, focus-managed confirmation dialogs that return focus on close, good contrast, reduced-motion support, and touch targets of at least 44px.
- Edit any purchase or delete it with a confirmation step.
- Everything works in the browser with no account, backend, or external API calls.

## Privacy and storage

Pakka Bill keeps all data on the device where you use it:

- Purchase records and attached bills are stored in **IndexedDB** (`pakka-bill` → `purchases`), and complaints are stored in the `complaints` store in the same database.
- The database upgrades safely from version 1 to version 2 by adding the complaints store without touching existing purchases or bills.
- Bills are stored as `Blob` files, not uploaded anywhere. Image bills preview inline; PDF bills open from a local blob URL.
- The only value kept in `localStorage` is the interface language choice (`pakka-bill-language`). It never contains bills, purchases or complaints.
- The production service worker caches app files in the browser's Cache Storage so the app opens offline. It only handles same-origin requests.
- WhatsApp and email buttons are ordinary links opened only when you tap them; the app never sends messages or files automatically and does not call any external API.
- The app does not use cookies, analytics, or third-party requests. Fonts are bundled locally with Fontsource.
- Because storage belongs to one browser profile on one device, records do not sync across browsers or devices. Clearing site data, resetting the browser, or using a temporary/private session that is discarded will remove the ledger. Use **Backup & restore** to keep a portable copy.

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

## Backup, samples and reminders

- **Backup format:** JSON with `app: "pakka-bill"`, `version: 1`, `exportedAt`, `purchases` and `complaints`. Bill files are serialized as `{ name, type, size, dataBase64 }` and rebuilt as `Blob` files on import. Backups are validated end to end (shape, version, dates, limits, duplicate IDs, complaint-to-purchase links, bill type, base64 and byte size) before any database transaction starts.
- **Import modes:** Merge keeps existing records and puts incoming records by ID; Replace clears purchases and complaints inside the same transaction before putting the backup. Both modes run atomically, so any failure aborts the transaction and leaves the prior data intact.
- **Sample dates:** relative to today (`-60` days for covered, 24 months back plus 10 days for ending soon, `-400` days for expired) and sample records carry `isSample: true`. Removing samples deletes only those purchases and their complaints.
- **Calendar reminders:** reminder day is `warrantyEnd - 30 days`, or `warrantyEnd` when that day is already in the past. Expired items return no reminder. The `.ics` file contains a single all-day `VEVENT` with `DTSTART;VALUE=DATE` and `DTEND;VALUE=DATE` (the next day), escaped text and 75-byte line folding.

## PWA and offline use

- `public/manifest.webmanifest` declares the app name, theme colours and 192px, 512px and maskable 512px icons; `public/icons/apple-touch-icon.png` covers iOS home screens.
- `public/sw.js` precaches `index.html` and the built assets referenced from it, discovers font files referenced by the bundled CSS, serves same-origin assets cache-first, and falls back to the cached app shell for navigations while offline.
- `index.html`, the manifest, icons and scripts use relative URLs (`./`). Vite is configured with `base: './'`, and the service worker is registered relative to `document.baseURI`, so the same build works at `/` or at a sub-path such as `/pakka-bill/` on GitHub Pages.

## Languages and accessibility

- `src/lib/i18n.ts` holds every interface string in English and Hindi, including validation errors, storage errors, status labels, dialogs, backup and sample flows, dates and empty states. `src/i18n.tsx` remembers the language in `localStorage`, sets `document.documentElement.lang` and `document.title`, and keeps database error messages in sync with the selected language.
- Dates are formatted in the selected interface language; the complaint message keeps its own English/Hindi picker so the interface language and the outgoing message language can differ.
- Inputs have labels, errors use `role="alert"` and `aria-invalid`/`aria-describedby`, confirmation dialogs use native `<dialog>` with labelled/described content and focus restoration, the route change moves focus to `<main>`, and touch targets are at least 44px. Layout is designed mobile-first for 375px screens and checked in both English and Hindi.

## How warranty dates work

Warranty logic lives in `src/lib/warranty.ts`.

- Purchase dates are stored only as local calendar dates in `YYYY-MM-DD` form and parsed as local dates, so time zones and UTC offsets never shift a date.
- The warranty end date is the purchase date plus the given number of **calendar months**, clamped to the last day of the target month when that month is shorter. For example:
  - `31 Jan 2026` + `1 month` → `28 Feb 2026`
  - `31 Jan 2026` + `13 months` → `28 Feb 2027`
  - `29 Feb 2024` + `24 months` → `28 Feb 2026`
- Status rules, using the local date at the time the app is open:
  - **Expired** - the warranty ended before today.
  - **Ending soon** - the end date is today or within the next 30 days (`0-30` days left).
  - **Covered** - more than 30 days remain.
  - The warranty end date itself is still covered.
- The home ledger puts still-covered items first (including ending-soon items), ordered by warranty end date ascending (soonest first). Expired items come after them, ordered by warranty end date descending (most recently expired first). Ties are broken by item name, then id. The date rolls over while the app stays open: it refreshes on focus, on tab visibility changes, and every minute.
- Complaint fault dates cannot be in the future or before the purchase date. A fault date on or before the warranty end date counts as starting while covered, even if the warranty has since expired.

## How complaint messages and links work

- Message templates live in `src/lib/complaints.ts` and use saved purchase details: item name, optional brand, serial number and shop (omitted cleanly when missing), purchase date, warranty end date, days left, fault description, and fault start date. Covered items ask for repair or replacement under warranty; expired items politely ask about paid repair options and make no legal claims.
- The generated message contains no `Subject:` / `विषय:` header line, so copy, WhatsApp and the email body start with the greeting. The subject is built by `getComplaintSubject` and used only in the email `subject` query field.
- Support-contact parsing lives in `src/lib/support.ts`. A valid email is used for `mailto`; a 10-digit Indian mobile number (or one already prefixed with `91`/`+91`) is used for `wa.me`, adding `91` when needed. `1800` toll-free numbers are never used as WhatsApp recipients, so WhatsApp opens without a recipient instead.
- `wa.me` and `mailto` payloads encode Hindi text and line breaks with `encodeURIComponent`. Copy, WhatsApp and email actions never send anything automatically; the user is reminded to attach the bill themselves.
- Each complaint saves its created date, fault, fault start date, message, language, and status (`open`, `in-progress`, or `resolved`). Deleting a purchase removes its complaints in the same IndexedDB transaction.

## Project structure

```text
public/
  manifest.webmanifest    PWA manifest (relative URLs for sub-path hosting)
  sw.js                   Offline service worker (app shell, assets, CSS fonts)
  icons/                  App icons (192, 512, maskable 512, apple-touch-icon)
  favicon.svg
src/
  App.tsx                 Hash routing, load/save/delete/import state, toasts, language switch
  main.tsx                React root, locally bundled fonts, service worker registration
  i18n.tsx                Language context, persistence, page lang/title, DB language sync
  styles.css              Mobile-first visual system, focus, dialog, 44px touch targets
  types.ts
  components/
    HomeView.tsx          Hero, warranty watch card, search, filters, empty states, sample actions
    PurchaseCard.tsx      Ledger card with sample badge and unresolved-complaint flag
    PurchaseDetail.tsx    Receipt-style detail view, timeline, bill, calendar reminder, complaint history
    BrokenFlow.tsx        Something broke flow: item, fault, date, coverage, message editor
    ComplaintHistory.tsx  Complaint list, status changes, reopen message, delete confirmation
    MessageActions.tsx    Copy, WhatsApp, and email actions with attach-bill reminder
    PurchaseForm.tsx      Create/edit form, validation, bill upload
    BackupView.tsx        Export, validated import, Merge/Replace choice and confirmation
    ConfirmDialog.tsx     Native dialog with focus handling for confirmations
    BillFileView.tsx      Bill thumbnails and previews
    StateViews.tsx        Loading, error, and not-found views
    Icon.tsx              Inline SVG icon set
  hooks/                  Hash route, local date, and blob URL helpers
  lib/
    warranty.ts           Local-date and month-clamping warranty math
    purchases.ts          Sorting, search, filtering, counts
    complaints.ts         Fault-date validation, coverage, English/Hindi templates, section numbers
    support.ts            WhatsApp/email recipient parsing, encoded links, email subject
    backup.ts             Backup export, full validation/parsing, file naming
    samples.ts            Relative-date sample purchases and complaint
    ics.ts                All-day calendar reminder generation
    i18n.ts               Complete English/Hindi message catalogue and translator
    validation.ts         Form validation and field building
    media.ts              Bill type/size validation
    db.ts                 IndexedDB access via idb (v2: purchases + complaints, atomic import, sample deletion)
    format.ts / display.ts / timeline.ts
    *.test.ts             Vitest suites
```

Built with React 19, TypeScript, Vite, `idb`, and Vitest. Typography uses locally bundled Fraunces, DM Sans, and IBM Plex Mono via Fontsource.

## Testing

```bash
npm test
npm run typecheck
npm run build
```

The Vitest suite covers warranty date math (including leap years, month-end clamping, and the 30-day status boundaries), sorting/search/filter/count logic, form validation, bill file validation, rupee/paise formatting, complaint date validation and coverage, complaint templates in English and Hindi for covered, expired, covered-when-it-broke and missing-detail cases (including the removed subject line), email/WhatsApp link encoding and recipient rules, backup validation and bill-file round-tripping, atomic merge/replace imports with rollback on failure, sample dates/statuses and sample-only removal, `.ics` reminder dates and output, English/Hindi key and placeholder completeness, the Something broke section numbering fix, and the IndexedDB upgrade/cascade delete using `fake-indexeddb`.

## Notes and limitations

- Records are scoped to a single browser profile; there is no account sync. Use **Backup & restore** to move a ledger to another browser or device.
- The app is a client-side single-page application using hash routes (`#/`, `#/new`, `#/purchase/:id`, `#/edit/:id`, `#/broken`, `#/broken/:id`, `#/backup`), so it can be hosted on any static file host without server rewrites, including under a sub-path.
- No real bills or personal details belong in the repository; keep your own data in your browser.
