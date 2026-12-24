> Public repository: https://github.com/zhuoqs/cdas-query-workbench
>
> **Download:** Open the [latest release](https://github.com/zhuoqs/cdas-query-workbench/releases/latest), download the installation ZIP under Assets, extract it and load its extension directory. Public downloads do not require a repository invitation.
>
> **Release history:** [CHANGELOG.md](CHANGELOG.md). Keep the manifest version, documentation and GitHub release synchronized for future versions.
# CDAS Query Workbench 0.5.11: native XLSX, CSV and TXT downloads

Batch buttons show scope and group count. Workbench exports the selected execution batch; the original-page capture tab exports its retained records with independent SQL, statistics and responses. Single-result buttons still export one result.

Optional confirmation supports spaced Ant Design labels while preserving submission guards. complete indicates retained response completeness; inspect hasMoreResult/allRowsComplete for pagination. Captures retain 50 history entries and 20 response bodies, without inferring original-script completeness. Save results before reloading the extension and refreshing CDAS. Verify version 0.5.11. See [fix notes](docs/2026-12-11-v057-fix-en.md).

Wait up to five seconds for an already-confirmed dialog to close before the next statement. Preserve unknown-dialog guards and the 500-statement cap. See [fix notes](docs/2026-12-14-v059-dialog-en.md).

## Adjustable layout and small screens

Drag the separator below the SQL editor to adjust its height. Arrow keys adjust the focused separator; double-click restores the default. Editor height persists locally.

Collapse or expand the executed SQL preview with its new button, or resize the expanded preview vertically from its bottom corner. Header controls maximize/restore the window and hide/show the sidebar.

The main query column scrolls vertically, buttons wrap, and the result table keeps a usable minimum height. Scroll down to reach results on smaller windows; horizontal scrolling remains inside the table.

Save current results, reload the new extension directory in the browser extension manager, refresh CDAS and verify version 0.5.6. Refresh clears in-memory rows. Existing queries, batch exports and function-reminder preferences continue to work.

Local fixture coverage includes 1366×768, 1280×720, 1024×600, 800×600 and 640×480. Production database verification is not included.
# CDAS Query Workbench 0.5.5: optional function reminder handling

The new checkbox next to Run is off by default. With it disabled, a recognized function reminder is shown inside the workbench with the submitted SQL and Continue/Cancel actions. Both local timers pause during confirmation and restart afterward. Opting in automatically clicks the original function reminder's confirm button for the current workbench submission. The preference persists only in this browser profile and cannot change during execution.

Recognition requires the exact normalized reminder text and title, a unique actionable button, unchanged original editor SQL and an active submission with no intervening query request. Pre-existing function dialogs block new submissions. Unknown approval or permission dialogs remain untouched. Existing query callbacks, authorization and manual exports remain in use; no interface replay is introduced.

Save current results, reload the unpacked extension, then refresh CDAS and verify 0.5.5. Refresh discards in-memory result rows. Disabling automatic result downloads from 0.5.4 is preserved.

Verification uses local fixtures. Production dialog DOM is unavailable; common Ant Design, Element and iView containers are supported based on screenshot text. Unrecognized or ambiguous dialogs stay on the original page. Native window.confirm and cross-origin frames are not handled.

# CDAS Query Workbench 0.5.4

Automatic downloads on query completion are removed regardless of saved export preferences. Manual copy/download and Codex export remain available. Reload the extension and refresh CDAS after saving existing results. On an existing older page, uncheck its Codex file option to disable automatic downloading.

# CDAS Query Workbench 0.5.4

Partial batch export: Copy/Download batch results works independently of the Codex option and remains available when the selected query failed. It includes prior successful rows, errors, completeness and unsubmitted count. Keep the last two batches in page memory only; refresh clears the caches. The batch limit is 500; template 1.0.1 avoids UNION for CDAS compatibility. Table/history display limits remain unchanged and do not truncate the separate batch-export cache.

## Issue templates

Open “问题模板” in the header, select environment, module and contract mode, enter the contract number and required month, then generate a new query tab. Generation preserves existing drafts and never executes SQL. The user must verify the database selected in CDAS and explicitly run queries. The environment is an annotation, not a connection selector or verification.

Six versioned templates cover identity/mapping, missing claim contracts, missing clauses, missing writeoffs, plan/writeoff differences and missing monthly confirmation amounts. Identity queries always inspect both contract sources; subsequent queries respect the selected mode. Unknown and coexisting modes use deduplicated GUID sets. Legacy clauses use the latest active maintenance task.

Both environments generate SELECT only, without temporary tables, session variables or mutations. Test mode adds reproduction/comparison guidance, not repair execution. Each statement is capped at 200 rows; hitting this limit requires narrowing scope. Monthly advance tables may not exist and a missing table is not evidence of missing business records. These templates are adapted from archived SQL and have passed local generation and browser fixtures only, not target GoldenDB or production validation.

Each template contains version, status, steps, historical cases and source paths. Monthly confirmation GUID is optional; without it the template checks only contract-level upstream evidence. A provided GUID must be verified by the operator against the intended scope. Do not sum repeated claim-header amounts across clause rows or infer usable balances from raw claim amounts.

SQL/result bundles and optional Codex batch exports include immutable execution-time template metadata. Editing generated SQL removes the association for subsequent executions; existing execution snapshots remain intact. Codex export stays opt-in and downloads locally without uploading. Maintain the catalogue in `extension/templates.js`, shared by the extension and offline preview; see `docs/模板维护约定.md` for the Chinese maintenance guide.

Supported: Chrome, Chromium-based Microsoft Edge, and 360 Secure Browser in Speed Mode. Keep the browser current and permit the extension on `cdas.paas.chinaunicom.cn`. 360 Compatibility Mode uses the IE engine and cannot reliably run this Manifest V3 extension; switch the site to Speed Mode. Enterprise extension policies may require administrator approval. Older browsers without crypto.randomUUID use a local fallback ID.

Install the unpacked `extension` directory through Chrome/Edge's extensions developer mode. Refresh the authenticated CDAS tab, select the database in the original platform, and open the floating workbench. Only the configured HTTPS origin on port 10225 activates the bridge.

Open `preview.html` for a clearly labeled offline demo with fixed synthetic rows. This does not establish production connectivity.

Optional Codex batch file: the `Generate Codex batch file` checkbox is off by default and its preference is local to this browser profile. When enabled, a fully successful batch downloads one JSON containing each SQL statement, status, statistics, fields and all returned rows, including batches longer than the 20-result display cache. Failed or stopped batches do not auto-export. A complete cached batch can also be exported manually. The file stays in local browser downloads; it is not uploaded to Codex or injected into a conversation. Attach/open it in Codex yourself and state the analysis request. Query results may contain production data; only enable when sharing is authorized.

The extension writes SQL into exactly one recognized original editor and clicks exactly one recognized original execution control. CDAS retains responsibility for authentication, approval, database selection, SQL parsing, metadata, and query parameters. It never replays the supplied payload or reuses tableNames/sqlId for a new statement. UI detection currently supports accessible CodeMirror/Ace/Monaco instances and explicitly identified SQL textareas; production DOM compatibility still requires installation verification. Fail closed on ambiguity and allow original-page execution with passive result capture.

Multiple statements: enter semicolon-separated SELECT/read-only WITH queries and click Execute once. A lexical splitter preserves semicolons in quoted values, identifiers and comments. Empty segments are ignored. Validate the entire script before the first submission; reject writes, unclosed quoting and executable comments. Maximum 50 statements per batch. Keep the original script in the editor and an immutable batchScript/batchId/batchIndex/batchTotal snapshot per execution. Each statement has independent results and statistics; select history to view/export it. SQL+result download contains the selected result and the original full script, not all batch result bodies.

Only dispatch the next statement after the owned success response. The bridge waits up to 5 seconds for the original execution button to recover and clicks once. Failures, Stop remaining, an 8-second no-request warning, or 90-second unresolved wait discard the remaining queue. The active server query is never cancelled. Late results update their own record without restarting the batch. Refresh does not resume execution. Editing/switching tabs never changes the frozen script. For approval or errors, resolve the original platform condition and explicitly execute the remaining statements in a new tab. Result bodies still have a 20-result memory cap, so split longer batches and export promptly. When captured request SQL is missing, use response.sql to populate history, never the current editor draft.

Up to 20 query tabs retain separate SQL drafts and execution histories. Drafts auto-save after 200 ms; chrome.storage.local stores SQL and bounded execution metadata, never result rows or credentials. Named SQL library entries are shared across pages in the same browser profile. Loading a saved SQL creates an independent copy. Workspace keys combine a per-page session ID with browser tab identity (background.js) to isolate duplicated/opener tabs while allowing refresh recovery. SQL library also offers recovery copies of other/closed page drafts; export .sql for migration. Closing a query tab removes its current workspace draft, so save desired SQL first.

Execution snapshots retain the submitted SQL independently from later edits. Histories show time, status, elapsed time, row/column counts; result panels show SQL and captured database. Keep 50 execution records per query tab and the most recent 20 result bodies per page in memory. Refresh restores metadata, not row bodies. SQL+result export bundles both. Rendering uses bounded local pages (normally 200 rows or fewer for wide tables), but exports cover the complete captured response. No automatic backend pagination or inference from total=5000.

Core uses a linear SQL tokenizer for formatting-tolerant correlation, preserving literal/identifier distinctions. Read-only INSERT()/REPLACE() functions are allowed while write statements are rejected. Bridge reads original XHR/fetch/form/JSON/Request bodies; it never replays payloads. Owner correlation excludes requests already started before the submission. One outstanding workspace execution per original page; editing other tabs remains available. Connection/export notices do not overwrite execution progress. Warn after 8 seconds without a query request; after 90 seconds retain a waiting-confirmation state. Ending local wait does not cancel server execution or auto-retry. Actual production function performance remains unverified.

JSON retains original values; TSV escapes special content and neutralizes formula prefixes. Excel downloads a native .xlsx with explicit text cells preserving IDs, leading zeros and formula-like text. Limits: 16384 columns, 1048575 data rows, 32767 characters per cell. Invalid XML characters or oversized data recommend JSON without truncation. CSV and tab-delimited, header-bearing TXT use UTF-8 BOM, quote field delimiters/newlines/quotes and protect formula prefixes. Excel can auto-convert CSV numbers/dates; prefer XLSX for identifiers. All three download the selected single response. Original page remains accessible for approval and errors.

Verification: Node 20+ `node --test tests/core.test.cjs tests/batch.test.cjs`; set CDAS_PLAYWRIGHT to the Playwright package directory if needed, then run `node tests/browser.test.cjs` and `node tests/v02.test.cjs` and `node tests/batch-browser.test.cjs`. Browser tests route requests to local fixtures; never to production.

Upgrade by overwriting the existing extension directory and reloading that extension, then refresh CDAS tabs. Do not run both versions. Export existing SQL before uninstalling: uninstall clears extension storage. Rollback: reload v0.2.0-source-backup's extension and refresh CDAS. No database/service changes. See docs/superpowers/plans/2026-11-30-batch.md and its -zh.md counterpart.


0.5.4 exports incomplete batches. See docs/2026-12-01-v052-fix-en.md. Export before refreshing; result rows are held only in page memory.

0.5.4 isolates external requests and retains batch export access. See docs/2026-12-01-v053-fix-en.md.





