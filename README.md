# DAYWALKER — actual Windows QA

This private test branch tests DAYWALKER on Windows, using the original 5.21.5 baseline and the verified 5.21.6 layout candidate on a GitHub-hosted Windows 2022 machine. It uses Playwright's Electron driver, real Chromium rendering, the production preload/IPC, SQLite and Preferences. The complete original application is reconstructed from binary chunks. Its SHA-256 and every application file are verified. The Electron executable must match the original DAYWALKER.exe byte for byte before launch.

Synthetic fixtures are inserted through the application's data APIs in a separate `DAYWALKER_TEST_DATA` directory. No customer data is included. Controls under test are operated through Playwright UI actions; API fixture setup and API-only assertions are identified in the report. The production generator is not replaced or mocked.

The packaged executable has a different PE resource section from official Electron. All program code sections match. `qa/reconstruct-exe.cjs` applies the original header and resource bytes and copies the unchanged sections into their original positions. It checks the official base SHA-256 and requires the reconstructed output to match the supplied original DAYWALKER.exe SHA-256 exactly; the identity gate is retained.

Each run uploads JSON results, screenshots, renderer errors, a Playwright trace, an inventory of controls and any generated PDFs. A failed preparation or startup is a failed run, not a pass. Run this branch from Actions or push a test revision. There is no manual button checklist for the user.

## Honest scope

The first run targets startup, fresh data, fixed Q3 2026 quarter plans, generation, unlocked controls, company changes retaining inputs, new groups, profiles, save/restart persistence and actual PDF rendering. It is an initial regression suite, **not proof that every command has passed**. Inventory entries without an explicit test remain untested. Physical printers, native OS file dialogs, all company editor commands and a broad statistical generator-diversity comparison still require dedicated cases. No test result is claimed before an actual successful run.

## Current candidate

5.21.6 fixes clipped generator amounts at the minimum window width. The baseline files are verified before applying this small layout/version patch, and the resulting files must match recorded SHA-256 values. The generator worker and client are byte-identical to 5.21.5. In the shared application controller, only the full-clear handler changed; the generator code within that controller is unchanged. Baseline run 3 passed 20/21 cases (the failed PDF harness case was subsequently repaired); baseline run 4 passed 49/51 cases. Run 4 found an actual amount-layout defect and a test selector error in the products navigation check. Neither baseline was certified for client handoff. Further backup, restore, authorization and stress cases are being added.


Run 18 completed 119 operational cases, but independent PDF analysis then caught a Hail issue-time mismatch after editing. Passing UI tests alone does not approve the output. The candidate now synchronizes Hail date/QR metadata on load/save and clears it for new/cloned/deleted records. The Windows workflow independently decodes actual PDF QR codes and compares amount, VAT and issue time to saved invoices. A failed PDF audit fails the run.
