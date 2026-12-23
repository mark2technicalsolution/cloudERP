# Backend issues for retail workflows

**Not fixed - backend untouched.**

21 December 2026 · 11 records, 4 High and 7 Medium. No Critical or Low. The impact column names the affected frontend feature. Each row gives the source check, impact, recommendation and estimated effort. S means a local change, M a coordinated contract change, L a workflow or data change. Findings are from source, with no live writes or database queries. The frontend report includes the full method comparison and unused-operation candidates. Counterpart entries describe the same end-to-end incident from different sides.

Paths below are relative to these source roots.

- I = `inventory/src/main/java/com/erp/inventory/modules/`
- A = `account-main/src/main/java/com/erp/account/modules/`
- UI = `ERP/src/`

## Security

| ID | Severity | Area and evidence | Verified behavior | Feature and shop impact | Suggested fix | Effort |
|---|---|---|---|---|---|---|
| B01 | High | Approval attribution · I/openingstock/dto/request/OpeningStockRequest.java:21–28, I/openingstock/service/serviceImpl/OpeningStockServiceImpl.java:92–98,237–242, I/openingstock/mapper/OpeningStockMapper.java:17–21 | Followed request mapping into the saved entity. Status is retained when supplied and otherwise defaults to APPROVED. The service checks approval dates but does not derive the approver from the current actor here. UI/api/inventory/openingStocks.js:64–72 even drops the approver fields. | Opening stock history cannot reliably explain who approved a count from this path. External enforcement and actual saved identities are Unverified. | Derive identity and time server-side on an authorized transition, test the stored audit record and reject contradictory status input. | M |
| B02 | Medium | Operational logs · I/stock/service/serviceImpl/InventoryStockServiceImpl.java:65–82 | Read the INFO statements for each stock addition. They include company, location, batch, quantity and unit cost. | Receiving and stock initialization copy commercially sensitive costs into operational logs. Log access and retention are Unverified. | Use a correlation ID and outcome at INFO. Restrict any necessary detail to a controlled audit trail. | S |

### B01 · Phase 3 serial entry and approval identity for F15

Quick entry and the document form now send selected serial IDs and omit client approver identity and time. Quick entry also omits the approval status. The existing service may still default to APPROVED. The UI cannot establish who actually approved a balance. Derive the authenticated actor and timestamp on an authorized server transition, reject conflicting inputs and verify persisted attribution. Confirm the posting boundary described in B03 before relying on approval status.

**Not fixed - backend untouched.**

### B02 · Phase 1 session follow-up for F23

The original B02 stock logging finding remains open. This additional session note tracks the backend dependency requested for F23.

The frontend now separates credentials from callback destinations, removes session query parameters before rendering the route or recording a return destination, and preserves server cookie flags in Vite development and preview. Password recovery and email verification retain their separate one-time token. A legacy JWT link can still initialize a browser-readable session cookie, and the existing login, code exchange and company-selection paths still support browser-readable credentials. History replacement cannot erase the initial HTTP request.

**Backend work needed**

1. Have SSO exchange a short-lived, single-use authorization code server-side and issue Secure, HttpOnly cookies with explicit scope and a SameSite policy appropriate to the deployed callback flow. Stop placing bearer and refresh credentials in redirect URLs. Redact credential parameters from gateway and application logs.
2. Support cookie-only identity, company selection, renewal and logout through the gateway. Rotate refresh credentials, expire session cookies on logout, and enforce protection against cross-site requests on state-changing endpoints.
3. Verify login, refresh, deep links, tenant switching, session expiry and logout in a production-like HTTPS environment. Then remove browser token storage and legacy query ingestion in a coordinated client release.

**Not fixed - backend untouched.**

## Data integrity

| ID | Severity | Area and evidence | Verified behavior | Feature and shop impact | Suggested fix | Effort |
|---|---|---|---|---|---|---|
| B03 | High | Posting lifecycle · I/openingstock/service/serviceImpl/OpeningStockServiceImpl.java:80–98,180–215 and I/workflow/document/OpeningStockWorkflowAdapter.java:90–132 | Traced APPROVED movement creation, addStock and OPENING_STOCK_POSTED. The callbacks for rejection, cancellation and return only save status. Stock application is unconditional with respect to the document status. | Opening balances can disagree with approval state. Whether a deployed workflow invokes these callbacks after posting or another service compensates is Unverified. | Define one posting boundary. Apply once at approval or reverse posted movements atomically when permitted. Reconcile existing documents before enabling transitions. | L |
| B04 | High | Nested input · I/openingstock/controller/OpeningStockController.java:25–30, I/openingstock/dto/request/OpeningStockRequest.java:22–27, I/openingstock/dto/request/OpeningStockLineRequest.java:21–26, I/openingstock/service/serviceImpl/OpeningStockServiceImpl.java:103–105,141–146,237–242 | The controller omits validation on the wrapper and the lines field lacks cascading validation. Empty lines skip the loop. Null quantities and costs reach compareTo. DTO permits zero quantity while service rejects zero. | Opening stock can reach persistence with no lines or fail without actionable field errors. Database outcome Unverified. | Validate wrapper, data and each line before saving, require a positive quantity and nonnegative cost, return indexed errors. Test empty and null cases. | M |

