# DAYWALKER 5.21.9 — moderate cross-company variety

Tested commit: `61aeca87ea99a8d2cd1feb6048e0ef59597a3feb`.
Windows run: https://github.com/mohammedabdo4040-hub/DAYWALKER-Tests/actions/runs/38143456624

## Behavior

Each generation receives a fresh random seed while retaining the customer's
inputs, selected product pool, amount, item-count bounds and period. Only the
latest saved group with the same invoice count in another readable company is
used for the new cross-company comparison. One changed product or item count
is sufficient; common products and dates remain allowed. Local company product
IDs, reordered rows, invoice numbers and quantity-only changes do not disguise
identical product compositions.

The existing attempt budget is not increased. After the first valid candidate,
at most one additional attempt is used if needed. Partial overlap is accepted
and described in the preview status; a complete group copy is rejected even if
its invoices are reordered. A forced copy with no product alternatives exits
before the solver. The reference is re-read before save; validation precedes
all invoice, voucher and group writes. Reference data is read from actual groups
and invoices, without a separate persistent exclusion database.

Only `index.html` and `package.json` differ from the verified 5.21.8 application.
Finance, solver/worker, date/number planning, print runtime and data-core code
are protected by exact comparisons. The executable, main/preload dialog focus
repair, exit confirmation, archive and templates remain in the full package.

## Verification

69 passing checks: 34 native Windows mouse/keyboard checks, 16 functional
release checks, 7 edge scenarios and 12 policy/syntax checks. Edge scenarios
include ten reloads, one product/one date, a one-item change at the same fixed
amount and date, a forced-copy refusal, reuse of older products, and save-time
revalidation after the reference invoice changes. All three 8-invoice groups
used the same 100000 net target and preserved inputs. Durar and Hail each
differed in all 8 corresponding compositions from the latest other-company
reference, using one attempt.

Engine-clock times on the same Windows runner, milliseconds:

| Company | 5.21.8 | 5.21.9 |
| --- | ---: | ---: |
| Khammash | 627 | 762 |
| Durar | 459 | 688 |
| Hail | 380 | 528 |

Mean: 489 ms before, 659 ms after. These are three samples per version, not a
universal performance guarantee. The impossible-copy case returned in 24 ms;
the ten reload checks returned in 26–31 ms each. No console errors were recorded.

During test development, an async storage predicate was incorrectly used with
`waitForFunction`, allowing tests to advance before saving finished. The final
harness waits synchronously for completed-save UI state and a cleared preview,
then awaits storage reads and verifies the intended company. Timing uses the
same internal engine clock in both versions. Earlier incomplete runs are not
the release qualification.

Synthetic data was used. This is not exhaustive proof for every dataset or
physical printer. No paper printer was connected.

## Delivery

`DAYWALKER_5.21.9_Full.zip`: 164654261 bytes, 91 entries.
SHA-256: `743a2071995e08b3b4f3f7fc09d2ea879bde6724b0b7b4063bea47a174710436`.
The package has no user/test databases or saved quarter configuration. It
contains the complete runtime, Arabic first-use instructions, illustrated HTML
report and a manifest of every application file. Every packaged hash was checked
against the tested release, and ZIP CRCs were verified after download.
