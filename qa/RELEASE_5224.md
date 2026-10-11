# DAYWALKER 5.22.4 — unified invoice editors

The three company invoice screens now share one layout module. Original input elements and handlers are moved into common sections: document state, date/number/customer, expandable customer and document details, invoice items, totals, and a fixed two-column action dock. Company-specific numbering, invoice identity, and print templates stay intact.

Hail's redundant invoice/voucher bar is hidden while editing an invoice. Voucher access remains in document options, and the type bar returns in voucher mode. Archive and backup remain reachable from the additional document options. The Hail customer field displays the loaded customer directly and uses a datalist connected to the original saved-customer selection handler.

The common stylesheet owns layout and theme across all three editors. Hail's existing render function only schedules a summary refresh through its existing financial API; no second calculation engine is introduced. There are no new persistent mutation observers or recurring polling loops. Readiness polling is bounded and stops after installation.

## Integrity

- Generator, moderate cross-company variation, quarter allocation, finance calculations, and print source markup are unchanged.
- Khammash and Durar embedded sources remain byte-identical to 5.22.3.
- Hail invoice source has one render-notification insertion; its voucher source is unchanged.
- Clean Windows package includes no saved Data, Prints, or test fixtures.

## Validation

Windows 2022/Electron workflow: `.github/workflows/unified-editors.yml`.

The release gate checks generator batches and performance, invoice/voucher PDF output and filenames, menus and archive filters, and the new editor. New editor coverage includes actual customer selection, adding/removing an item, discount changes, durable save and reload, new invoices, voucher access, repeated navigation, two themes, and window widths 1100/1500. Hail's new-invoice check uses a fixture date with available numbering capacity rather than depending on the current day's time-slot availability.

Automated screenshots are embedded in the Arabic report. These are focused release/regression checks with synthetic data; they do not certify every possible workflow or a physical printer.

## Verified delivery

- Tested commit: `0190543b467018d63cb8f94e12f5b9b10b4a7576`
- Successful Windows run: `38178309914`
- 86 checks passed, including 17 new editor checks.
- 9 screenshots embedded in the Arabic HTML report.
- Package manifest and every runtime file hash verified after download.
