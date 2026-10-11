# DAYWALKER 5.22.0

## Scope

Fix the reported quarter capacity and generator interface defects, plus the small company navigation labels shown in the additional screenshots. The existing Windows release remains a clean full application; this is not an Android port.

- Quarter capacity may now decrease as well as increase: expected count × 2. Optional explicit import end remains supported. Existing invoice exclusion, manual voucher collision, and used later-quarter movement checks still reject unsafe changes before writing settings.
- Preview updates capacity/end immediately, is marked unsaved, and does not write settings. Invalid input clears proposed capacity/end and disables save. Reload clears input-invalid markers.
- Base stays 2026-Q3. Subsequent quarters derive their start and capacity from the base.
- The refresh command is a normal text button, no longer a 34px icon button.
- Existing advanced-settings grid rules use intrinsic content row heights and scrolling. No new override stylesheet is added.
- Shared screen-only frame styles give Khammash, Durar and nested Hail tab labels 14px centered text. Hail needs the existing #hhParityTabs selector specificity.

## Protection

`release-5220.cjs` accepts only the verified Windows/LF 5.21.9 baseline hashes. It proves the full generator controller, workers, invoice allocation/validation functions remain byte-identical. Print runtime changes only its reported release version (5.21.9 to 5.22.0), with executable logic identical. All 25 large embedded assets/template payloads are unchanged. Only index.html and package.json are edited; native executable/storage/printing files remain unchanged.

## Verification

`quarter-unit.cjs --baseline` reproduced expected=2000, start=18500 retaining a 40000 capacity. New tests expect capacity=4000 and end=22499. Seven production-code logic cases cover three companies, future years, invoices, vouchers, used quarters, and invalid values.

`quarter-ui.cjs` exercises live preview without writes, save/reload persistence in all three companies, quarter navigation, four viewport/zoom/theme scenarios, full and partial expansion, and actual company tab clicks. Native Electron capturePage is used for complete raster screenshots at non-default zoom; Playwright screenshot cropped the image at the old CSS viewport dimensions.

Regression suites retained: native Windows mouse/keyboard focus and close confirmation, generator arithmetic/diversity/save, counts, archive, grouped print ordering, limited-product pools and save revalidation.

First candidate run 38163272139 exposed that Hail's specific navigation rule overrode the generic shared type rule. Corrected before release. Initial UI checks already passed quarter persistence and generator layout. Qualification requires the final complete Windows run; no claim of exhaustive testing across all customer data or physical printers.

Additional geometry run 38163686515 exposed an off-screen modal at a 1100×760 window and 125% zoom (top -242.75 CSS px). The advanced overlay now uses the visible workspace bounds and resizes with the workspace, so the close button is not lost while the underlying batch panel scrolls. Partial-expansion native screenshots also reproduce the original section overlap before the intrinsic-row correction.

One UI test attempted to render Hail quarters before its repository completed startup after reload. The screenshot correctly reported repository-not-ready, while the screen was still initializing. The harness now waits for the quarter boot hook and repository readiness before persistence assertions and records per-frame readiness on failure. This is a harness readiness gate, not a claim that all possible initialization delays are eliminated.

## Final qualification and delivery

Windows run 38164266257 completed successfully for application commit `95f267ad7f760fbeef97a096fcfe33ef1b6c5f4f`. All 86 checks passed (34 native input, 16 functional, 7 edge variety, 12 variety unit, 7 quarter logic, 10 quarter UI). All 88 packaged application/runtime files matched the tested release manifest. No customer/test data is included.

The delivered ZIP was repacked only to correct report wording about the print runtime version, add small-window screenshots, and clarify migration/startup limits. No application bytes changed. Delivered ZIP SHA-256: `c163987da3d4047f179f3ac437fae551d1cf9a812d754ce1271114a4309c00a7` (164457911 bytes).

Existing plans are not silently rewritten at startup. Re-save the expected count in base quarter 2026-Q3 to apply the corrected capacity after moving existing Data.