## API contract

| ID | Severity | Area and evidence | Verified behavior | Feature and shop impact | Suggested fix | Effort |
|---|---|---|---|---|---|---|
| B05 | Medium | Search · I/openingstock/controller/OpeningStockController.java:40–44, I/openingstock/service/serviceImpl/OpeningStockServiceImpl.java:231–234, I/openingstock/dto/request/OpeningStockFilterRequest.java:11–25 | getAll accepts a filter then uses only company and pageable. UI/api/inventory/openingStocks.js:25–34 sends a date range while the DTO declares a single openingDate. | Opening stock search, status, warehouse and date filters can return unrelated documents. | Publish one filter schema, apply company-scoped predicates before paging and test totals across two pages. | M |
| B06 | Medium | Stock operations · I/stock/controller/InventoryStockController.java:19–36, I/openingstock/controller/OpeningStockController.java:19–44, I/adjustment/controller/StockAdjustmentController.java:19–73 | Compared verbs with UI/api/inventory/inventoryStocks.js:67–91, openingStocks.js:89–98 and stockAdjustments.js:109–119 in the same UI directory. Stock is read-only, openings support create/read, adjustments support transitions. These controllers do not offer the direct edits/deletes declared by the clients. | Current Stock and correction actions cannot complete as modeled. | Document supported transitions and make clients use adjustment or cancellation. Keep raw ledger writes unavailable. | M |
| B07 | Medium | Response shape · A/receiptvoucher/controller/ReceiptVoucherController.java:26–58, A/goodsreceipt/controller/GoodsReceiptController.java:53–73, I/stock/controller/InventoryStockController.java:31–35 | Compared return signatures. Receipt list returns Page, GRN wraps Page in ApiResponse and inventory returns a paginated list. UI/api/common/baseApi.js:175–205 converts page data to arrays with _pageInfo while UI/features/finance/pages/ReceiptVouchers.jsx:167–182 expects content plus page or pagination. | Shared grids and totals require several parsers. Loss of totals depends on Spring page serialization and is Unverified. | Specify a common paged response or explicit adapters with fixtures for empty, first and last pages. | M |

### B06 · Phase 2 stock corrections for F01 and F05

Current Stock no longer sends direct balance writes or offers deletion. The correction action opens a draft adjustment with the selected stock identifiers. Staff enter the difference and review the saved document status. The frontend removed eight unsupported inventory update paths. Separate delete and create controls outside Current Stock remain in the F14 review.

Document the allowed draft, submission, approval, posting and cancellation transitions, including the response ID and status. Verify that posting changes the balance once and cancellation preserves the history. If draft amendments are required, provide a validated operation limited to eligible documents. Keep direct ledger and balance writes unavailable.

**Not fixed - backend untouched.**

### B05 · Phase 3 opening-stock search for F16

The list uses openingStockNo in both search controls and sends filter.openingStockNo. Until predicates are applied by the service, the frontend verifies the number, status and warehouse across the returned company pages before displaying a page of matches. Apply the same predicates before pagination on the server and return filtered counts. This will allow a single request per page.

### B06 · Phase 3 unsupported actions for F14

Removed seven unsupported delete actions and their adapters. Cost layers, stock movements and movement lines also lost unsupported create actions. Keep immutable records read-only and document correction, cancellation or reversal operations for eligible records. Supported reservation releases and transfer reversals now await confirmation.

### B07 · Phase 3 paging for F06 and F09

The frontend preserves the original page envelope on register reads. It collects receipt pages for local transporter and delivery-note matching and sorting, and stock pages for company totals, warehouse choices and low-stock fallback. The registry itself requests one warehouse page. Publish consistent total counts, page numbers and stable ordering. Server-side receipt predicates, sorting, warehouse choices and complete reorder aggregates would avoid fetching entire result sets. Confirm warehouse scoping and page parameters with deployed services.

