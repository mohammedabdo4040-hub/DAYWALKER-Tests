# DAYWALKER 5.22.2

Requested print filenames:
- One invoice: customer name - invoice number.pdf.
- One group or multiple groups, within one company or across companies: customer name - Riyadh print day (YYYY-MM-DD).pdf.
- Individual vouchers use the voucher number; voucher groups use the printing day.
- Existing customer/day folders are preserved. Exclusive creation adds -2, -3 on collisions; no company, category or time suffix is added.

Only print-archive.cjs (filename function and removal of unused labels) and package.json change compared with the exact 5.22.1 artifact. The full index.html, generator, workers, quarter rules, database code, print rendering/dialog services and templates stay byte-identical.

A focused Windows workflow verifies 12 naming rules, 16 generator/archive/count regressions, 9 real print-dialog/PDF-folder scenarios and 7 exact on-disk filename checks. This is focused qualification for a filename-only change, not a claim to rerun the 105-case previous suite. Physical printers are not exercised.

Verified delivery
- Windows run 38172541636: success; all 44 checks passed.
- Tested commit: 2a02353c8c4e67245b69600b6fc2f0c0ecf1b606
- ZIP SHA-256: 30528a3aa665a3322c264a1496b524921b2153b640553bb357504dce90b6224d
- ZIP bytes: 163472052
- All 89 runtime/application manifest hashes verified locally after download. Only the two stated production files differ from the delivered 5.22.1 ZIP.
