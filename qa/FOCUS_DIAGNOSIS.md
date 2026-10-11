# Native Windows input freeze — 2026-10-11

The 5.21.7 regression suite did not prove that native customer popups open or that
Windows keyboard input reaches editable fields after JavaScript dialogs.

## Reproduction

- Baseline commit: `7069a48f61c092b458611e669a5d46af5a3647bd`
- Run: https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38131838147
- Native recording and evidence artifact: `11698384867`.
- Runtime: original executable, verified 5.21.7 application; Windows Server 2022.
- No Playwright/CDP/DevTools. Synthetic fixture plus passive DOM telemetry only;
  mouse/keyboard and confirmation buttons operated by Windows input.

Count entry and customer popups work at startup and after generating eight
invoices. After accepting the save confirmation, count entry fails and customer
popups do not open. The problem persists across Durar and Hail. The same happens
after both cancellation and acceptance of the new-group confirmation. Product
search also cannot accept typed text.

The main Win32 window remains foreground and enabled. The field is enabled,
not inert, and is its own center hit-test target. No blocking HTML overlay is
open, but `document.hasFocus()` is false. Switching to Notepad and returning
restores input without restarting DAYWALKER.

Important: arrow/End-key changes to a closed select can still succeed. In the
baseline run, seven typed-input checks failed and six photographed customer
popups were absent, even though keyboard option-change checks passed.

## Narrow repair and verification

- Tested repair commit: `7d8f5b5240fa81b21ddf824e08fef1fa1878f1c8`
- Run: https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38132207013
- Evidence artifact: `11700160200`.
- Result: **26 targeted checks passed, 0 failed, no diagnostic runtime errors**.
- Native popup existence is now explicitly checked, separately from its value.

`focus-repair.cjs` adds a trusted synchronous Desktop IPC focus restoration after
native alert/confirm completion, preserving the original dialog return value.
It acts only on Windows and a visible, active, non-minimized app window. It does
not periodically force focus. Same-origin template frames use the same lifecycle
adapter. The complete generator controller and both worker scripts remain byte
identical; their hashes are in `focus-repair-identity.json`.

This is a verified diagnostic repair on an isolated branch, **not a released
desktop build**. A release must apply this repair to the candidate, update the
release identity/version and test its release payload. All application features,
every Windows version, actual printers and the user's database are not certified
by these targeted checks. No user business data was accessed or modified.

`build-focus-report.py` assembles the Arabic comparison, actual screenshots and
two native screen recordings from downloaded run 3 / run 4 evidence. Diagnostic
scripts and source are retained here; evidence is delivered separately.