**Not fixed - backend untouched.**

## Performance

| ID | Severity | Area and evidence | Verified behavior | Feature and shop impact | Suggested fix | Effort |
|---|---|---|---|---|---|---|
| B08 | Medium | Invoice list · A/salesinvoice/service/impl/SalesInvoiceServiceImpl.java:865–873,1656–1690, A/salesinvoice/entity/SalesInvoice.java:328–331 | Each invoice in the page traverses the lazy item set to count items and aggregate taxes. **Unverified** N+1 risk. Fetch plan, batching and actual query count were not measured. | Sales history may slow down with many invoices and lines. | Count SQL for 1 and 50 invoices. Use grouped projections or batched loading if queries scale with rows. | M |

## Missing endpoints

| ID | Severity | Area and evidence | Verified behavior | Feature and shop impact | Suggested fix | Effort |
|---|---|---|---|---|---|---|
| B09 | High | Collection · A/salesinvoice/controller/SalesInvoiceController.java:38,297–359, A/receiptvoucher/controller/ReceiptVoucherController.java:20–98 | Enumerated controller mappings. No sales invoice mark-paid or partial-payment mapping for POST or PUT. The similar partial-payment at A/apinvoice/controller/ApInvoiceController.java:384 is payable-side. | Record Payment and Mark Fully Paid on customer sales invoices have no matching handler here. Repeated collection attempts complicate reconciliation. | Agree on receipt allocation as the canonical contract, or add an idempotent adapter to it. Verify partial, final, retry and reversal against ledger and outstanding balance. | L |
| B10 | Medium | Customer documents · A/creditnote/controller/CreditNoteController.java:32, A/debitnote/controller/DebitNoteController.java:33, A/receiptvoucher/controller/ReceiptVoucherController.java:20–98 | Searched the three mapping sets for individual PDF and email delivery, compared with A/salesinvoice/controller/SalesInvoiceController.java:101,144. No equivalent dedicated actions found. Generic delivery service coverage Unverified. | Credit/debit note and receipt proof actions are placeholders in the UI. | Confirm shared renderer coverage first. Expose permission-checked single-document output and delivery where needed. | M |
| B11 | Medium | Export registry · A/reporting/service/export/ReportExportManager.java:26–30, UI/components/common/ExportModal.jsx:91–101, UI/features/inventory/pages/StockTracking.jsx:503–504 and ProductManagement.jsx:417 in the same UI directory | Manager selects a supporting fetcher or rejects the name. Case-insensitive search of account service fetchers found neither inventorystock-export nor productcatalog-export. Runtime registration Unverified. | Product and stock exports may fail despite a matching generic URL. | Agree on supported report names or route exports through inventory. Test filtered and selected rows over multiple pages. | M |

### B09 · Phase 2 receipt allocations for F03

Invoice lists and details now offer a receipt for eligible posted balances. The amount can be lowered for a partial payment. The selected customer and invoice stay fixed. Creating the receipt leaves settlement pending until the authorized posting workflow in Receipts. Successful posts notify mounted invoice, customer and ledger views in this tab. Neither client calls a sales mark-paid or partial-payment endpoint.

Confirm receipt allocation as the canonical settlement contract. Enforce current outstanding limits and retry safety transactionally. Verify partial and final collections, concurrent attempts, retries and reversals against both outstanding balances and ledger entries. A direct collection endpoint, if required, must delegate idempotently to this same workflow.

**Not fixed - backend untouched.**

### B10 · Phase 3 document delivery for F21

Credit note, debit note and receipt pages hide unavailable document delivery actions and identify browser printing explicitly. Verify existing renderer coverage or supply permission-checked single-document PDF, email and share operations with observable failure states before offering delivery.

### B11 · Phase 3 stock and product downloads for F17

Stock and catalogue downloads produce CSV from loaded rows in the browser. Selection is restricted to that page and the dialog displays the row count. No generic account export request is used. For all filtered rows, register inventory exports with company scoping, selection and filter parity, and verify the file count across multiple pages.

**Not fixed - backend untouched.**

### Scope of verification

No endpoint was invoked. No assumptions about deployed gateway aliases, tenant isolation, production log visibility, database indexes or actual lock contention were counted as confirmed failures. The stock service does call findUniqueStockForUpdate at I/stock/service/serviceImpl/InventoryStockServiceImpl.java:80. Concurrency on the first insertion, retry behavior and duplicate events still need an isolated integration test. The frontend comparison appendix lists the other unmatched signatures as Unverified reconciliation candidates, including incompatible verbs in alternate clients.
