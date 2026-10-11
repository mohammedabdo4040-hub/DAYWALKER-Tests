# DAYWALKER 5.22.1

Customer printing folders: Prints / customer name / YYYY-MM-DD. Dates use Asia/Riyadh at print submission; document dates are not used for the folder. Customers create a folder only after a successful committed customer write. Abort does not create it. Deleting or renaming a customer never deletes existing printed files.

Normal print-dialog PDF saving is automatic. One customer across companies produces one ordered PDF; multiple customers produce one PDF per customer with only that customer's selected pages. Combined preview and physical print ordering remain unchanged. The existing original-page mapping is carried from the annotated document to the native print service. Mixed-customer output fails closed if Chromium PDF page counts do not match that mapping. Paper, scale, orientation, grayscale and selected page range are preserved.

Paths sanitize Windows-reserved/invalid names and append a deterministic suffix when sanitization changes a name, preventing collisions. Writes use exclusive create, fsync and fresh filenames for reprints. Both dialog and isolated PDF-only service use the same archive helper. No old Prints folders are moved.

Protected generator, worker and quarter scripts remain byte-identical; embedded invoice/voucher templates unchanged. SQLite implementation is unchanged: committed customer writes are observed by the existing main IPC boundary. Folder creation failures are logged separately and cannot pretend the already-committed customer save failed; printing surfaces filesystem errors.

Validation: ten folder logic cases plus nine actual Windows/Electron UI and PDF scenarios, alongside the previous 86 regression checks. No physical printer is claimed tested. The test uses synthetic data only.

The first Windows run passed normal invoices/vouchers and reprints, then rejected a synthetic mixed-client document whose unbounded heading margins created extra physical pages. The synthetic fixture now bounds its headings/sheets, and a separate mixed-client test uses the real company invoice templates. The production pagination guard was retained unchanged.

## Final verification

Windows run 38168862133 completed successfully on tested commit `54b70f5c7a6157db174d7acef94f888fdca5d4c9`. All 105 checks passed. 89 application/runtime files matched the manifest; clean archive contains no Data, Prints, Profile or Backup.

Delivered full ZIP is byte-identical to the CI-produced ZIP. SHA-256: `59cd16cc2e139d551ad9589908256870c25140f5b72d312cf40ec7807240cd7a` (163807714 bytes). The separately delivered Arabic HTML report adds independently rendered PDF examples and actual relative save paths. Independent pypdf parsing verified page counts, customer separation and 901/903 versus 902 page order.
