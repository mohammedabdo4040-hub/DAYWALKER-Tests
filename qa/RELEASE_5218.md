# DAYWALKER 5.21.8 — verified release

Tested application commit: `d2a653f80eaff5d114ad9193204f646c85aa05b1`.
Windows workflow run: `38135286663`; job: `114457791563`.
Complete application artifact: `11700677887`; evidence artifact: `11700318591`.
Delivered ZIP: `DAYWALKER_5.21.8_Full.zip`, 164073403 bytes.
SHA256: `fb993f72fad59482c19bf51b951403683f66d71b929196fecc0af91eb96da043`.

## Changes

- Integrates the native Windows dialog focus repair proved by the prior diagnosis. It restores Chromium input focus once after a native alert/confirm closes, with a trusted Desktop IPC bridge and no periodic focus stealing.
- Main window close asks `هل تريد إغلاق البرنامج؟` with `موافق` / `لا`. Default and Escape are No. Duplicate prompts are prevented. SQLite closes at `will-quit`, not `before-quit`, so cancelled application exit keeps storage usable.
- Product/customer sidebar badges now update from the central catalogue and deduplicated customer browser data. Revision guards discard stale count responses; updates are event driven and debounced.
- Archive groups are expanded initially with company, customer, identifier, invoice count and total. Adds group search, meaningful dropdown labels, active group styling and bounded scrolling. Company/quarter filters apply to group cards; reset clears group search too.
- Arabic document action labels are centered and kept on one line at 1100px and 1500px window widths.
- Build assertions preserve generator functions, generation/save functions, both smart worker scripts, the print runtime and archive print preparation. No generator diversity policy was changed.

## Verified

34 native Windows mouse/keyboard checks without Playwright/CDP/DevTools: actual customer popup opens, number field typing, save and new-group confirms, switching companies, product search, main X confirmation, No/Escape keeping the program responsive, generation after cancelled exit, and Yes exiting the process.

15 functional Windows checks use production Electron/SQLite with synthetic fixtures: 8 invoices and 100000 net per company, arithmetic and composition invariants, shared customer count once across three companies, count changes after add/delete, count persistence after reload, archive group search/reset/invoice/voucher navigation (8 vouchers), grouped printing order, and button layout at both widths. No console errors or failed checks.

All 91 packaged files were verified against the package manifest after download. The full runtime is included. Data, profile, backup, prints and QA instrumentation are excluded. `QA_SUMMARY_AR.html` inside the ZIP contains the illustrated report.

## Cross-company generator finding — intentionally not changed

Synthetic case: 40 matching available products, 2–4 rows, 8 invoices, 100000 net, Jul–Sep 2026, one shared customer, the same retained seed. Wait for each group to finish saving before switching companies.

In final runs 7 and 8, all eight product compositions and row-count sequences matched between Khammash, Durar and Hail. Dates were not identical, with some overlapping days. Run 6, which switched after invoice writes before complete group-save acknowledgement, produced differing Durar compositions. Retaining settings includes `dwpSeed`; history is queried per company, so there is no global cross-company non-repetition guarantee. The existing New Group action refreshes the seed, but cannot guarantee disjoint products/dates. Do not claim this release fixes cross-company repetition or changes the diversity algorithm.

## Scope and limits

This is a verified targeted release, not proof that every state of the whole application is bug-free. No physical printer was tested. Synthetic fixtures do not cover every customer database or every nested document dialog.

The initial archive test incorrectly assumed all saves and archive filters had settled. The final test waits for the persisted group and cleared preview, then explicitly resets archive filters before checking the all-groups view. Native task dialog text uses DirectUI; the native check verifies the actual Arabic buttons and dialog, while the exact question is visible in the captured screenshot.
