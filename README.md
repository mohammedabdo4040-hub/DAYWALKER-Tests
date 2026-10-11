# DAYWALKER — actual Windows QA

This private test branch tests DAYWALKER on Windows, using the original 5.21.5 baseline and the verified 5.21.7 printing candidate on a GitHub-hosted Windows 2022 machine. It uses Playwright's Electron driver, real Chromium rendering, the production preload/IPC, SQLite and Preferences. The complete original application is reconstructed from binary chunks. Its SHA-256 and every application file are verified. The Electron executable must match the original DAYWALKER.exe byte for byte before launch.

Synthetic fixtures are inserted through the application's data APIs in a separate `DAYWALKER_TEST_DATA` directory. No customer data is included. Controls under test are operated through Playwright UI actions; API fixture setup and API-only assertions are identified in the report. The production generator is not replaced or mocked.

The packaged executable has a different PE resource section from official Electron. All program code sections match. `qa/reconstruct-exe.cjs` applies the original header and resource bytes and copies the unchanged sections into their original positions. It checks the official base SHA-256 and requires the reconstructed output to match the supplied original DAYWALKER.exe SHA-256 exactly; the identity gate is retained.

Each run uploads JSON results, screenshots, renderer errors, a Playwright trace, an inventory of controls and any generated PDFs. A failed preparation or startup is a failed run, not a pass. Run this branch from Actions or push a test revision. There is no manual button checklist for the user.

## Honest scope

The first run targets startup, fresh data, fixed Q3 2026 quarter plans, generation, unlocked controls, company changes retaining inputs, new groups, profiles, save/restart persistence and actual PDF rendering. It is an initial regression suite, **not proof that every command has passed**. Inventory entries without an explicit test remain untested. Physical printers, native OS file dialogs, all company editor commands and a broad statistical generator-diversity comparison still require dedicated cases. No test result is claimed before an actual successful run.

## Earlier candidate 5.21.6

5.21.6 fixes clipped generator amounts at the minimum window width. The baseline files are verified before applying this small layout/version patch, and the resulting files must match recorded SHA-256 values. The generator worker and client are byte-identical to 5.21.5. In the shared application controller, only the full-clear handler changed; the generator code within that controller is unchanged. Baseline run 3 passed 20/21 cases (the failed PDF harness case was subsequently repaired); baseline run 4 passed 49/51 cases. Run 4 found an actual amount-layout defect and a test selector error in the products navigation check. Neither baseline was certified for client handoff. Further backup, restore, authorization and stress cases are being added.


Run 18 completed 119 operational cases, but independent PDF analysis then caught a Hail issue-time mismatch after editing. Passing UI tests alone does not approve the output. The candidate now synchronizes Hail date/QR metadata on load/save and clears it for new/cloned/deleted records. The Windows workflow independently decodes actual PDF QR codes and compares amount, VAT and issue time to saved invoices. A failed PDF audit fails the run.


### Reviewed candidate and evidence (11 October 2026)

- Candidate index SHA-256: `2549882ebf189765660476cb3f1825c48e75d864db0b555d777d6633885cd41d`.
- Windows operational run [38122963046](https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38122963046): 119 passed, 0 failed. The workflow's initial PDF audit failed because its reader used Windows cp1252 for UTF-8 JSON, not because an operational case failed.
- Independent Windows PDF recheck [38123645043](https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38123645043): success, using the exact original artifacts after checking candidate identity and operational results. 12 production PDFs / 29 pages / 12 invoice QR codes match saved totals, VAT and issue times.
- The UTF-8 reader is fixed. The separate evidence workflow allows rechecking unchanged output without rerunning the application. Update `qa/recheck-pdfs.json` with the intended source run, artifact and exact candidate hash before using it on another run. Documentation/report-only changes do not trigger the full desktop suite; workflow changes can be exercised through `workflow_dispatch`.
- Seven application defects are documented in the illustrated report; generator worker and client are unchanged, and the controller differs only in the full-clear handler. No claim of every command, physical printer or machine configuration being certified.


### Printing update 5.21.7

The shared archive printing path preserves generation-group order for invoices and linked vouchers, including successive groups from the same company. A secure in-app dialog provides an actual PDF preview, installed-printer selection, standard/custom paper sizes, orientation, margins, scale, ranges, color, copies, collate and duplex. Combined PDF export preserves the same order. Printer options remain subject to the installed driver.

The Windows suite adds interleaved four-group fixtures, actual print-dialog operation and independent output checks. The PDF audit checks every resized page for searchable text, dimensions, voucher numbers and invoice QR order against stored records. Native save dialogs are substituted only to select synthetic output paths automatically; no paper is sent to a physical printer.

Run 20 exposed frame reloads while changing paper size, rasterized grayscale text and a generic scale-validation error; these were fixed before approval. Async database conditions now use awaited polling, since the automation library treated a returned Promise as truthy before resolving its boolean value. This correction does not change product-deletion application code.

The generator worker/client remain identical; compared with 5.21.6, only archive printing changed inside the shared generator controller.


### Final 5.21.7 verification

Windows run [38127485035](https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38127485035), commit `cf994262c47fa3945af0d52ce573793c3290392d`, completed the operational suite and independent Windows PDF audits successfully. Run 21's customer-edit assertion read the name before saving completed; waiting for persistence in all three companies fixed the test without changing application files.

The new combined PDF evidence has 13 invoice pages (10 matching QR codes), 10 voucher pages in matching group order, and a two-page 220×310 mm grayscale subset. The original production PDF audit covers another 12 documents / 29 pages / 12 invoice QR codes. Tested index SHA-256: `32073c191a44af8c084346539103af4ec67246a44b0f756977d9efca0c444512`; extra print-module hashes are recorded in `qa/candidate.json` and the evidence identity manifest.
