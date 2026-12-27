# Pakka Bill

**Every bill, a promise kept.** A private, browser-only purchase and warranty ledger for Indian households. Keep bills and warranty dates in one place, see what is still covered, and raise a clear repair complaint when something breaks — with no account, server, or cloud.

**Live demo:** https://akshathakrishnaet24.github.io/pakka-bill/

## Try it in 60 seconds

1. Open the live demo on a phone or computer and tap **Load sample data**.
2. Look at the ledger: one item is covered, one is ending soon and one has expired.
3. Tap **Something broke**, choose **Mixer Grinder**, describe a fault and pick the date it started.
4. See whether it is covered today, then switch the message to Hindi.
5. Copy the message, or open it in WhatsApp or email. Nothing is sent automatically.
6. Tap **Remove samples** when you are done.

## Problem it solves

Warranty cards and paper bills get lost, and people often discover a product is still under warranty only after the shop has already turned them away. Pakka Bill keeps purchases, bills, warranty end dates and complaint history in one local ledger, so a household always knows what is covered, when cover ends, and what to say when a product breaks.

It is built for a phone browser, works offline after the first visit, and is available in English and Hindi.

## Key features

- **Purchase ledger:** Save item name, purchase date and warranty length (the three required fields), plus optional category, brand, shop, price, serial number, support contact, notes, and a bill photo or PDF. Prices with paise show two decimals (`₹4,299.50`); whole rupees stay whole (`₹32,500`).
- **Warranty status at a glance:** Purchases are sorted with **still covered** items first (soonest ending first), then **expired** items (most recently expired first), labelled **Covered**, **Ending soon** or **Expired**. Search and status filters keep counts visible.
- **Receipt-style detail view:** Open any purchase for its warranty timeline, details, saved bill and complaint history.
- **Something broke flow:** Start from the home screen or a purchase record, describe the fault, choose when it started, and see whether it is covered today. The flow builds an editable complaint message in English or polite natural Hindi, then lets you copy it, open WhatsApp, or open email with the right recipient and encoded text. Nothing is sent automatically.
- **Complaint history:** Save complaints with **Open**, **In progress** or **Resolved** status, reopen the message, or delete after confirmation. Unresolved complaints are flagged on the home ledger, and deleting a purchase removes its complaints too.
- **Backup and restore:** Export purchases, bill files and complaints to one JSON file. Imports are fully validated before any write and run atomically, with **Merge** or **Replace** (after confirmation) choices.
- **Calendar reminders:** Download an `.ics` reminder for a covered item. It creates a single all-day event 30 days before warranty ends (or on the end date if that day has passed) with a display alert at 9 am on the reminder day. Not offered for expired items.
- **Sample data:** Load three realistic sample purchases and one complaint from the empty screen to explore the app. Sample cards are marked with a **Sample** badge and can be removed without touching your own records. Samples loaded by earlier versions can also be removed.
- **Installable offline app:** A service worker precaches the app shell, built assets, styles and locally bundled fonts, serves navigations network-first so updates arrive, and falls back to the cached app shell offline. It works at `/` or under a sub-path such as `/pakka-bill/` on GitHub Pages.
- **English and Hindi:** Switch the whole interface, dates, errors, dialogs and messages between English and Hindi. The language is remembered and the page `lang` attribute is updated.
- **Accessible and mobile-first:** Labelled controls, keyboard support, visible focus states, focus-managed confirmation dialogs, reduced-motion support, a compact single-row mobile header and touch targets of at least 44 × 44 px.

## How it was built with Kepler

Pakka Bill was made for First Orbit, the AiChargeLabs hackathon. The app code and its automated tests were written in four Kepler runs, using OpenCode with a DeepSeek model:

1. **Core:** purchases, bill files, warranty dates, search and filters.
2. **Something broke:** coverage check, English and Hindi complaint messages, and complaint history.
3. **Trust and polish:** backup and restore, sample data, calendar reminders, offline use and the full Hindi interface.
4. **Fixes:** phone layout, touch targets, app updates and the GitHub Pages workflow.

After each run the app was tested in a browser, and the problems found went into the next run's instructions. The commit history shows each run.

## Tech stack

- **React 19** with **TypeScript 5.9**
- **Vite 7** for development and static production builds
- **idb** for IndexedDB storage
- **Vitest** and **fake-indexeddb** for automated tests
- **Fontsource** locally bundled Fraunces, DM Sans and IBM Plex Mono fonts
- **PWA** manifest + hand-written service worker (no backend, database server or third-party API)

