# DAYWALKER 5.22.3 — menu layout

Scope: the five user screenshots (archive filters, generator toolbar, Khammash/Durar/Hail navigation).

- Company tabs share the available width among visible buttons, with consistent padding, borders, typography and active/focus states. No columns are reserved for hidden tabs.
- Generator actions use an equal-width grid and 40 px minimum height. New group is the leading primary action; saved settings, quarter plans and group tools remain accessible.
- Archive filters retain all eight original IDs and handlers. Related fields are grouped into document scope, issue period and result sorting, with full-width customer/group fields and constrained input sizing.
- Changes replace existing core style rules and toolbar markup. No additional override stylesheet or runtime observer is introduced.
- The embedded company templates, generation engine, arithmetic, quarter logic, print pipeline and the 5.22.2 filename rules remain unchanged.

Qualification: Windows 2022/Electron. Existing generation/archive/count and PDF filename checks plus layout and real-click menu checks. Layout snapshots cover dark/light themes at 1100 and 1500 px. Synthetic fixtures; no physical printer. This is a scoped release check, not a claim that every possible environment or operation is error-free.

Delivery verification will record the successful workflow run, tested commit and exact ZIP hash below.

QA corrections made during qualification: appearance is changed using the actual theme button instead of reloading during a pending native dialog. The old randomized regression assertion requiring all eight cross-company invoices to differ was replaced with independent composition checks and the approved bounded moderate-diversity contract; application generation code was not altered.

Visual review correction: the Hail outer shell now sizes its first grid row to the actual document-type toolbar height, avoiding clipping/overlap. Company/quarter/sorting filters use full rows; date fields also use full rows so the year and calendar icon stay readable at the narrow width.

Verified delivery
- Windows run 38174716483: success; all 69 checks passed (25 menu/layout checks plus 44 related generation/archive/print checks).
- Tested commit: a0bf5ecd032cd93f4ac3430ca64c9a20d8977556
- ZIP SHA-256: 80a52255c005a0527aeeb9623e25a25f08eb44f8da23d9ba8570bd491054f1e4
- ZIP bytes: 164793470
- All 89 runtime/application manifest hashes verified after download. Only index.html and package.json differ from delivered 5.22.2. All embedded company sources and engine scripts are unchanged.
- Report embeds ten real Windows screenshots. Twenty snapshots were captured across the complete theme/width matrix.