## Run locally

Requires **Node.js 20.19+ or 22.12+** and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (by default `http://localhost:5173`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build the production app to `dist/` |
| `npm run preview` | Serve the built production app locally |
| `npm run typecheck` | Run TypeScript in no-emit check mode |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

To test the production PWA locally, run `npm run build` and then `npm run preview`. The service worker only registers in production builds.

## Deployment

`.github/workflows/pages.yml` runs on pushes to `main` (and manually via **workflow_dispatch**). It installs dependencies with `npm ci`, runs the tests, builds the app and deploys `dist/` to GitHub Pages using the official Pages actions. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. Relative asset URLs and `base: './'` in `vite.config.ts` let the same build run from a project sub-path.

## How it works

### Privacy and storage

- Purchases, bill blobs and complaints live in **IndexedDB** (`pakka-bill` → `purchases` and `complaints`). The database upgrades from v1 to v2 by adding the complaints store without touching existing purchases.
- Bill files are stored locally as `Blob` objects; images preview inline and PDFs open from a local blob URL. Accepted types are JPG, PNG, WebP, GIF, HEIC/HEIF and PDF up to 12 MB per file. HEIC/HEIF files are downloaded/opened rather than previewed inline.
- The only `localStorage` value is the interface language (`pakka-bill-language`). It never contains purchases, bills or complaints.
- The service worker caches the app shell, assets, styles and fonts in Cache Storage (`pakka-bill-v2`). It removes older `pakka-bill-*` caches on activation, handles same-origin requests only, and leaves unrelated caches alone.
- There are no cookies, analytics, third-party requests or external API calls. WhatsApp and email are ordinary links opened only when tapped.

### Warranty dates

- Purchase dates are stored as local calendar dates in `YYYY-MM-DD` form and parsed as local dates, so time zones never shift a date.
- Warranty end = purchase date plus calendar months, clamped to the last day of a shorter month (`31 Jan 2026 + 1 month → 28 Feb 2026`; `29 Feb 2024 + 24 months → 28 Feb 2026`).
- **Expired:** ended before today. **Ending soon:** ends today or within 30 days. **Covered:** more than 30 days remain. The end date itself is still covered.
- The date rolls over while the app stays open: it refreshes on focus, visibility changes and every minute.
- A complaint fault date cannot be in the future or before purchase. A fault on or before the warranty end date counts as starting while covered, even if cover has since expired.

### Complaint messages and links

- Templates in `src/lib/complaints.ts` use saved details and omit missing optional fields cleanly. Covered items ask for repair/replacement under warranty; expired items politely ask about paid repair options without legal claims.
- The message body has no `Subject:` / `विषय:` line; the subject is used only in the email `subject` field.
- Support parsing in `src/lib/support.ts` uses a valid email for `mailto` and a 10-digit Indian mobile (adding `91` when needed) for `wa.me`. `1800` toll-free numbers open WhatsApp without a recipient.
- Hindi text and line breaks are encoded with `encodeURIComponent`. Copy, WhatsApp and email actions remind the user to attach the bill themselves.

### Samples, backups and reminders

- Sample dates are relative to today (`-60` days covered, 24 months back plus 10 days ending soon, `-400` days expired), and sample records carry `isSample: true`. Samples use realistic names, categories and initial-friendly labels with a single **Sample** badge. Removing samples deletes only sample purchases and their complaints, including entries loaded by earlier versions.
- Backup JSON has `app: "pakka-bill"`, `version: 1`, `exportedAt`, `purchases` and `complaints`. Bill files are serialized as `{ name, type, size, dataBase64 }`. Validation checks shape, version, dates, limits, duplicate IDs, complaint links, bill type, base64 and byte size before writing.
- Merge keeps existing records and upserts by ID; Replace clears purchases and complaints inside the same transaction. Both modes are atomic.
- Calendar reminders create one all-day `VEVENT` (`DTSTART;VALUE=DATE` and `DTEND;VALUE=DATE` for the next day) with escaped text, 75-byte line folding and a `VALARM` display alert (`TRIGGER:PT9H`, 9 am on the reminder date).

### Offline updates

`public/sw.js` caches the app shell under a versioned cache name (`pakka-bill-v2`), precaches built assets and CSS-referenced fonts, serves same-origin assets cache-first, and serves navigations network-first with `cache: 'no-store'`. Fresh navigation HTML updates both the scope root and `index.html` in the cache. `src/main.tsx` registers the worker with `updateViaCache: 'none'` and checks `registration.update()` on load; `skipWaiting()` and `clients.claim()` activate new versions promptly. New hashed assets and bumped cache names prevent returning users from being stuck on old files.

## Project structure

```text
.github/workflows/pages.yml  Build, test and deploy to GitHub Pages
public/
  manifest.webmanifest       PWA manifest (relative URLs for sub-path hosting)
  sw.js                      Offline service worker (v2 cache, fresh navigations)
  icons/                     App icons (192, 512, maskable 512, apple-touch-icon)
  favicon.svg
src/
  App.tsx                    Hash routing, ledger state, toasts, compact header
  main.tsx                   React root, bundled fonts, SW registration and update check
  i18n.tsx                   Language context, persistence, page lang/title, DB language sync
  styles.css                 Mobile-first visual system, touch targets, Hindi tracking fix
  types.ts
  components/
    HomeView.tsx             Hero, warranty watch card, search, filters, sample banner
    PurchaseCard.tsx         Ledger card with sample badge, 44px title link, complaint flag
    PurchaseDetail.tsx       Receipt-style detail view, timeline, bill, reminder, complaints
    BrokenFlow.tsx           Something broke flow: item, fault, date, coverage, message
    ComplaintHistory.tsx     Complaint list, status changes, reopen message, delete
    MessageActions.tsx       Copy, WhatsApp and email actions with attach-bill reminder
    PurchaseForm.tsx         Create/edit form, validation, bill upload
    BackupView.tsx           Export, validated import, Merge/Replace and confirmation
    ConfirmDialog.tsx        Native dialog with focus handling
    BillFileView.tsx         Bill thumbnails and previews
    StateViews.tsx           Loading, error and not-found views
    Icon.tsx                 Inline SVG icon set (including the backup tray/download icon)
  hooks/                     Hash route, local date and blob URL helpers
  lib/
    warranty.ts              Local-date and month-clamping warranty math
    purchases.ts             Sorting, search, filtering and counts
    complaints.ts            Fault-date validation, coverage, EN/HI templates, sections
    support.ts               WhatsApp/email recipients, encoded links, email subject
    backup.ts                Export, validation/parsing, atomic import, file naming
    samples.ts               Relative-date sample purchases and complaint
    ics.ts                   All-day calendar reminder with 9 am VALARM
    i18n.ts                  Complete English/Hindi catalogue
    validation.ts            Form validation and field building
    media.ts                 Bill type/size validation
    db.ts                    IndexedDB access (purchases + complaints, atomic import)
    format.ts / display.ts / timeline.ts
    *.test.ts                Vitest suites, including service worker lifecycle
```

## Testing

```bash
npm test
npm run typecheck
npm run build
```

The Vitest suite covers warranty date math, sorting/search/filter/count logic, form validation, bill validation, rupee/paise formatting, complaint coverage and EN/HI message templates, email/WhatsApp link encoding and recipients, backup validation and round-tripping, atomic imports, sample dates and legacy sample removal, `.ics` reminder output including the 9 am alarm, English/Hindi key completeness, the Something broke numbering fix, IndexedDB upgrade/cascade delete, and service worker cache-update/offline behaviour.

## Environment variables

No environment variables or secrets are required. Pakka Bill is a static front-end app; all user data stays in the browser's IndexedDB and Cache Storage. The GitHub Pages workflow uses only the built-in `GITHUB_TOKEN` provided by GitHub Actions.

## Known limitations

- Records are scoped to one browser profile on one device; there is no account sync across devices. Use **Backup & restore** to move or copy a ledger.
- Clearing site data, resetting the browser, or using a discarded private session removes the local ledger unless you exported a backup first.
- The app is a client-side hash-routed SPA (`#/`, `#/new`, `#/purchase/:id`, `#/edit/:id`, `#/broken`, `#/broken/:id`, `#/backup`), so it needs no server rewrites and works on static hosts such as GitHub Pages.
- Service worker offline support requires HTTPS or `localhost`; it registers only in production builds.
- Sample data is for exploring the app and is not tied to real purchases.
- Do not commit real bills or personal details to this repository; keep your own data in your browser.
