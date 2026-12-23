# Retail ERP frontend audit

21 December 2026 · Analysis only · **52/100** · **29 frontend findings** (10 High, 15 Medium, 4 Low, 0 Critical). [Backend issues](BACKEND_ISSUES.md) adds 11 records. Some records describe both sides of one failure. No live customer or stock records were changed.

## Phase 1 follow-up · 21 December 2026

Branch `fix/frontend-audit-phase-1`. Only F08, F12, F13 and F23 were in scope. The original audit text, source line references, score and inventories below describe the pre-change snapshot. A dash in Status means the finding belongs to a later phase. Three findings are Fixed. F23 is Blocked-by-backend for cookie-only sessions, with the requested client mitigation implemented. Twenty-five findings remain unstarted.

| Finding | Frontend change | Evidence |
|---|---|---|
| F08 | ERP/src/pages/settings/AuditLogsSettings.jsx:8–20, routes/AppRoutes.jsx:268,795,909 and routes/SharedAccountsRoutes.jsx:1104–1106 under ERP/src. Settings reports an unavailable feed. The existing Accounts audit page keeps its prefixed route. | Two regression tests and two headless Chrome visits as a simulated owner. Both settings aliases showed “Audit feed not connected” without sample data. No live feed was assumed. |
| F12 | ERP/src/routes/AppRoutes.jsx:265–267,775–791,881–906. Reused ROLE and PERMISSION guards across global and company entry points. The super-admin tree retains its own role gate. | Three route tests. Headless Chrome with an inventory-only employee fixture reached /403 on 12 role and permission aliases. All six matrix aliases opened for a ROLE-entitled employee. Server enforcement remains Unverified. |
| F13 | ERP/src/utils/moduleNormalization.js:691–751. The feature check now tracks explicit matching permission records before considering implicit owner access. | Four direct tests cover sparse permissions, owner fallback, inactive and denied records, permitted actions and module scoping. The previous empty-context ReferenceError is gone. |
| F23 | ERP/src/utils/sessionQuery.js, routes/AppRoutes.jsx:270–296, routes/ProtectedRoute.jsx, routes/RouteRedirects.jsx, account dashboard, auth callback, login and company selection. Vite preserves server cookie flags. | Five new tests and two updated expectations. Chrome history replacements removed session credentials on root, callback, company and verification links while preserving the unrelated query, fragment, code or verification token. Full session lifecycle with live SSO is Unverified. See B02. |

The 14 new Node tests are in `ERP/src/routes/__tests__/phaseOne.test.js`, registered in `ERP/package.json`. Browser checks used a local production bundle, synthetic identity responses and blocked external network access. No business records or live services were accessed. These were one-off checks, separate from the Node suite.

| Check | Before | After |
|---|---|---|
| Production build, temporary output | Passed in 25.53 s | Passed in 25.84 s |
| npm test | 748 passed, 0 failed | 762 passed, 0 failed |
| Standalone ESLint 9.39.5, audit rules and globals | 32 errors | 31 errors |
| TypeScript 5.9.3, audit flags | 4,196 diagnostics | 4,194 diagnostics |

Lint and type checking still exit nonzero. Both counts improved. The original tool commands and limitations appear below. No Phase 2 work was started.

## Phase 2 follow-up · 21 December 2026

Branch `fix/frontend-audit-phase-2`. Four findings are Fixed by direct contract tests. Five are Fixed-runtime-Unverified, meaning fixed in code with live or browser verification still outstanding. Sixteen findings remain unstarted. B06 and B09 describe the unsupported direct operations and the supported alternatives used here.

| Finding | Changed areas under ERP/src | Regression evidence and limits |
|---|---|---|
| F01 | hooks/useApi.js, hooks/mutation.js, api/inventory, inventory pages and components | Twelve real adapters sent the full ID and expected fields to a stubbed HTTP client. The inventory hook rejects positional edits. Removed unsupported updates from eight clients. |
| F02 | sales invoice editor, list and nested invoice creators in receipts and credit notes, features/sales/invoiceSale.js | A failed PDF followed by retry used one write and the saved ID. Detail lookup supplied the missing total. A failed lookup retained the ID. Live PDF and print dialogs remain unverified. |
| F03 | invoice list and detail, receipt form, posting clients, customer and ledger views | Tests cover allocation eligibility, positive outstanding amounts, two refresh listeners and rejected posts. Posting and reconciliation require live confirmation. See B09. |
| F04 | hooks/useApi.js and hooks/mutation.js | Executed mutateAsync with stub state. Post, cancel and receipt callbacks completed in order. Failed requests skipped success callbacks. |
| F05 | StockTracking, StockAdjustmentFormModal, StockAdjustmentDetails, inventory clients | Tested selected identifiers, blank difference, draft creation and absence of live writes. Approval and resulting stock require live verification. See B06. |
| F18 | utils/businessDate.js, invoice, receipt, opening stock and adjustment forms | Tested India midnight, 31 March to 1 April, a 30-day term, a configured US timezone and invalid-zone fallback. |
| F19 | invoiceSale.js, InvoiceFormModal and InvoiceLineItemRow | Invalid and blank numeric fields fail before submission. Preview and payload use the same parsed rows. Service comparison fixtures are 10.49 → 10, 10.50 → 11 and 10.51 → 11. Quantity 1.5 at 10 with 25% discount, 2 tax, 0.20 freight and 0.05 other gives 13.50 before rounding and 14 after. Service parity remains unverified. |
| F20 | invoice editor and invoiceSale.js | Simultaneous saves, failed writes, print retries and distinct company, user and source keys tested. Source assertions cover dirty confirmation, restore and cleanup. Drafts use tab session storage. Keyboard focus, browser dismissal and live reload remain unverified. |
| F27 | api/sales-crm/sales.api.js, account invoice and credit note clients, workflowService | No active consumers of removed variants found. Tests captured the supported POST transitions and one named credit-note PUT, and checked for obsolete sales collection URLs. |

The 20 tests in `ERP/src/hooks/phaseTwo.test.js` are registered in `ERP/package.json`. HTTP writes were stubbed. No backend changes or live transactions were made.

| Check | Before Phase 2 | After Phase 2 |
|---|---|---|
| Production build, temporary output | Passed in 25.84 s | Passed in 11.79 s |
| npm test | 762 passed | 782 passed, 0 failed |
| Standalone ESLint, audit rules | 31 errors | 29 errors |
| TypeScript, audit flags | 4,194 diagnostics | 3,689 diagnostics |

Both static checks still exit nonzero. The shared mutation return type now exposes the existing named properties to JS type checking. Phase 3 remains pending.

## Phase 3 follow-up · 21 December 2026

Branch `fix/frontend-audit-phase-3`. Seven findings are Fixed. Five are Fixed-runtime-Unverified. F15 remains Blocked-by-backend for trusted approval attribution. Three findings remain unstarted for Phase 4. The original audit and line references below remain the pre-change snapshot.

| Finding | Changes under ERP/src | Evidence and remaining checks |
|---|---|---|
| F06 | GoodsReceipts, purchase.api.js, reportPages.js | Verified controller date keys and an isolated page-two match. Both sides of a vendor sort are resolved before slicing. Check deployed filter and paging behavior. |
| F07 | Gstr1Page, useGstReport, reportRequest, gst.js, ExportModal | Out-of-order success, rejection and retry tests, snapshot gating, captured filter, sort and page request. Confirm live report and export parity. |
| F09 | InventoryDashboard, inventory.api.js, baseApi, reportPages | Verified page two contributes a low-stock warning and missing levels differ from zero. The registry requests a warehouse page directly. Verify deployed paging and totals. |
| F10 | SharedAccountsRoutes, SharedCompanyRoutes, payment pages, shortcut, tabs, metadata | Router checks for lists, detail and back across three mounts, plus updated eight-tab ordering. APPayments retains transactions/payments. F5 opens transactions/payment-vouchers. Both lists use payment-voucher records and share the detail page. |
| F11 | SharedAccountsRoutes, workspace.js | Tested all account alias targets with and without a company segment. |
| F14 | confirmDialog, inventory pages, hooks and adapters | Exercised cancellation and confirmation for 13 handlers, including reservation release and transfer reversal. Verified seven unsupported delete transports and three unsupported creates were removed. |
| F15 | InventoryStockForm, SerialPicker, OpeningStockDetails, StockTracking | Checked tracking types, product and batch matching and captured the serial in a stubbed POST without client approver fields. Trusted approval still requires B01. Live serial acceptance remains unverified. |
| F16 | OpeningStockManagement and opening stock client and hook | Stubbed two pages ignoring filters. Found only the requested document on page two and returned zero matches for a missing number. Verify against live data. See B05. |
| F17 | StockTracking, ProductManagement, loadedExport, ExportModal | Node fixtures verify scope, quoting and counts. Headless Chrome executed the download helper with synthetic data and produced one selected stock row and two loaded product rows. Full filtered exports remain unavailable under B11. |
| F21 | CreditNoteDetails, DebitNoteDetails, ReceiptVoucherDetails | Source checks exclude placeholder alerts and retain browser printing. Dedicated delivery remains unavailable under B10. |
| F22 | useApi, useProduct, products.js, ProductManagement | Hook harness captured an aborted transport signal and rejection state. Offline, retry and previously loaded data states still need browser network testing. |
| F24 | CompanyLayout, workspace.js, AppRoutes | Breadcrumb metadata tests verify plain structural segments and company-scoped recovery links on the 404 route. |
| F26 | AppRoutes, SharedAccountsRoutes, SharedInventoryRoutes, moduleAccess.js | Collision assertions cover dashboard ownership, invoice detail patterns and one vendors key. The tenant dashboard owns /dashboard, with accounts and inventory dashboards under their modules. Vendors retain the previously effective purchases mapping. |

The 16 new Node tests are registered in `ERP/package.json` as `src/routes/__tests__/phaseThree.test.js`. The browser check exercised the CSV helper in isolation. No live business records were accessed. Reading every result page for receipts, stock overview and filtered opening stock may be slow for large companies. B05 and B07 describe server improvements.

A separate React Router check transpiled SharedAccountsRoutes with stub page components. All 12 payment list and detail URL matches selected the intended components. All 11 account aliases resolved to registered targets in each of the three mounts, including company-prefixed destinations.

| Check | Before Phase 3 | After Phase 3 |
|---|---|---|
| Production build, temporary output | Passed in 11.79 s | Passed in 11.85 s |
| npm test | 782 passed | 798 passed, 0 failed |
| Standalone ESLint, audit rules | 29 errors | 28 errors |
| TypeScript, audit flags | 3,689 diagnostics | 3,607 diagnostics |

The static checks still exit nonzero. Cumulative status is 14 Fixed, 10 Fixed-runtime-Unverified, 2 Blocked-by-backend and 3 unstarted.

## Phase 4 follow-up · 21 December 2026

Branch `fix/frontend-audit-phase-4`. All 29 findings have a status. 17 are Fixed, 10 are Fixed-runtime-Unverified, 2 are Blocked-by-backend and 0 are Not-reproducible. F15 needs server-derived approval identity and time under B01. F23 needs the server session changes in the B02 follow-up. No new backend dependencies arose in this phase.

| Finding | Changes under ERP | Evidence |
|---|---|---|
| F25 | hooks/useDialogFocus.js, six common dialogs and drawers, ShortcutContext, CompanyLayout, CompanySidebarShell and SidebarNavItem | Chrome checked named nested dialogs, Tab and Shift+Tab wrapping, Escape, return to each opener, hidden desktop navigation and a mobile group expanding at 390 px. |
| F28 | index.css, StockTracking, SalesInvoices, InvoiceFormModal and InvoiceLineItemRow | Node verified INR and USD formatting and fractional quantities. Chrome rendered ₹12,34,567.50. Sampled label, input and output sizes were 12.25, 14 and 14 px. Minimum contrast was 6.77:1 in light mode and 6.87:1 in dark mode. Sampled controls measured at least 44 × 44 CSS pixels. |
| F29 | package.json and lockfile, eslint.config.js, jsconfig.check.json, shortcut and tab resolver tests | Four new tests in src/tests/phaseFour.test.js passed. Configured lint verified all three files implicated by the original four application diagnostics. Those defects had already been corrected in earlier phases. Discovery now includes test.js and spec.js files. |

`npm run test:browser` runs src/tests/shop.browser.js with shopFixture.jsx. The isolated Chrome fixture uses the shared React components, compiled CSS and sale session with stubbed writes and printing. A failed PDF retry retained the invoice ID and made only one write. The fixture does not measure every page, physical device, screen reader or live transaction.

| Check | Before Phase 4 | After Phase 4 |
|---|---|---|
| Production build with temporary output | Passed in 11.85 s | Passed in 24.36 s |
| Original npm test selection | 798 passed | 798 passed |
| Full discovery, now npm test | 1,180 passed and 21 failed | 1,186 passed and 19 failed |
| Browser fixture | Absent | 1 passed |
| Standalone ESLint with audit flags | 28 errors | 28 errors |
| npm run lint | Missing script | 20 errors and 282 warnings |
| npm run type-check | Missing script | Passed for 12 selected JS files |
| Full TypeScript with audit flags | 3,607 diagnostics | 3,522 diagnostics |

The two updated tests cover the Phase 3 voucher shortcut and the distinction between AP payment automation and payment vouchers. The remaining failures are listed under N07 and N08. The standalone lint run lacks the hooks plugin and Node globals. Its 28 errors comprise 21 missing rule definitions and 7 test global references. The configured check covers JSX with the plugin and test globals enabled. Full discovery, both lint runs and full TypeScript still exit nonzero.

POS proposals only include hold and resume, split tender, day-end close and import. None were implemented.

## Executive assessment

The first release gate should be a complete sale and reconciliation. In a stubbed check, editing a product generated an empty update with a one-character ID. Creating an invoice through Print can save it without showing the PDF. Two invoice collection buttons point at unmapped operations. A cashier trying again may create duplicate paperwork. The dedicated receipt workflow deserves its own acceptance test before staff rely on it.

The score is a judgment of retail readiness, not test coverage. Build and maintainability earn 14/20 for repeatable bundling and tests, navigation 11/20 for broad coverage with route collisions, transaction correctness 8/25 for catalogue, print and payment failures, reporting and recovery 8/15 for stale results, and access and usability 11/20 for session exposure, inconsistent gates and keyboard gaps. Critical means demonstrated severe loss, unauthorized access or a system-wide outage. High blocks a core task or materially misrepresents important data. Medium affects reliability or specific branches. Low affects consistency or maintenance. Effort S is local, M crosses components, L crosses workflows.

### Evidence and limits

All JS locations below are relative to `ERP/src/` unless explicitly rooted. Read ranges as inclusive. Backend anchors B01–B11 resolve to source paths in the companion report. Each finding includes the verification method. I followed handlers and controller mappings, ran the configured tests and isolated client checks, and reviewed the rendered-state branches in source. There was no authenticated browser session, live checkout, print device, deployed gateway, visual regression run or database trace. Device behavior, production authorization, actual HTTP results and end-to-end outcomes are **Unverified**. A missing static match alone is not counted as a defect.

The route scan expanded 1,205 declarations into 1,096 distinct path spellings, including redirects, shells, aliases and wildcard routes. The API appendix has 1,319 method/path or URL candidates, including 199 with unknown verb. Of 1,731 normalized server signatures, 980 have a direct match and 751 have none. Forty client method/path candidates have another verb on the same server path. The comparison strips query strings, normalizes variable segments and scans Spring mapping annotations outside named client classes. It includes fallback URLs, constants and generic resource paths. A question mark denotes a reference whose method could not be inferred. Computed URLs, callbacks, variable payloads, generated links, aliases, dead clients, service discovery and runtime overrides limit completeness. Neither every visible link nor every network request can be certified from these inventories. Match quality is highest for literal Axios calls. A matched signature says nothing about the body or permissions.

### Repository and checks

| Surface | What I verified |
|---|---|
| Deployed app | Dockerfile.frontend:1–35 selects ERP/, builds Vite and serves /erp/ plus the root. The three dated frontend backup trees are outside that build. nginx.conf:33–52,79–99 proxies API/chat and falls back to the SPA on refresh. The router defaults to /erp even when a configured root basename collapses to an empty string (App.jsx:18–27). Root-only hosting Unverified. |
| Services | ERP_System supplies SSO, account-main accounting, inventory stock, gateway_service routing, plus sales-crm, hrms-service, manufacturing, workflow-service, communication-service, local-print-service and f2-integration. See docker-compose.yml:156–176,322–323,434–445 and the controller appendix. db/, docker/, scripts/, docs/ and .github/ support operations. No database or backend tooling was run. |
| Stack | ERP/package.json:5–49 declares React 18, React Router 6, Redux Toolkit 2, redux-persist 6, Axios 1, Tailwind 3, Lucide, Recharts, XYFlow, React Hook Form, Yup, date-fns, lodash, STOMP/SockJS, Playwright and Vite 8. Shared controls live in components/common, components/data-table and components/erp. app/store.js:43–102,124 persists auth, company and theme, resets RTK Query on company change and broadcasts to custom hooks. |
| Environment | ERP/vite.config.js:9–18,52–112,120–191 reads VITE_BASE_PATH, VITE_API_BASE_URL, VITE_SSO_BASE_URL, VITE_COMMUNICATION_API_URL and VITE_HRMS_API_URL. Dockerfile.frontend:15–21 supplies /erp/ and /api. Dev and preview use proxy rules. Production uses Terser and vendor groups. No private env values are reproduced. |
| Requests | api/common/client.js:28–60 strips duplicate API suffixes. api/common/interceptors.js:358–395,869–898 applies company context, queues refresh per module, retries and distinguishes network errors from rejected sessions. api/common/baseApi.js:120–150,175–205,397 normalizes RTK parameters and response shapes and keeps unused data for 300 seconds. hooks/useApi.js:15–72 is a second read path with different error and invalidation behavior. |
| Build | Node 24.11.1, npm run build with --configLoader runner and a fresh external temporary outDir to preserve ERP/dist. Vite 8.1.4 passed in 14.53 seconds, 3,493 modules. Charts 374.31 kB / 103.49 gzip, ExpenseTracking 266.36 / 41.20, index 259.44 / 53.74. Warnings concerned the external directory and Terser timing. Lazy pages and Suspense at routes/routePages.js:1–20 and routes/AppRoutes.jsx:440 reduce initial loading. No network timing or image-weight measurement. |
| Tests | npm test passed 748 tests in 261 suites, zero failures, skipped or cancelled, 1.947 seconds. ERP/package.json:9–10 enumerates specific test files. This is the configured subset. |
| Lint | npm run lint returned Missing script. Ran standalone ESLint 9.39.5 with --no-config-lookup, JSX parsing, browser globals, no-undef, no-dupe-keys and no-unreachable on src JS and JSX. First pass without globals yielded 493 errors. With globals, 32 errors, 0 warnings, including 21 missing react-hooks rule definitions, 7 test global references and 4 application diagnostics at api/account/creditNotes.js:39–40, utils/moduleAccess.js:62 and utils/moduleNormalization.js:747. This limited check cannot stand in for a configured lint suite. |
| Type check | npm run type-check returned Missing script. Global TypeScript 5.9.3 ran tsc --noEmit --checkJs --skipLibCheck -p jsconfig.json --pretty false. Exit 2, 4,196 TS diagnostics including dependency JS such as redux-persist/es/persistStore.js:37 and inferred JSX prop issues. ERP/jsconfig.json:11–13 disables strict and checkJs. TS2554 at features/inventory/pages/StockTracking.jsx:101 is actionable. TS2339 for mutateAsync there is misleading because hooks/useApi.js:110–123 attaches properties at runtime. |

## Navigation map

```mermaid
flowchart TD
  Public[Landing and shop login] --> SSO[Login or callback]
  SSO --> Pick[Company selection]
  SSO --> Owner[Owner dashboard and setup]
  SSO --> Admin[Super admin]
  Pick --> Workspace[Workspace and entitlements]
  SSO --> Workspace
  Workspace --> Shell[AppShellLayout]
  Shell --> Accountant[AccountantLayout]
  Shell --> Owner
  Shell --> Company[CompanyLayout]
  Pick --> Company
  Company --> Inventory[Inventory and opening stock]
  Company --> Accounts[Accounts]
  Accountant --> Accounts
  Accounts --> Sales[Sales invoices and receipts]
  Accounts --> Buy[PO to GRN to payable]
  Accounts --> Reports[Ledger, profit and GST]
  Company --> Other[CRM, HR, workflow and manufacturing]
  Company --> Settings[Settings and staff]
  Workspace --> Denied[403 or no access]
  Company --> Unknown[Unknown child returns to company entry]
```

The public auth shell is routes/AppRoutes.jsx:453–473. Rehydration and session waiting occur at 431–440. Outside the shell, /company-select is declared without a route guard at 612–617 and handles its own state in features/company-management/pages/CompanySelect.jsx:99–185. /workspace uses the session gate at 625–631. layouts/AppShellLayout.jsx:9–68 selects an owner, accountant or company layout. Company and super-admin trees start at routes/AppRoutes.jsx:785 and 896. PurchaseModuleLayout wraps sections at routes/SharedAccountsRoutes.jsx:472,668,886,956,1041. AuthLayout and these pathless wrappers have no separate URL. The page index includes indirect components.

Sidebar generation uses layouts/dynamicSidebarConfig.js:97–143,762–765. layouts/SidebarNavItem.jsx:34–69 distinguishes workflow approvals and marks the active link. CompanyLayout.jsx:439–510 builds header links. CompanySidebarShell.jsx:12–40 uses a fixed desktop sidebar, mobile scrim and named close button. In a literal config scan, components/module-tabs/tabConfig.js:476 points to /accounts/gst-master while routes/SharedAccountsRoutes.jsx:1091 mounts /accounts/tax/gst-master. The current GstMaster.jsx:17–20 under features/finance/pages supplies onTabChange and components/module-tabs/ModuleTabs.jsx:369–374 uses it, so a dead click is **Unverified**.

## Shop walkthroughs

| Flow | Source-traced steps and working pieces | Breaks, friction and gaps |
|---|---|---|
| A · Login and setup | Use /o/:organizationCode/login or /c/:companyCode/login, then callback or company selection, workspace or owner dashboard. Login restores a safe destination (features/auth/pages/Login.jsx:84–88,381–385). Configure organization, GST registrations, units and categories via routes/AppRoutes.jsx:655–659,778–779, routes/SharedAccountsRoutes.jsx:1091 and routes/SharedInventoryRoutes.jsx:41,75. | /login redirects home (AppRoutes.jsx:458). A shop code must be known for direct login. No combined readiness check found along these steps. Workspace multi-company logic at routes/WorkspaceLandingRedirect.jsx:79–121 and company alias redirects deserve refresh and back tests. F08, F11–F13. |
| B · Inventory | Inventory menu → categories, UOM, products, barcode field, prices, batches, serials → warehouses → opening stock → adjustments → dashboard. See features/inventory/config/inventorySidebarConfig.js:41–74 and features/inventory/components/ProductForm.jsx:164,401–402. | Updating, deleting, initialization with serials, search, exports and the low-stock fallback have distinct failures (F01, F05, F09, F14–F17). Variant grouping and a validated import with rejected-row feedback were not established from this flow. |
| C · Counter sale | Sales → invoices → select customer and item lines → quantity, price, discount, tax → save → receipt prompt → approve and post → receipt. Existing invoice PDF and send actions are wired (features/sales/pages/SalesInvoices.jsx:295–335,645–661,946–977). Credit notes are available at routes/SharedAccountsRoutes.jsx:994–1002. | New print, settlement and refresh have blocking gaps. The receipt prompt runs approval and posting before opening the receipt form. If posting fails after approval, retry starts with approval again (SalesInvoices.jsx:961–969). No complete scan-to-cart, parked bill, split tender or original-sale refund path established. F02–F04, F18–F20. |
| D · Purchasing | Supplier → PO → GRN from PO → confirm or reverse → convert to invoice → payment. api/purchase/purchase.api.js:120–181 and features/purchase/pages/GoodsReceipts.jsx:323–376,619 cover those steps. | Goods receipt date filtering can hide matches, payment routes collide and opening balances have separate lifecycle concerns (F06, F10, B03). Stock movement, payable and GL agreement after a partial delivery remains Unverified. |
| E · Customers and suppliers | Masters → customer or vendor → ledger and credit use → invoice outstanding → receipt or payment voucher. routes/SharedAccountsRoutes.jsx:198–222,978–986 and features/account/pages/CustomerDetails.jsx:217–238,332 expose balances and entries. | Collection and delivery gaps F03 and F21. VendorDetails.jsx:200–201 under features/account/pages invokes window.print for both Print Statement and Export PDF. A saved, date-scoped statement depends on browser printing. |
| F · Expenses and closing | Expense requests → expenses → reimbursements → banking → reconciliation and bank ledger. features/finance/pages/ExpenseTracking.jsx:222–240,270–288,317–331 handles pages and errors. routes/SharedAccountsRoutes.jsx:116,847–855,1026–1060 supplies bank and expense routes. | Separate document lists require manual reconciliation. A cashier shift close with counted cash, tender totals and variance sign-off was not found in these routes. BankAccountDetails.jsx:709 under features/finance/pages still contains a Coming Soon fallback. Reachability Unverified. |
| G · Reports | Reports → trial balance, ledger, profit/loss, balance sheet, GST → period, filters, export. routes/SharedAccountsRoutes.jsx:1070–1087 and features/gst-reports/pages/Gstr1Page.jsx:105–147,222–239,532–538. Sales summary and stock reads appear at api/account/salesInvoices.js:141 and api/inventory/inventory.api.js:19–27. | GSTR-1 can retain stale results, stock fallback counts are partial, and export coverage differs by module (F07, F09, F17). Sales and stock exports were not reconciled against ledger totals. |
| H · Staff and accountability | Users → roles → feature/action matrix → save → audit. routes/AppRoutes.jsx:846–856 and pages/settings/RolePermissionsSettings.jsx:95–137,180–234 cover loading and saving. | Alias gates differ and the company audit screen shows sample history (F08, F12, F13). Test least-privilege staff with direct URLs and a second company before rollout. |

## Findings

The following rows describe separate failure mechanisms. A source trace establishes what the code does. A runtime impact that requires data, device access or a specific tenant is identified separately.

| ID | Severity | Area and location | Verification and defect | Shop impact | Suggested fix | Effort | Status |
|---|---|---|---|---|---|---|---|
| F01 | High | Product edits · features/inventory/pages/ProductManagement.jsx:131–132, api/inventory/hooks/useProduct.js:82–83, hooks/useApi.js:83, api/inventory/products.js:104–127 | The hook spreads an array into positional arguments while update destructures one array. Ran the actual helper and adapter in Node with stub state and HTTP. A UUID starting 12 plus SKU ABC produced PUT /api/inventory/products/1 with {"data":{}}. | Staff cannot reliably update prices or product identity. | Adopt one named argument object and test the outbound ID and fields for all similar adapters. | M | Fixed |
| F02 | High | Print · features/sales/components/InvoiceFormModal.jsx:312–343,1438 and features/sales/pages/SalesInvoices.jsx:295–333,881–899 | Followed Print Invoice from features/sales/configs/invoiceFormConfig.js:90. The wrapper awaits creation but never returns the ID. The child throws on undefined, catches and exits before PDF retrieval. It also omits summaryTotals, so the prompt context falls back to zero. | The sale can exist without a printout and a retry can duplicate it. | Return the persisted ID and authoritative total. Separate creation from reprinting and test one write per sale. | M | Fixed-runtime-Unverified |
| F03 | High | Collections · features/sales/pages/SalesInvoices.jsx:272–278,361–373,698–714 and api/account/salesInvoices.js:105–118 | Traced both posted-invoice actions to unmapped sales endpoints (B09). Mark Fully Paid passes only invoiceId into a wrapper expecting paymentAmount too. | Direct settlement cannot be relied on. Staff may collect again. | Use the agreed receipt allocation path and refresh the invoice and ledger after posting. | L | Fixed-runtime-Unverified |
| F04 | High | Stale invoices · features/sales/pages/SalesInvoices.jsx:222–228,245–279, hooks/useApi.js:75–108 | All nine mutation registrations pass onSuccess to useApiMutation. The function accepts one parameter. A stubbed successful mutateAsync call left the callback flag false. Only mutate accepts per-call options. | The old status or due amount can remain visible after a successful action. | Support hook options consistently or await explicit refetch after mutations. Test post, cancel and receipt transitions. | M | Fixed |
| F05 | High | Stock correction · features/inventory/pages/StockTracking.jsx:87–89,113–117,340–356, api/inventory/hooks/useInventoryStock.js:80–81, api/inventory/inventoryStocks.js:75–91 | The Stock Adjustment action uses the same spread/destructure mismatch as F01 and targets an unsupported live balance PUT (B06). Delete also lacks a mapping. | An operator cannot correct a count through these actions. | Open a prefilled stock adjustment and show the approval state. Remove direct deletion from the live stock view. | M | Fixed-runtime-Unverified |
| F06 | High | Receiving · features/purchase/pages/GoodsReceipts.jsx:233–248,256–318, api/purchase/purchase.api.js:120–129 | Compared forwarded grnDateFrom and grnDateTo with fromDate and toDate in account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:53–73. Transporter and delivery-note filters and sorting operate on the loaded page. | A valid receipt on another page may appear missing. Staff may re-enter it. | Send the controller date keys and filter and sort before pagination. Test a match only on page two. | M | Fixed-runtime-Unverified |
| F07 | High | GST report · features/gst-reports/hooks/useGstReport.js:17–35, features/gst-reports/pages/Gstr1Page.jsx:141–175,322,410–412 | A failed request sets error but retains data. The page reads error only at destructuring and displays records or empty state. There is no latest-request guard. | An old period can appear under new filters, or a failed read can look like zero sales. | Bind results to the applied filter snapshot, discard stale responses, expose retry and block stale exports. | M | Fixed-runtime-Unverified |
| F08 | High | Audit trail · routes/AppRoutes.jsx:876, pages/settings/AuditLogsSettings.jsx:9–35,56 | Company settings renders five fixed October 2023 events from a local array. The search input has no connected filter. The global path also collides with routes/SharedAccountsRoutes.jsx:1104. | Owners can mistake fictitious activity for real staff events. | Use the scoped audit feed or show an explicit unavailable state. Test search and company switching. | M | Fixed |
| F09 | High | Reorder decisions · features/inventory/pages/InventoryDashboard.jsx:111–130,182–214,270–277, api/inventory/inventory.api.js:19–27 | One paged stock request is sliced again in memory. Fallback totals and alerts use only that array and assume 10 when no reorder point exists. See inventory/src/main/java/com/erp/inventory/modules/stock/controller/InventoryStockController.java:31–35. | A product outside the first server page can be absent from fallback warnings or warehouse selection. | Use company-wide aggregates and server-side warehouse paging. Label missing reorder levels. | M | Fixed-runtime-Unverified |
| F10 | High | Payment navigation · routes/SharedAccountsRoutes.jsx:625–632,957–973, config/shortcutConfig.js:86 | Two separate PurchaseModuleLayout branches register transactions/payments for APPayments and PaymentVouchers. Isolated React Router matchRoutes with those equal paths in source order selected APPayments. The payment-vouchers alias also targets payments. | The voucher list has no distinct destination through this shortcut. | Assign separate canonical paths and check shortcut, tabs, detail and back behavior in all three mounts. | M | Fixed |
| F11 | Medium | Company redirects · routes/SharedAccountsRoutes.jsx:111,157–162,973–976,1081, routes/AppRoutes.jsx:803 | Expanded the company accounts mount. toPath creates /accounts/masters/customers from the company customers alias, losing the company segment. GST and receipt aliases do likewise. | Copied links lose the explicit shop context. Actual wrong-company reads are Unverified. | Build destinations from the workspace context as routes/SharedCompanyRoutes.jsx:20–22 does. | S | Fixed |
| F12 | Medium | Role settings · routes/AppRoutes.jsx:745–746,758,851–853,873, layouts/CompanyLayout.jsx:226–246 | Compared ROLE-gated security/roles against the same matrix at settings/security/roles and company roles/permissions without that explicit check. Settings bypasses the layout module check. | Different entry points expose different client gates. Unauthorized server writes are Unverified. | Apply a shared permission wrapper and verify forbidden reads and writes with a restricted test user. | M | Fixed |
| F13 | Medium | Menu permission fallback · utils/moduleNormalization.js:691–747,857, layouts/dynamicSidebarConfig.js:762–765 | Node import and hasFeature({features:[],permissions:[]},'STOCK') raised hasExplicitFeaturePerm is not defined. The declaration at 857 belongs to another scope. | A sparse entitlement response can interrupt sidebar rendering. | Calculate the decision in the correct scope and test empty, denied and owner contexts. | S | Fixed |
| F14 | Medium | Delete confirmation · features/inventory/pages/ProductManagement.jsx:113–126, features/inventory/pages/StockTracking.jsx:97–110, utils/confirmDialog.jsx:6–20,34–42 | Compared three-argument callbacks with a two-argument promise function. The title and question are reversed and the third argument never runs. | Confirming deletion has no effect. | Await the boolean for supported operations, retain cancellation and remove unsupported actions. | S | Fixed |
| F15 | Medium | Serialized inventory · features/inventory/pages/StockTracking.jsx:119–140, api/inventory/openingStocks.js:62–72 | The quick-add path always sends serialId null. inventory/src/main/java/com/erp/inventory/modules/openingstock/service/serviceImpl/OpeningStockServiceImpl.java:138–146 rejects this for serial-tracked products. The client also drops approvedBy and approvedAt (B01). | Receiving a serialized unit can fail after data entry. | Select or scan the serial before submit and delegate approval identity to the server. | M | Blocked-by-backend |
| F16 | Medium | Opening stock search · features/inventory/pages/OpeningStockManagement.jsx:53–68,255–259, api/inventory/openingStocks.js:21–45 | Followed searchKey into the filter object. The wrapper serializes openingStockNo and other fields but omits searchKey. B05 additionally ignores filters. | A clerk cannot reliably locate earlier counts. | Use one search key end to end with a paged fixture and explicit no-results state. | M | Fixed-runtime-Unverified |
| F17 | Medium | Export · features/inventory/pages/StockTracking.jsx:170–190,503–508, components/common/ExportModal.jsx:10–31,91–101 | The caller passes onExport but the modal checks onExportCustom, then uses the account endpoint. The local CSV function only sees loaded rows. See B11. | Stock download may fail or be mistaken for a full inventory. | Use the correct callback contract, specify selected versus all filtered rows and verify row counts. | M | Fixed |
| F18 | Medium | Billing dates · features/sales/components/InvoiceFormModal.jsx:372–373,537–538,591–592, features/inventory/pages/StockTracking.jsx:121 | Defaults slice the UTC ISO date. At 00:30 on 21 December in India UTC is still 20 December. | A new invoice or opening balance may default to the previous business day. | Compute business dates in the configured shop timezone. Test midnight and fiscal rollover. | S | Fixed |
| F19 | Medium | Amounts · features/sales/components/InvoiceFormModal.jsx:802–816,965–984,1030–1032 | Compared line validation and serialization. NaN fails neither ordered comparison. Blank quantity can count as zero in the preview but serialize as one. Received amount converts invalid input to zero before the NaN check. Reachability via specific controls Unverified. | Preview and submitted amounts can differ. | Reject non-finite values before applying defaults. Share decimal and rounding fixtures with the service. | M | Fixed-runtime-Unverified |
| F20 | Medium | Keyboard and drafts · features/sales/components/InvoiceFormModal.jsx:1062–1078,1436–1439, features/sales/pages/SalesInvoices.jsx:878–879 | Save shortcut calls the submit ref without an in-flight check. Exit closes immediately. The footer disables buttons during loading at components/erp/TransactionForm/TransactionFormFooter.jsx:9. No router blocker or beforeunload found in the source scan. | A second shortcut can queue a retry. Dismissal can lose unsaved lines. Actual duplicate posting Unverified. | Guard the submit handler, confirm dirty exits, restore focus and retain drafts per company. | M | Fixed-runtime-Unverified |
| F21 | Medium | Proof of transaction · features/finance/pages/CreditNoteDetails.jsx:208,232, DebitNoteDetails.jsx:192,216 and ReceiptVoucherDetails.jsx:181–187 in that directory | Read enabled action handlers. PDF, email or share actions display Coming Soon alerts (B10). | Staff cannot hand over the promised proof through those buttons. | Hide unavailable actions and wire supported delivery with failure and retry states. | M | Fixed |
| F22 | Medium | List reliability · hooks/useApi.js:15–57,59–70, api/inventory/hooks/useProduct.js:29–40, features/inventory/pages/ProductManagement.jsx:85–91,394–395 | The query catches then rethrows and effects invoke it without a rejection handler. AbortSignal suppresses stale updates but never reaches the transport. The product page omits the returned error. | Network loss can resemble an empty catalogue and obsolete calls continue. | Handle effect rejections, pass the signal and separate initial, stale, offline, retry and empty states. | M | Fixed-runtime-Unverified |
| F23 | Medium | Session storage · features/auth/pages/Login.jsx:223–251, routes/ProtectedRoute.jsx:110–149, routes/RouteRedirects.jsx:25, ERP/vite.config.js:52–64 | Traced token copying into JS-readable cookies and localStorage, query forwarding then cleanup, and Secure and HttpOnly stripping in dev/preview proxy configuration. | Shared tills retain readable credentials. Exposure to script or URL logging is possible, with no compromise demonstrated. | Use a short-lived callback code and server-set HttpOnly session cookies. Preserve cookie attributes in a production-like test environment. | L | Blocked-by-backend |
| F24 | Medium | Breadcrumbs and errors · layouts/CompanyLayout.jsx:294–306,486–492, routes/AppRoutes.jsx:892,949 | The URL prefix algorithm emits /company/:companyId/accounts/transactions on a sales detail path. No matching parent page exists in the expanded set. Company wildcard goes to entry while the global wildcard shows NotFound. | A breadcrumb click can send staff back to the workspace without explaining why. | Use route metadata, render structural headings as text and show a company-aware 404 with recovery links. | M | Fixed |
| F25 | Medium | Accessibility · components/common/Modal.jsx:6–34, layouts/CompanySidebarShell.jsx:12–40, layouts/SidebarNavItem.jsx:85–94 | The dialog title is not bound to the dialog. Neither overlay implements focus containment or restoration locally. Desktop navigation is translated offscreen without inert. Expand controls lack aria-expanded. | Keyboard users can lose position or reach hidden controls. Actual tab path Unverified. | Label dialogs, manage focus, make hidden navigation inert and expose expanded state. Test Tab, Shift+Tab and Escape. | M | Fixed |
| F26 | Low | Duplicate definitions · routes/AppRoutes.jsx:672–682,730, routes/SharedAccountsRoutes.jsx:123,424–435, routes/SharedInventoryRoutes.jsx:40, utils/moduleAccess.js:41,62 | Three dashboard targets share /dashboard. The isolated tie check picked AccountDashboard. Invoice detail aliases differ only in parameter name. ESLint confirmed the second vendors key overwrites finance with purchases. | Route order and duplicate keys obscure which module wins. | Keep one canonical route and one vendor mapping. Assert collisions in tests. | S | Fixed |
| F27 | Low | Client drift · api/sales-crm/sales.api.js:544–586, api/account/salesInvoices.js:70–118, api/account/creditNotes.js:38–42 | Compared alternate PUT workflow declarations with POST mappings at account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:310–340. ESLint also found arguments in an arrow function for positional credit-note updates. Active callers of those branches Unverified. | Reusing these adapters may break approval or return handling. | Remove unused variants after usage checks and test a single typed interface per operation. | M | Fixed |
| F28 | Low | Readable amounts · features/inventory/pages/StockTracking.jsx:264–275,359–365, features/sales/pages/SalesInvoices.jsx:435, features/sales/components/InvoiceFormModal.jsx:1260–1266 | Compared explicit en-IN INR with locale-default invoice display, 8px address fields and 8px stock labels. Light and dark token use is mixed with literal colors. | Amounts and small labels are harder to compare on a till. Actual contrast Unverified. | Use shared locale-aware currency, spacing, typography and touch target tokens and measure both themes. | S | Fixed |
| F29 | Low | Tooling · ERP/package.json:5–10, ERP/jsconfig.json:11–13 | Executed the missing scripts and standalone checks above. Explicit test enumeration and disabled JS checking leave gaps despite the passing suite. | A shipping build can miss broken interactions and undefined permission names. | Pin lint and gradual JS type checking, run test discovery and add transaction-level browser tests. | M | Fixed |

## New findings

These observations are outside F01–F29. They were logged only and are excluded from the original counts and Phase 1 statuses.

| ID | Area and location | Verification and impact | Proposed follow-up |
|---|---|---|---|
| N01 | Multi-company login · ERP/src/features/auth/pages/Login.jsx:219 and ERP/src/features/company-management/pages/CompanySelect.jsx:81,126,175 | Source trace shows the entered password stored in sessionStorage while choosing a company. Specific success and failure branches remove it. Retention after abandoning selection is Unverified. | Replace password handoff with a short-lived server-issued company selection challenge. |
| N02 | Callback exchange · ERP/src/features/auth/pages/AuthCallback.jsx:43–49 | Source trace shows optional clientSecret input from the URL passed into the exchange payload. Whether deployed SSO supplies this parameter is Unverified. | Keep confidential client credentials server-side and remove the client query option after compatibility review. |
| N03 | Stock adjustment form and details | During F05 review the closed modal could reference a submit handler skipped by an early return. The detail view also referenced RefreshCw without importing it. | Corrected both as prerequisites for the adjustment path. Exercise save and approval with a live inventory workflow. |
| N04 | Invoice customer defaults | An absent address list created a fresh empty array on every render. The dependent autofill effect could overwrite draft fields. | Stabilized the fallback and preserved the restored customer's fields for F20. Verify the full customer selection flow with real address data. |
| N05 | GSTR-1 adapter · api/account/reports/gst.js | The request adapter overrode applied page and sort values with a fixed first page and date sort. | Passed applied values through for F07 and verified the outbound request. |
| N06 | Payment voucher printing · features/purchase/pages/PaymentVouchers.jsx | A print command used a payment detail URL with an extra /print segment that had no matching route. | Removed the invalid action while separating F10 destinations. Verify a supported print route before restoring it. |
| N07 | Test discovery | 19 failures also occurred before Phase 4. Settings layout width accounts for 6, HR auto-checkout 2, CRM call logs 3, CRM detail 1, organization roles 1, workflow layout 2, footer 2 and GST navigation 2. | Review each contract with the relevant feature owner. All remain enabled. |
| N08 | Configured ESLint across src | 20 undefined references include PropTypes, reduxSelectedCompany, companyId, Edit2, addwindow, sortBy, sortOrder, fullState, BookOpen, hasExcessError, deliveryChallanId, refetch and fetchDefinitions. Lint also reports 282 warnings. | Triage separately from the four original application diagnostics. Run npm run lint to locate each occurrence. |

## Additional QA observations

- **Back, refresh and logout.** The company switch emits an event and resets RTK state (app/store.js:90–102). Unauthorized routing saves location and replaces the history entry at routes/ProtectedRoute.jsx:162,211–237. api/common/logout.js:92–125 clears the entire origin's storage, recreates an optional return target and redirects. Any unrelated same-origin preferences would be lost. Deep-link HTTP fallback is configured. Browser back after logout, expired callbacks, 403 recovery and a slow /me beyond the timer at routes/AppRoutes.jsx:418–436 remain Unverified.
- **Form and amount checks.** features/inventory/components/InventoryStockForm.jsx:128–144,356–365 checks quantity and reservation limits and disables submit during loading. The invoice preview uses floating-point arithmetic and whole-unit rounding in features/sales/components/InvoiceFormModal.jsx:802–816. account-main/src/main/java/com/erp/account/modules/salesinvoice/service/impl/SalesInvoiceServiceImpl.java:1620–1643 and account-main/src/main/java/com/erp/account/util/InvoiceCalculationHelper.java:91–97 use BigDecimal and round to whole units. A numerical variance is Unverified. Compare half-rupee ties, fractional quantities, discounts, interstate and split tax, and credit note reversals. Check scanner Enter, Tab order, autofocus and Escape on a real till.
- **Lists and resource use.** The invoice customer preload requests 500 customers (features/sales/pages/SalesInvoices.jsx:136–138). Product category and GRN warehouse queries request 200 (features/inventory/pages/ProductManagement.jsx:91 and features/purchase/pages/GoodsReceipts.jsx:221). Verify selection beyond those limits. Bulk email and PDF operations await individual requests at SalesInvoices.jsx:143–195. Profile large selections and use bounded concurrency if needed. The auth timeout clears at routes/AppRoutes.jsx:428, dialog events detach at utils/confirmDialog.jsx:29–32 and PDF URLs are revoked at features/sales/components/InvoiceFormModal.jsx:307. No measured leak. Socket teardown, virtualized grid performance, unnecessary renders, image optimization and runtime console warnings remain Unverified.
- **Resilience and safety.** Save handlers generally await server response. No offline outbox or optimistic rollback was established in the sale path (features/sales/pages/SalesInvoices.jsx:295–377). The refresh path retains sessions during network errors. Source search under ERP/src found no direct dangerouslySetInnerHTML match. This does not establish absence of XSS, embedded secrets or sensitive logging. No credential values were collected. Verify production redaction and browser storage policy separately.
- **Contract examples.** A0375 wraps the invoice body as data and the controller requests RequestWrapper at account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:47–50. A0219 wraps a Spring page which api/common/baseApi.js:195–204 flattens. A0325 follows a separate Page contract. A0774 returns ApiResponse.paginated. These examples explain why client-by-client payload and pagination fixtures matter. The inventory API barrel re-exports hooks and raw adapters at api/inventory/index.js:1–36. Candidate lists therefore include supporting lookups and alternate methods. Inspect the named call site before classifying an operation as used.

## Prioritized fix roadmap

| Phase | Work in order | Acceptance check |
|---|---|---|
| 1 · Protect balances and staff records | Decide approval lifecycle and actor ownership (B01, B03–04), remove sample audit history (F08), align role gates and session handling (F12–13, F23, B02). | Rejected opening stock leaves no live delta. Two staff accounts see only permitted records. Audit history comes from the selected shop. |
| 2 · Unblock counter work | Fix product and mutation signatures F01, F04–05. Make invoice print and submission retry-safe F02, F18–20. Settle through receipts F03, B09 and unify posting verbs F27. | Create, edit and scan one item. Save once, reprint twice, collect partly then fully, reverse and reconcile stock, ledger and dues after refresh. |
| 3 · Restore reliable navigation and lists | F06–07, F09–11, F14–17, F21–22, F24, F26 and B05–08, B10–11. | Deep-link both company and global routes. Filter across multiple pages, change company during a slow query, disconnect and retry, export and reconcile totals. |
| 4 · Shop readiness | F25, F28–29 plus validated feature gaps below. Add regression coverage during each earlier phase. | Keyboard-only checkout, tablet and mobile review, receipt printer exercise and a witnessed shift close. Run build, lint, type checks and browser suite in CI. |

**Quick wins** include replacing the fixed audit data with an unavailable state until connected, fixing the missing permission variable, awaiting confirmation, returning the created ID, preserving company prefixes and naming the modal. **Larger refactors** include one canonical route and permission registry, one query/mutation contract, an approval-aware posting lifecycle and idempotent receipt allocation. Do not enable direct edits to stock balances to satisfy a stale client.

### Missing or unproven shop capabilities

These are requirements to validate, excluded from defect counts. **Unverified** means no complete path was established in the cited surface. The presence of a field or an adjacent module does not demonstrate a full workflow.

1. Guided first-sale checklist covering business profile, GST, units, categories, stock, payment modes and receipt printer. See walkthrough A.
2. Variant matrix, bulk import with preview and rejected rows, reorder policy by warehouse and reliable label printing. See walkthrough B.
3. Scanner-first POS, hold/resume, split tender with change, offline recovery, original-bill return and tracked refund. See walkthrough C.
4. Partial receiving and supplier statement matching, ageing reminders, customer statement delivery and day-end drawer reconciliation by cashier and tender. See D–F.
5. Reconciled sales, margin and stock reports with saved filter sets, scoped exports and real staff activity from the same company. See G–H.

## Inventory guide

Use the browser or editor search for a route or API ID. The appendices preserve duplicate declarations to support review. Static candidates including unmatched verbs are a triage list and excluded from counts unless separately recorded above.


## Route inventory

Paths are relative to the router base. Each row is a declaration, including redirects, index routes and collisions. Public means no outer auth gate, Auth means session, Co adds company context, SA adds super_admin. A suffix names the explicit module gate. ProtectedRoute also applies company selection rules and owner and super-admin exceptions. These describe client declarations only. Read JS paths relative to ERP/src/. Shared mounts come from AppRoutes.jsx lines 672–682, 735, 803, 827 and SharedCompanyRoutes.jsx lines 198–199.

API IDs summarize candidate calls in the page and imported modules up to three levels deep, excluding common infrastructure and most barrels, with hook-name filtering for injected RTK endpoints. Ranges are inclusive. An imported service can expose more actions than this screen uses. L / E / X are source signals for loading, empty and error, respectively. A dash means no local signal located. Shared widgets may supply states, and action errors may mask absent list errors. The last column gives a sample matching path literal outside routes, preferring layout files. It can be a config or a comparison. Dynamic menus, actual link visibility, imported calls and state coverage are **Unverified** unless traced in the findings.

| Route | Component · declaration | Role access | API candidates | L/E/X | Linked from or path reference |
| --- | --- | --- | --- | --- | --- |
| `/` | RootIndexHandler · routes/AppRoutes.jsx:445 | Public | — | -/-/- | — |
| `/*` | NotFound · routes/AppRoutes.jsx:949 | Public | — | -/-/- | — |
| `/403` | NotAuthorized · routes/AppRoutes.jsx:473 | Public | — | -/-/- | layouts/OwnerLayout.jsx:107 |
| `/:moduleCode/login` | Navigate · routes/AppRoutes.jsx:460 | Public | — | -/-/- | — |
| `/account` | Navigate · routes/AppRoutes.jsx:677 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:100 |
| `/account/*` | AccountRedirectHandler · routes/AppRoutes.jsx:676 | Auth | — | -/-/- | — |
| `/account/callback` | AuthCallback · routes/AppRoutes.jsx:463 | Public | A0047, A0992, A1004, A1007, A1010, A1198, A1200–A1202 | -/-/X | utils/moduleAccess.js:276 |
| `/accounting-periods` | Navigate · routes/SharedAccountsRoutes.jsx:161 | Auth | — | -/-/- | — |
| `/accounts` | Navigate · routes/AppRoutes.jsx:670 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:99 |
| `/accounts/accounting-periods` | Navigate · routes/SharedAccountsRoutes.jsx:161 | Auth | — | -/-/- | — |
| `/accounts/bank-accounts` | Navigate · routes/SharedAccountsRoutes.jsx:162 | Auth | — | -/-/- | — |
| `/accounts/budget` | BudgetManagement · routes/SharedAccountsRoutes.jsx:1098 | Auth+BUDGET_HEADERS | A0081, A0091, A0095 | L/E/- | — |
| `/accounts/budget/budget-headers` | BudgetHeaders · routes/SharedAccountsRoutes.jsx:439 | Auth+BUDGET_HEADERS | A0081–A0082, A0084–A0100, A0102–A0103, A0106–A0108, A0185–A0190 | L/E/X | metadata/resourceRegistry.js:926 |
| `/accounts/budget/budget-headers/:id` | BudgetHeaderDetails · routes/SharedAccountsRoutes.jsx:447 | Auth+BUDGET_HEADERS | A0081–A0082, A0084–A0090 | L/E/X | features/finance/pages/BudgetHeaders.jsx:243 |
| `/accounts/budget/budget-lines` | BudgetLines · routes/SharedAccountsRoutes.jsx:455 | Auth+BUDGET_LINES | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/BudgetLineDetails.jsx:198 |
| `/accounts/budget/budget-lines/:id` | BudgetLineDetails · routes/SharedAccountsRoutes.jsx:463 | Auth+BUDGET_LINES | A0089, A0091–A0100 | L/E/X | — |
| `/accounts/callback` | AuthCallback · routes/AppRoutes.jsx:464 | Public | A0047, A0992, A1004, A1007, A1010, A1198, A1200–A1202 | -/-/X | utils/moduleAccess.js:277 |
| `/accounts/chart-of-accounts` | Navigate · routes/SharedAccountsRoutes.jsx:157 | Auth | — | -/-/- | — |
| `/accounts/customers` | Navigate · routes/SharedAccountsRoutes.jsx:158 | Auth | — | -/-/- | — |
| `/accounts/dashboard` | AccountDashboard · routes/AppRoutes.jsx:671 | Auth+ACCOUNTS | A0047, A1004 | L/E/X | layouts/OwnerTopHeader.jsx:90 |
| `/accounts/dashboard` | AccountDashboard · routes/SharedAccountsRoutes.jsx:123 | Auth | A0047, A1004 | L/E/X | layouts/OwnerTopHeader.jsx:90 |
| `/accounts/fiscal-years` | Navigate · routes/SharedAccountsRoutes.jsx:160 | Auth | — | -/-/- | — |
| `/accounts/goods-receipts` | GoodsReceipts · routes/SharedAccountsRoutes.jsx:813 | Auth+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | — |
| `/accounts/masters/account-categories` | AccountCategories · routes/SharedAccountsRoutes.jsx:261 | Auth+ACCOUNT_CATEGORIES | A0005–A0006, A0008–A0011 | L/E/X | features/account/config/financeSidebarConfig.js:41 |
| `/accounts/masters/account-categories/:id` | AccountCategoryDetails · routes/SharedAccountsRoutes.jsx:269 | Auth+ACCOUNT_CATEGORIES | A0005–A0006, A0008–A0011 | L/E/X | features/finance/pages/AccountCategories.jsx:158 |
| `/accounts/masters/account-groups` | AccountGroups · routes/SharedAccountsRoutes.jsx:277 | Auth+ACCOUNT_GROUPS | A0005–A0006, A0008–A0013, A0015–A0018 | L/E/X | features/account/config/financeSidebarConfig.js:40 |
| `/accounts/masters/account-groups/:id` | AccountGroupDetails · routes/SharedAccountsRoutes.jsx:285 | Auth+ACCOUNT_GROUPS | A0005–A0006, A0008–A0013, A0015–A0018 | L/E/X | features/finance/pages/AccountGroups.jsx:207 |
| `/accounts/masters/bank-accounts` | BankAccounts · routes/SharedAccountsRoutes.jsx:229 | Auth+BANK_ACCOUNTS | A0050–A0051, A0053–A0063 | L/E/X | metadata/resourceRegistry.js:249 |
| `/accounts/masters/bank-accounts/:id` | BankAccountDetails · routes/SharedAccountsRoutes.jsx:237 | Auth+BANK_ACCOUNTS | A0050–A0051, A0054–A0063 | L/E/X | features/finance/pages/BankAccounts.jsx:395 |
| `/accounts/masters/bank-accounts/:id/ledger` | BankLedger · routes/SharedAccountsRoutes.jsx:115 | Auth+BANK_ACCOUNTS | A0050–A0051, A0054–A0063 | L/E/X | features/finance/pages/BankLedger.jsx:287 |
| `/accounts/masters/chart-of-accounts` | ChartOfAccounts · routes/SharedAccountsRoutes.jsx:181 | Auth+CHART_OF_ACCOUNTS | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/LedgerDetails.jsx:211 |
| `/accounts/masters/chart-of-accounts/:id` | LedgerDetails · routes/SharedAccountsRoutes.jsx:189 | Auth+CHART_OF_ACCOUNTS | A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/LedgerDetails.jsx:440 |
| `/accounts/masters/customers` | CustomerManagement · routes/SharedAccountsRoutes.jsx:197 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | metadata/resourceRegistry.js:22 |
| `/accounts/masters/customers/:id` | CustomerDetails · routes/SharedAccountsRoutes.jsx:205 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | features/account/pages/CustomerManagement.jsx:226 |
| `/accounts/masters/expense-categories` | ExpenseCategoriesManagement · routes/SharedAccountsRoutes.jsx:245 | Auth+EXPENSES | A0174–A0180 | L/E/X | features/account/config/financeSidebarConfig.js:44 |
| `/accounts/masters/expense-categories/:id` | ExpenseCategoryDetails · routes/SharedAccountsRoutes.jsx:253 | Auth+EXPENSES | A0174–A0180 | L/E/X | features/account/pages/ExpenseCategoriesManagement.jsx:185 |
| `/accounts/masters/gst-slabs` | GstSlabs · routes/SharedAccountsRoutes.jsx:293 | Auth+GST_SLABS | A0226–A0227, A0229–A0231 | L/E/X | features/finance/pages/GstSlabDetails.jsx:92 |
| `/accounts/masters/gst-slabs/:id` | GstSlabDetails · routes/SharedAccountsRoutes.jsx:301 | Auth+GST_SLABS | A0226–A0227, A0229–A0231 | L/-/X | features/finance/pages/GstSlabs.jsx:282 |
| `/accounts/masters/hsn-sac` | HsnSac · routes/SharedAccountsRoutes.jsx:309 | Auth+HSN_SAC | A0242–A0249 | L/E/X | features/finance/pages/HsnReport.jsx:60 |
| `/accounts/masters/hsn-sac/:id` | HsnSacDetails · routes/SharedAccountsRoutes.jsx:317 | Auth+HSN_SAC | A0242–A0249 | L/-/X | features/finance/pages/HsnSac.jsx:321 |
| `/accounts/masters/ledgers` | ChartOfAccounts · routes/SharedAccountsRoutes.jsx:165 | Auth+CHART_OF_ACCOUNTS | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108 | L/E/X | config/shortcutConfig.js:154 |
| `/accounts/masters/ledgers/:id` | LedgerDetails · routes/SharedAccountsRoutes.jsx:173 | Auth+CHART_OF_ACCOUNTS | A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/ChartOfAccounts.jsx:231 |
| `/accounts/masters/vendors` | VendorManagement · routes/SharedAccountsRoutes.jsx:213 | Auth+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | metadata/resourceRegistry.js:146 |
| `/accounts/masters/vendors/:id` | VendorDetails · routes/SharedAccountsRoutes.jsx:221 | Auth+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/account/pages/VendorManagement.jsx:173 |
| `/accounts/organization/accounting-periods` | AccountingPeriods · routes/SharedAccountsRoutes.jsx:140 | Auth+ACCOUNTING_PERIODS | A0019, A0021, A0023–A0027, A0185–A0190 | L/E/X | features/account/config/financeSidebarConfig.js:42 |
| `/accounts/organization/accounting-periods/:id` | AccountingPeriodDetails · routes/SharedAccountsRoutes.jsx:148 | Auth+ACCOUNTING_PERIODS | A0019, A0021, A0023–A0027, A0185–A0190 | L/E/X | — |
| `/accounts/organization/financial-years` | FiscalYears · routes/SharedAccountsRoutes.jsx:124 | Auth+FISCAL_YEARS | A0185–A0190 | L/E/X | features/finance/pages/FiscalYearDetails.jsx:283 |
| `/accounts/organization/financial-years/:id` | FiscalYearDetails · routes/SharedAccountsRoutes.jsx:132 | Auth+FISCAL_YEARS | A0185–A0190 | L/E/X | features/finance/pages/FiscalYears.jsx:292 |
| `/accounts/payments` | APPayments · routes/SharedAccountsRoutes.jsx:837 | Auth+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/profile` | ProfilePage · routes/AppRoutes.jsx:674 | Auth | A0047, A1004, A1007, A1010, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/- | — |
| `/accounts/purchase-invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:821 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/accounts/purchase-invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:829 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/accounts/purchase-orders` | PurchaseOrders · routes/SharedAccountsRoutes.jsx:789 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/accounts/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedAccountsRoutes.jsx:805 | Auth+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/accounts/purchase-orders/new` | PurchaseOrderCreate · routes/SharedAccountsRoutes.jsx:797 | Auth+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/accounts/purchase-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:741 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/purchase-requisitions` | PurchaseRequests · routes/SharedAccountsRoutes.jsx:669 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedAccountsRoutes.jsx:685 | Auth+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/accounts/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:693 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/accounts/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:496 | Auth | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | — |
| `/accounts/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:677 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/accounts/purchases/invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:887 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | features/purchase/pages/APInvoiceDetails.jsx:227 |
| `/accounts/purchases/invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:895 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | features/purchase/pages/APInvoices.jsx:367 |
| `/accounts/reports/balance-sheet` | BalanceSheet · routes/SharedAccountsRoutes.jsx:1079 | Auth+REPORTS | A0185–A0190, A0204, A0342, A0344, A0514 | L/E/X | components/module-tabs/tabConfig.js:255 |
| `/accounts/reports/bank-ledger` | BankLedger · routes/SharedAccountsRoutes.jsx:1076 | Auth+REPORTS | A0050–A0051, A0054–A0063 | L/E/X | — |
| `/accounts/reports/budget-variance` | BudgetVarianceReport · routes/SharedAccountsRoutes.jsx:1073 | Auth+BUDGET_HEADERS | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/- | — |
| `/accounts/reports/cash-flow` | CashFlow · routes/SharedAccountsRoutes.jsx:1080 | Auth+REPORTS | A0185–A0190, A0346–A0347, A0349 | L/E/X | components/module-tabs/tabConfig.js:266 |
| `/accounts/reports/gst` | Navigate · routes/SharedAccountsRoutes.jsx:1081 | Auth+GST_REPORTS | — | -/-/- | features/account/config/financeSidebarConfig.js:75 |
| `/accounts/reports/gst/export` | ExportReportsPage · routes/SharedAccountsRoutes.jsx:1086 | Auth+GST_REPORTS | A0353 | -/E/X | components/module-tabs/tabConfig.js:466 |
| `/accounts/reports/gst/gstr1` | GstReportPage · routes/SharedAccountsRoutes.jsx:1082 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:431 |
| `/accounts/reports/gst/gstr2b` | Gstr2bHistoryPage · routes/SharedAccountsRoutes.jsx:1087 | Auth+GST_REPORTS | A0353 | L/E/X | components/module-tabs/tabConfig.js:459 |
| `/accounts/reports/gst/gstr3b` | GstReportPage · routes/SharedAccountsRoutes.jsx:1083 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:438 |
| `/accounts/reports/gst/hsn-summary` | GstReportPage · routes/SharedAccountsRoutes.jsx:1084 | Auth+GST_REPORTS | A0353 | -/-/- | features/finance/pages/HsnSac.jsx:358 |
| `/accounts/reports/gst/itc` | GstReportPage · routes/SharedAccountsRoutes.jsx:1085 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:452 |
| `/accounts/reports/hsn-report` | HsnReport · routes/SharedAccountsRoutes.jsx:1071 | Auth+REPORTS | A0242–A0249 | L/E/- | — |
| `/accounts/reports/ledger` | GeneralLedger · routes/SharedAccountsRoutes.jsx:1075 | Auth+REPORTS | A0102–A0103, A0106–A0108, A0206, A0515 | L/E/X | components/common/SearchAccount.jsx:263 |
| `/accounts/reports/ledger/:accountId` | LedgerView · routes/SharedAccountsRoutes.jsx:1077 | Auth+REPORTS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/accounts/reports/profit-loss` | ProfitLoss · routes/SharedAccountsRoutes.jsx:1078 | Auth+REPORTS | A0185–A0190, A0208, A0356, A0358, A0516 | L/E/X | components/module-tabs/tabConfig.js:244 |
| `/accounts/reports/sac-report` | SacReport · routes/SharedAccountsRoutes.jsx:1074 | Auth+REPORTS | A0242–A0249 | L/E/- | — |
| `/accounts/reports/tax-reports` | GstReports · routes/SharedAccountsRoutes.jsx:1072 | Auth+TAX_REPORTS | — | -/-/- | — |
| `/accounts/reports/trial-balance` | TrialBalance · routes/SharedAccountsRoutes.jsx:1070 | Auth+REPORTS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0185–A0190, A0206, A0210, A0360, A0362, A0515, A0517 | L/E/X | config/shortcutConfig.js:168 |
| `/accounts/rfqs` | RFQs · routes/SharedAccountsRoutes.jsx:701 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/accounts/rfqs/:id` | RFQDetail · routes/SharedAccountsRoutes.jsx:717 | Auth+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/rfqs/:id/edit` | RFQForm · routes/SharedAccountsRoutes.jsx:725 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/rfqs/new` | RFQForm · routes/SharedAccountsRoutes.jsx:709 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/sales/invoices` | SalesInvoices · routes/SharedAccountsRoutes.jsx:407 | Auth+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | layouts/SidebarNavUtils.js:20 |
| `/accounts/sales/invoices/:id` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:423 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrdersPage.jsx:69 |
| `/accounts/sales/invoices/:invoiceId` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:431 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrdersPage.jsx:69 |
| `/accounts/sales/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedAccountsRoutes.jsx:415 | Auth+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | features/sales/pages/SalesOrdersPage.jsx:125 |
| `/accounts/settings` | SettingsPage · routes/AppRoutes.jsx:675 | Auth | A0946–A0947, A0949–A0950, A0952–A0953, A0955–A0956, A0965, A1042 | -/-/X | components/settings/settingsNavigation.js:138 |
| `/accounts/settings/audit-logs` | AuditLogsPage · routes/SharedAccountsRoutes.jsx:1104 | Auth+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | features/account/config/financeSidebarConfig.js:124 |
| `/accounts/settings/sales` | SalesSettings · routes/SharedAccountsRoutes.jsx:1101 | Auth+FINANCE | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/accounts/settings/tax-compliance` | TaxComplianceSettings · routes/SharedAccountsRoutes.jsx:1102 | Auth+SETTINGS | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/accounts/settings/workflow` | ApprovalWorkflow · routes/SharedAccountsRoutes.jsx:1103 | Auth+APPROVALS | A0262 | L/E/- | — |
| `/accounts/supplier-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:749 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedAccountsRoutes.jsx:765 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:773 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/accounts/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedAccountsRoutes.jsx:781 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:562 | Auth | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | — |
| `/accounts/supplier-quotations/new` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:757 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/accounts/supplier-quotes` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:733 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/tax/gst-master` | GstMaster · routes/SharedAccountsRoutes.jsx:1091 | Auth+GST_MASTER | A0232–A0234, A0236–A0239, A0241 | -/-/- | features/account/config/financeSidebarConfig.js:113 |
| `/accounts/tax/gst-registrations` | GstRegistrations · routes/SharedAccountsRoutes.jsx:1094 | Auth+GST_MASTER | A0232–A0234, A0236–A0237 | L/E/X | — |
| `/accounts/tax/gst-registrations/:id` | GstRegistrationsDetails · routes/SharedAccountsRoutes.jsx:1095 | Auth+GST_MASTER | A0235 | L/E/X | features/finance/pages/GstRegistrations.jsx:236 |
| `/accounts/tax/gst-state-master` | GstStateMaster · routes/SharedAccountsRoutes.jsx:1092 | Auth+GST_MASTER | A0237–A0239, A0241 | L/E/X | features/finance/pages/GstStateMasterDetails.jsx:104 |
| `/accounts/tax/gst-state-master/:id` | GstStateMasterDetails · routes/SharedAccountsRoutes.jsx:1093 | Auth+GST_MASTER | A0240 | L/E/X | — |
| `/accounts/transactions/ap-payments` | ApPayments · routes/SharedAccountsRoutes.jsx:1042 | Auth+AP_PAYMENTS | A0028–A0029, A0031–A0034, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288, A0295, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/finance/pages/ApPaymentDetails.jsx:70 |
| `/accounts/transactions/ap-payments/:id` | ApPaymentDetails · routes/SharedAccountsRoutes.jsx:1050 | Auth+AP_PAYMENTS | A0028–A0029, A0031–A0034, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288, A0295, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/finance/pages/ApPayments.jsx:331 |
| `/accounts/transactions/bank-reconciliation` | BankReconciliation · routes/SharedAccountsRoutes.jsx:1059 | Auth+BANK_TRANSACTIONS | A0050, A0064–A0066, A0068–A0069, A0071–A0079 | L/E/X | features/finance/pages/BankTransactions.jsx:414 |
| `/accounts/transactions/banking` | BankTransactions · routes/SharedAccountsRoutes.jsx:1025 | Auth+BANK_TRANSACTIONS | A0050–A0051, A0054–A0069, A0071–A0079 | L/E/X | config/shortcutConfig.js:73 |
| `/accounts/transactions/banking/:id` | BankTransactionDetails · routes/SharedAccountsRoutes.jsx:1033 | Auth+BANK_TRANSACTIONS | A0050, A0064–A0066, A0068–A0069, A0071–A0079 | L/-/X | — |
| `/accounts/transactions/credit-notes` | CreditNotes · routes/SharedAccountsRoutes.jsx:993 | Auth+CREDIT_NOTES | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0118–A0119, A0121–A0129, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0527, A0531, A0535, A0755, A0821–A0822, A0824–A0826, A1021, A1317–A1318 | L/E/X | metadata/resourceRegistry.js:724 |
| `/accounts/transactions/credit-notes/:id` | CreditNoteDetails · routes/SharedAccountsRoutes.jsx:1001 | Auth+CREDIT_NOTES | A0118–A0119, A0121–A0129 | L/E/X | — |
| `/accounts/transactions/debit-notes` | DebitNotes · routes/SharedAccountsRoutes.jsx:1009 | Auth+DEBIT_NOTES | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0160–A0161, A0164–A0172, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | metadata/resourceRegistry.js:786 |
| `/accounts/transactions/debit-notes/:id` | DebitNoteDetails · routes/SharedAccountsRoutes.jsx:1017 | Auth+DEBIT_NOTES | A0160–A0161, A0164–A0172 | L/E/X | — |
| `/accounts/transactions/delivery-challans` | DeliveryChallansPage · routes/SharedAccountsRoutes.jsx:383 | Auth+QUOTATIONS | A0131, A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428–A0429, A0431–A0437, A0477, A0485, A0518–A0519, A0526, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | layouts/SidebarNavUtils.js:16 |
| `/accounts/transactions/expense-reports` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:878 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:155 |
| `/accounts/transactions/expense-requests` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:862 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:115 |
| `/accounts/transactions/expenses` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:846 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | metadata/resourceRegistry.js:994 |
| `/accounts/transactions/expenses/:tab` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:854 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/accounts/transactions/goods-receipts` | GoodsReceipts · routes/SharedAccountsRoutes.jsx:617 | Auth+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | layouts/SidebarNavUtils.js:64 |
| `/accounts/transactions/journal` | JournalEntries · routes/SharedAccountsRoutes.jsx:908 | Auth+GL_JOURNALS | A0019, A0021, A0023–A0027, A0102–A0103, A0106–A0108, A0185–A0190, A0202–A0218 | L/E/X | config/shortcutConfig.js:112 |
| `/accounts/transactions/journal-entries` | Navigate · routes/SharedAccountsRoutes.jsx:905 | Auth | — | -/-/- | — |
| `/accounts/transactions/journal-lines` | JournalLines · routes/SharedAccountsRoutes.jsx:924 | Auth+GL_JOURNALS | A0102–A0103, A0106–A0108, A0193–A0201, A0203, A0212, A0214 | L/E/X | components/module-tabs/tabConfig.js:182 |
| `/accounts/transactions/journal-lines/:id` | JournalLineDetails · routes/SharedAccountsRoutes.jsx:932 | Auth+GL_JOURNALS | A0101, A0193–A0201, A0203, A0212, A0214 | L/E/X | features/finance/pages/JournalLines.jsx:553 |
| `/accounts/transactions/journal-lines/account/:accountId` | JournalLinesByAccount · routes/SharedAccountsRoutes.jsx:948 | Auth+GL_JOURNALS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/accounts/transactions/journal-lines/journal/:journalId` | JournalLinesByJournal · routes/SharedAccountsRoutes.jsx:940 | Auth+GL_JOURNALS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/accounts/transactions/journal/:id` | JournalEntryDetails · routes/SharedAccountsRoutes.jsx:916 | Auth+GL_JOURNALS | A0020, A0102–A0103, A0106–A0108, A0185, A0202–A0218 | L/E/X | features/finance/pages/JournalEntries.jsx:608 |
| `/accounts/transactions/journals` | Navigate · routes/SharedAccountsRoutes.jsx:906 | Auth | — | -/-/- | — |
| `/accounts/transactions/payment-vouchers` | Navigate · routes/SharedAccountsRoutes.jsx:973 | Auth | — | -/-/- | — |
| `/accounts/transactions/payments` | APPayments · routes/SharedAccountsRoutes.jsx:625 | Auth+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | config/shortcutConfig.js:86 |
| `/accounts/transactions/payments` | PaymentVouchers · routes/SharedAccountsRoutes.jsx:957 | Auth+PAYMENT_VOUCHERS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | config/shortcutConfig.js:86 |
| `/accounts/transactions/payments/:id` | PaymentVoucherDetails · routes/SharedAccountsRoutes.jsx:965 | Auth+PAYMENT_VOUCHERS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | features/purchase/pages/PaymentVouchers.jsx:645 |
| `/accounts/transactions/proforma-invoices` | ProformaInvoicesPage · routes/SharedAccountsRoutes.jsx:351 | Auth+QUOTATIONS | A0050–A0051, A0054–A0063, A0102, A0131, A0142, A0226, A0233, A0237, A0242, A0326, A0416, A0475–A0477, A0479–A0484, A0487, A0493–A0494, A0496, A0500, A0520, A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942 | L/E/X | layouts/SidebarNavUtils.js:12 |
| `/accounts/transactions/proforma-invoices/:id` | ProformaInvoiceDetails · routes/SharedAccountsRoutes.jsx:359 | Auth+QUOTATIONS | A0050, A0102, A0131, A0142, A0173, A0221, A0226, A0233, A0237, A0242, A0324, A0409–A0411, A0414–A0417, A0428, A0431, A0437, A0476–A0477, A0480–A0485, A0487, A0493–A0494, A0496, A0500, A0518, A0520, A0526–A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942, A1298, A1300–A1301, A1305, A1308 | L/-/X | features/sales/pages/QuotationDetails.jsx:845 |
| `/accounts/transactions/purchase` | APInvoices · routes/SharedAccountsRoutes.jsx:633 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:70 |
| `/accounts/transactions/purchase-invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:641 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:72 |
| `/accounts/transactions/purchase-invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:657 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/accounts/transactions/purchase-orders` | PurchaseOrders · routes/SharedAccountsRoutes.jsx:593 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/SidebarNavUtils.js:56 |
| `/accounts/transactions/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedAccountsRoutes.jsx:609 | Auth+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | features/purchase/pages/PurchaseOrderDetails.jsx:109 |
| `/accounts/transactions/purchase-orders/new` | PurchaseOrderCreate · routes/SharedAccountsRoutes.jsx:601 | Auth+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | features/purchase/pages/PurchaseOrders.jsx:503 |
| `/accounts/transactions/purchase-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:537 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:44 |
| `/accounts/transactions/purchase-requisitions` | PurchaseRequests · routes/SharedAccountsRoutes.jsx:473 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:32 |
| `/accounts/transactions/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedAccountsRoutes.jsx:489 | Auth+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | features/purchase/pages/RFQDetail.jsx:204 |
| `/accounts/transactions/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:497 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/purchase/pages/PurchaseRequests.jsx:486 |
| `/accounts/transactions/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:488 | Auth | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | features/purchase/pages/PurchaseRequests.jsx:781 |
| `/accounts/transactions/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:481 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/purchase/pages/PurchaseRequests.jsx:781 |
| `/accounts/transactions/purchase/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:649 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/accounts/transactions/quotations` | QuotationsPage · routes/SharedAccountsRoutes.jsx:343 | Auth+QUOTATIONS | A0050, A0102, A0131, A0142, A0226, A0233, A0237, A0242, A0374, A0385, A0416, A0475, A0477, A0486–A0487, A0492–A0497, A0499–A0501, A0519, A0521, A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942 | L/E/X | layouts/SidebarNavUtils.js:10 |
| `/accounts/transactions/quotations/:id` | QuotationDetails · routes/SharedAccountsRoutes.jsx:391 | Auth+QUOTATIONS | A0050, A0102, A0173, A0221, A0324, A0409–A0411, A0414–A0417, A0428, A0431, A0437, A0477, A0485, A0493, A0495–A0497, A0499–A0500, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrderDetails.jsx:251 |
| `/accounts/transactions/receipt-vouchers` | Navigate · routes/SharedAccountsRoutes.jsx:976 | Auth | — | -/-/- | components/module-tabs/tabConfig.js:51 |
| `/accounts/transactions/receipts` | ReceiptVouchers · routes/SharedAccountsRoutes.jsx:977 | Auth+RECEIPTS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0243, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | layouts/SidebarNavUtils.js:22 |
| `/accounts/transactions/receipts/:id` | ReceiptVoucherDetails · routes/SharedAccountsRoutes.jsx:985 | Auth+RECEIPTS | A0218, A0325–A0335, A0430 | L/E/X | features/finance/pages/ReceiptVouchers.jsx:470 |
| `/accounts/transactions/reimbursements` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:870 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:142 |
| `/accounts/transactions/rfqs` | RFQs · routes/SharedAccountsRoutes.jsx:505 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | layouts/SidebarNavUtils.js:38 |
| `/accounts/transactions/rfqs/:id` | RFQDetail · routes/SharedAccountsRoutes.jsx:521 | Auth+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/transactions/rfqs/:id/edit` | RFQForm · routes/SharedAccountsRoutes.jsx:529 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/transactions/rfqs/new` | RFQForm · routes/SharedAccountsRoutes.jsx:513 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/accounts/transactions/sales` | SalesInvoices · routes/SharedAccountsRoutes.jsx:327 | Auth+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | layouts/SidebarNavUtils.js:18 |
| `/accounts/transactions/sales-invoices` | Navigate · routes/SharedAccountsRoutes.jsx:975 | Auth | — | -/-/- | components/module-tabs/tabConfig.js:44 |
| `/accounts/transactions/sales-orders` | SalesOrdersPage · routes/SharedAccountsRoutes.jsx:367 | Auth+QUOTATIONS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | layouts/SidebarNavUtils.js:14 |
| `/accounts/transactions/sales-orders/:id` | SalesOrderDetails · routes/SharedAccountsRoutes.jsx:375 | Auth+QUOTATIONS | A0173, A0221, A0324–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0430–A0432, A0435–A0437, A0477, A0485, A0496, A0518, A0526, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/-/X | features/sales/pages/QuotationsPage.jsx:459 |
| `/accounts/transactions/sales/:id` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:399 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/DeliveryChallansPage.jsx:253 |
| `/accounts/transactions/sales/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedAccountsRoutes.jsx:335 | Auth+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/accounts/transactions/supplier-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:553 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:48 |
| `/accounts/transactions/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedAccountsRoutes.jsx:569 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:454 |
| `/accounts/transactions/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:577 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:464 |
| `/accounts/transactions/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedAccountsRoutes.jsx:585 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:475 |
| `/accounts/transactions/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:554 | Auth | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | features/purchase/pages/SupplierQuotations.jsx:515 |
| `/accounts/transactions/supplier-quotations/new` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:561 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:515 |
| `/accounts/transactions/supplier-quotes` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:545 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:46 |
| `/accounts/vendors` | Navigate · routes/SharedAccountsRoutes.jsx:159 | Auth | — | -/-/- | — |
| `/admin` | AdminDashboard · routes/AppRoutes.jsx:738 | Auth+SSO | A0002, A0045, A1044 | L/-/X | layouts/OwnerSidebar.jsx:146 |
| `/admin-login` | AdminLogin · routes/AppRoutes.jsx:461 | Public | A0047, A1002, A1004, A1007–A1008, A1010, A1200 | L/-/X | utils/moduleAccess.js:281 |
| `/admin/system-logs` | SystemLogsPage · routes/AppRoutes.jsx:739 | Auth+SSO | — | -/E/X | — |
| `/auth/callback` | AuthCallback · routes/AppRoutes.jsx:462 | Public | A0047, A0992, A1004, A1007, A1010, A1198, A1200–A1202 | -/-/X | api/common/logout.js:30 |
| `/automation` | AutomationListPage · routes/AppRoutes.jsx:720 | Auth+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | layouts/dynamicSidebarConfig.js:516 |
| `/automation/:id` | AutomationEditorPage · routes/AppRoutes.jsx:725 | Auth+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | — |
| `/automation/executions` | AutomationExecutionsPage · routes/AppRoutes.jsx:723 | Auth+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/automation-builder/pages/AutomationListPage.jsx:347 |
| `/automation/executions/:executionId` | AutomationExecutionDetailPage · routes/AppRoutes.jsx:724 | Auth+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/automation-builder/pages/AutomationExecutionsPage.jsx:251 |
| `/automation/workflows` | AutomationListPage · routes/AppRoutes.jsx:721 | Auth+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/workflows/pages/WorkflowManagementPage.jsx:755 |
| `/automation/workflows/:workflowId` | AutomationEditorPage · routes/AppRoutes.jsx:722 | Auth+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/automation-builder/pages/AutomationListPage.jsx:289 |
| `/bank-accounts` | Navigate · routes/SharedAccountsRoutes.jsx:162 | Auth | — | -/-/- | — |
| `/budget` | BudgetManagement · routes/SharedAccountsRoutes.jsx:1098 | Auth+BUDGET_HEADERS | A0081, A0091, A0095 | L/E/- | — |
| `/budget/budget-headers` | BudgetHeaders · routes/SharedAccountsRoutes.jsx:439 | Auth+BUDGET_HEADERS | A0081–A0082, A0084–A0100, A0102–A0103, A0106–A0108, A0185–A0190 | L/E/X | — |
| `/budget/budget-headers/:id` | BudgetHeaderDetails · routes/SharedAccountsRoutes.jsx:447 | Auth+BUDGET_HEADERS | A0081–A0082, A0084–A0090 | L/E/X | — |
| `/budget/budget-lines` | BudgetLines · routes/SharedAccountsRoutes.jsx:455 | Auth+BUDGET_LINES | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/X | — |
| `/budget/budget-lines/:id` | BudgetLineDetails · routes/SharedAccountsRoutes.jsx:463 | Auth+BUDGET_LINES | A0089, A0091–A0100 | L/E/X | — |
| `/c/:companyCode` | CompanyRedirect · routes/AppRoutes.jsx:457 | Public | — | -/-/- | — |
| `/c/:companyCode/login` | Login · routes/AppRoutes.jsx:456 | Public | A0047, A1002, A1004, A1007, A1010, A1039, A1133, A1200 | L/E/X | — |
| `/chart-of-accounts` | Navigate · routes/SharedAccountsRoutes.jsx:157 | Auth | — | -/-/- | — |
| `/chat` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:202 | Auth | — | -/-/- | layouts/OwnerLayout.jsx:126 |
| `/chat/:channelId` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:203 | Auth | — | -/-/- | — |
| `/company-dashboard` | CompanyDashboard · routes/AppRoutes.jsx:731 | Auth | A1044 | L/-/X | layouts/OwnerSidebar.jsx:86 |
| `/company-select` | CompanySelect · routes/AppRoutes.jsx:612 | Public | A0042–A0045, A0047–A0048, A0992, A1002–A1005, A1007–A1010, A1012, A1021, A1039, A1133, A1170, A1198, A1200–A1202 | L/E/X | layouts/CompanyLayout.jsx:291 |
| `/company/:companyId` | CompanyLayout · routes/AppRoutes.jsx:785 | Co | A0001, A0042–A0045, A0047–A0048, A0110, A0967, A1002–A1005, A1007–A1012, A1021, A1024, A1133, A1170, A1198, A1200 | L/E/X | layouts/dynamicSidebarConfig.js:987 |
| `/company/:companyId` | CompanyEntryRedirect · routes/AppRoutes.jsx:793 | Co | — | -/-/- | layouts/dynamicSidebarConfig.js:987 |
| `/company/:companyId/*` | CompanyEntryRedirect · routes/AppRoutes.jsx:892 | Co | — | -/-/- | — |
| `/company/:companyId/accounting/sales-orders` | SalesOrders · routes/AppRoutes.jsx:825 | Co | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | — |
| `/company/:companyId/accounts/accounting-periods` | Navigate · routes/SharedAccountsRoutes.jsx:161 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/bank-accounts` | Navigate · routes/SharedAccountsRoutes.jsx:162 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/budget` | BudgetManagement · routes/SharedAccountsRoutes.jsx:1098 | Co+BUDGET_HEADERS | A0081, A0091, A0095 | L/E/- | — |
| `/company/:companyId/accounts/budget/budget-headers` | BudgetHeaders · routes/SharedAccountsRoutes.jsx:439 | Co+BUDGET_HEADERS | A0081–A0082, A0084–A0100, A0102–A0103, A0106–A0108, A0185–A0190 | L/E/X | metadata/resourceRegistry.js:926 |
| `/company/:companyId/accounts/budget/budget-headers/:id` | BudgetHeaderDetails · routes/SharedAccountsRoutes.jsx:447 | Co+BUDGET_HEADERS | A0081–A0082, A0084–A0090 | L/E/X | features/finance/pages/BudgetHeaders.jsx:243 |
| `/company/:companyId/accounts/budget/budget-lines` | BudgetLines · routes/SharedAccountsRoutes.jsx:455 | Co+BUDGET_LINES | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/BudgetLineDetails.jsx:198 |
| `/company/:companyId/accounts/budget/budget-lines/:id` | BudgetLineDetails · routes/SharedAccountsRoutes.jsx:463 | Co+BUDGET_LINES | A0089, A0091–A0100 | L/E/X | — |
| `/company/:companyId/accounts/chart-of-accounts` | Navigate · routes/SharedAccountsRoutes.jsx:157 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/customers` | Navigate · routes/SharedAccountsRoutes.jsx:158 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/dashboard` | AccountDashboard · routes/SharedAccountsRoutes.jsx:123 | Co | A0047, A1004 | L/E/X | layouts/OwnerTopHeader.jsx:90 |
| `/company/:companyId/accounts/fiscal-years` | Navigate · routes/SharedAccountsRoutes.jsx:160 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/goods-receipts` | GoodsReceipts · routes/SharedAccountsRoutes.jsx:813 | Co+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | — |
| `/company/:companyId/accounts/masters/account-categories` | AccountCategories · routes/SharedAccountsRoutes.jsx:261 | Co+ACCOUNT_CATEGORIES | A0005–A0006, A0008–A0011 | L/E/X | features/account/config/financeSidebarConfig.js:41 |
| `/company/:companyId/accounts/masters/account-categories/:id` | AccountCategoryDetails · routes/SharedAccountsRoutes.jsx:269 | Co+ACCOUNT_CATEGORIES | A0005–A0006, A0008–A0011 | L/E/X | features/finance/pages/AccountCategories.jsx:158 |
| `/company/:companyId/accounts/masters/account-groups` | AccountGroups · routes/SharedAccountsRoutes.jsx:277 | Co+ACCOUNT_GROUPS | A0005–A0006, A0008–A0013, A0015–A0018 | L/E/X | features/account/config/financeSidebarConfig.js:40 |
| `/company/:companyId/accounts/masters/account-groups/:id` | AccountGroupDetails · routes/SharedAccountsRoutes.jsx:285 | Co+ACCOUNT_GROUPS | A0005–A0006, A0008–A0013, A0015–A0018 | L/E/X | features/finance/pages/AccountGroups.jsx:207 |
| `/company/:companyId/accounts/masters/bank-accounts` | BankAccounts · routes/SharedAccountsRoutes.jsx:229 | Co+BANK_ACCOUNTS | A0050–A0051, A0053–A0063 | L/E/X | metadata/resourceRegistry.js:249 |
| `/company/:companyId/accounts/masters/bank-accounts/:id` | BankAccountDetails · routes/SharedAccountsRoutes.jsx:237 | Co+BANK_ACCOUNTS | A0050–A0051, A0054–A0063 | L/E/X | features/finance/pages/BankAccounts.jsx:395 |
| `/company/:companyId/accounts/masters/bank-accounts/:id/ledger` | BankLedger · routes/SharedAccountsRoutes.jsx:115 | Co+BANK_ACCOUNTS | A0050–A0051, A0054–A0063 | L/E/X | features/finance/pages/BankLedger.jsx:287 |
| `/company/:companyId/accounts/masters/chart-of-accounts` | ChartOfAccounts · routes/SharedAccountsRoutes.jsx:181 | Co+CHART_OF_ACCOUNTS | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/LedgerDetails.jsx:211 |
| `/company/:companyId/accounts/masters/chart-of-accounts/:id` | LedgerDetails · routes/SharedAccountsRoutes.jsx:189 | Co+CHART_OF_ACCOUNTS | A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/LedgerDetails.jsx:440 |
| `/company/:companyId/accounts/masters/customers` | CustomerManagement · routes/SharedAccountsRoutes.jsx:197 | Co+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | metadata/resourceRegistry.js:22 |
| `/company/:companyId/accounts/masters/customers/:id` | CustomerDetails · routes/SharedAccountsRoutes.jsx:205 | Co+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | features/account/pages/CustomerManagement.jsx:226 |
| `/company/:companyId/accounts/masters/expense-categories` | ExpenseCategoriesManagement · routes/SharedAccountsRoutes.jsx:245 | Co+EXPENSES | A0174–A0180 | L/E/X | features/account/config/financeSidebarConfig.js:44 |
| `/company/:companyId/accounts/masters/expense-categories/:id` | ExpenseCategoryDetails · routes/SharedAccountsRoutes.jsx:253 | Co+EXPENSES | A0174–A0180 | L/E/X | features/account/pages/ExpenseCategoriesManagement.jsx:185 |
| `/company/:companyId/accounts/masters/gst-slabs` | GstSlabs · routes/SharedAccountsRoutes.jsx:293 | Co+GST_SLABS | A0226–A0227, A0229–A0231 | L/E/X | features/finance/pages/GstSlabDetails.jsx:92 |
| `/company/:companyId/accounts/masters/gst-slabs/:id` | GstSlabDetails · routes/SharedAccountsRoutes.jsx:301 | Co+GST_SLABS | A0226–A0227, A0229–A0231 | L/-/X | features/finance/pages/GstSlabs.jsx:282 |
| `/company/:companyId/accounts/masters/hsn-sac` | HsnSac · routes/SharedAccountsRoutes.jsx:309 | Co+HSN_SAC | A0242–A0249 | L/E/X | features/finance/pages/HsnReport.jsx:60 |
| `/company/:companyId/accounts/masters/hsn-sac/:id` | HsnSacDetails · routes/SharedAccountsRoutes.jsx:317 | Co+HSN_SAC | A0242–A0249 | L/-/X | features/finance/pages/HsnSac.jsx:321 |
| `/company/:companyId/accounts/masters/ledgers` | ChartOfAccounts · routes/SharedAccountsRoutes.jsx:165 | Co+CHART_OF_ACCOUNTS | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108 | L/E/X | config/shortcutConfig.js:154 |
| `/company/:companyId/accounts/masters/ledgers/:id` | LedgerDetails · routes/SharedAccountsRoutes.jsx:173 | Co+CHART_OF_ACCOUNTS | A0102–A0103, A0106–A0108 | L/E/X | features/finance/pages/ChartOfAccounts.jsx:231 |
| `/company/:companyId/accounts/masters/vendors` | VendorManagement · routes/SharedAccountsRoutes.jsx:213 | Co+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | metadata/resourceRegistry.js:146 |
| `/company/:companyId/accounts/masters/vendors/:id` | VendorDetails · routes/SharedAccountsRoutes.jsx:221 | Co+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/account/pages/VendorManagement.jsx:173 |
| `/company/:companyId/accounts/organization/accounting-periods` | AccountingPeriods · routes/SharedAccountsRoutes.jsx:140 | Co+ACCOUNTING_PERIODS | A0019, A0021, A0023–A0027, A0185–A0190 | L/E/X | features/account/config/financeSidebarConfig.js:42 |
| `/company/:companyId/accounts/organization/accounting-periods/:id` | AccountingPeriodDetails · routes/SharedAccountsRoutes.jsx:148 | Co+ACCOUNTING_PERIODS | A0019, A0021, A0023–A0027, A0185–A0190 | L/E/X | — |
| `/company/:companyId/accounts/organization/financial-years` | FiscalYears · routes/SharedAccountsRoutes.jsx:124 | Co+FISCAL_YEARS | A0185–A0190 | L/E/X | features/finance/pages/FiscalYearDetails.jsx:283 |
| `/company/:companyId/accounts/organization/financial-years/:id` | FiscalYearDetails · routes/SharedAccountsRoutes.jsx:132 | Co+FISCAL_YEARS | A0185–A0190 | L/E/X | features/finance/pages/FiscalYears.jsx:292 |
| `/company/:companyId/accounts/payments` | APPayments · routes/SharedAccountsRoutes.jsx:837 | Co+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/purchase-invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:821 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/company/:companyId/accounts/purchase-invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:829 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/company/:companyId/accounts/purchase-orders` | PurchaseOrders · routes/SharedAccountsRoutes.jsx:789 | Co+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/accounts/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedAccountsRoutes.jsx:805 | Co+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/company/:companyId/accounts/purchase-orders/new` | PurchaseOrderCreate · routes/SharedAccountsRoutes.jsx:797 | Co+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/company/:companyId/accounts/purchase-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:741 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/purchase-requisitions` | PurchaseRequests · routes/SharedAccountsRoutes.jsx:669 | Co+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedAccountsRoutes.jsx:685 | Co+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/company/:companyId/accounts/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:693 | Co+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/accounts/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:528 | Co | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | — |
| `/company/:companyId/accounts/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:677 | Co+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/accounts/purchases/invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:887 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | features/purchase/pages/APInvoiceDetails.jsx:227 |
| `/company/:companyId/accounts/purchases/invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:895 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | features/purchase/pages/APInvoices.jsx:367 |
| `/company/:companyId/accounts/reports/balance-sheet` | BalanceSheet · routes/SharedAccountsRoutes.jsx:1079 | Co+REPORTS | A0185–A0190, A0204, A0342, A0344, A0514 | L/E/X | components/module-tabs/tabConfig.js:255 |
| `/company/:companyId/accounts/reports/bank-ledger` | BankLedger · routes/SharedAccountsRoutes.jsx:1076 | Co+REPORTS | A0050–A0051, A0054–A0063 | L/E/X | — |
| `/company/:companyId/accounts/reports/budget-variance` | BudgetVarianceReport · routes/SharedAccountsRoutes.jsx:1073 | Co+BUDGET_HEADERS | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/- | — |
| `/company/:companyId/accounts/reports/cash-flow` | CashFlow · routes/SharedAccountsRoutes.jsx:1080 | Co+REPORTS | A0185–A0190, A0346–A0347, A0349 | L/E/X | components/module-tabs/tabConfig.js:266 |
| `/company/:companyId/accounts/reports/gst` | Navigate · routes/SharedAccountsRoutes.jsx:1081 | Co+GST_REPORTS | — | -/-/- | features/account/config/financeSidebarConfig.js:75 |
| `/company/:companyId/accounts/reports/gst/export` | ExportReportsPage · routes/SharedAccountsRoutes.jsx:1086 | Co+GST_REPORTS | A0353 | -/E/X | components/module-tabs/tabConfig.js:466 |
| `/company/:companyId/accounts/reports/gst/gstr1` | GstReportPage · routes/SharedAccountsRoutes.jsx:1082 | Co+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:431 |
| `/company/:companyId/accounts/reports/gst/gstr2b` | Gstr2bHistoryPage · routes/SharedAccountsRoutes.jsx:1087 | Co+GST_REPORTS | A0353 | L/E/X | components/module-tabs/tabConfig.js:459 |
| `/company/:companyId/accounts/reports/gst/gstr3b` | GstReportPage · routes/SharedAccountsRoutes.jsx:1083 | Co+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:438 |
| `/company/:companyId/accounts/reports/gst/hsn-summary` | GstReportPage · routes/SharedAccountsRoutes.jsx:1084 | Co+GST_REPORTS | A0353 | -/-/- | features/finance/pages/HsnSac.jsx:358 |
| `/company/:companyId/accounts/reports/gst/itc` | GstReportPage · routes/SharedAccountsRoutes.jsx:1085 | Co+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:452 |
| `/company/:companyId/accounts/reports/hsn-report` | HsnReport · routes/SharedAccountsRoutes.jsx:1071 | Co+REPORTS | A0242–A0249 | L/E/- | — |
| `/company/:companyId/accounts/reports/ledger` | GeneralLedger · routes/SharedAccountsRoutes.jsx:1075 | Co+REPORTS | A0102–A0103, A0106–A0108, A0206, A0515 | L/E/X | components/common/SearchAccount.jsx:263 |
| `/company/:companyId/accounts/reports/ledger/:accountId` | LedgerView · routes/SharedAccountsRoutes.jsx:1077 | Co+REPORTS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/company/:companyId/accounts/reports/profit-loss` | ProfitLoss · routes/SharedAccountsRoutes.jsx:1078 | Co+REPORTS | A0185–A0190, A0208, A0356, A0358, A0516 | L/E/X | components/module-tabs/tabConfig.js:244 |
| `/company/:companyId/accounts/reports/sac-report` | SacReport · routes/SharedAccountsRoutes.jsx:1074 | Co+REPORTS | A0242–A0249 | L/E/- | — |
| `/company/:companyId/accounts/reports/tax-reports` | GstReports · routes/SharedAccountsRoutes.jsx:1072 | Co+TAX_REPORTS | — | -/-/- | — |
| `/company/:companyId/accounts/reports/trial-balance` | TrialBalance · routes/SharedAccountsRoutes.jsx:1070 | Co+REPORTS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0185–A0190, A0206, A0210, A0360, A0362, A0515, A0517 | L/E/X | config/shortcutConfig.js:168 |
| `/company/:companyId/accounts/rfqs` | RFQs · routes/SharedAccountsRoutes.jsx:701 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/company/:companyId/accounts/rfqs/:id` | RFQDetail · routes/SharedAccountsRoutes.jsx:717 | Co+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/rfqs/:id/edit` | RFQForm · routes/SharedAccountsRoutes.jsx:725 | Co+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/rfqs/new` | RFQForm · routes/SharedAccountsRoutes.jsx:709 | Co+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/sales/invoices` | SalesInvoices · routes/SharedAccountsRoutes.jsx:407 | Co+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | layouts/SidebarNavUtils.js:20 |
| `/company/:companyId/accounts/sales/invoices/:id` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:423 | Co+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrdersPage.jsx:69 |
| `/company/:companyId/accounts/sales/invoices/:invoiceId` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:431 | Co+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrdersPage.jsx:69 |
| `/company/:companyId/accounts/sales/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedAccountsRoutes.jsx:415 | Co+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | features/sales/pages/SalesOrdersPage.jsx:125 |
| `/company/:companyId/accounts/settings/audit-logs` | AuditLogsPage · routes/SharedAccountsRoutes.jsx:1104 | Co+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | features/account/config/financeSidebarConfig.js:124 |
| `/company/:companyId/accounts/settings/sales` | SalesSettings · routes/SharedAccountsRoutes.jsx:1101 | Co+FINANCE | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/company/:companyId/accounts/settings/tax-compliance` | TaxComplianceSettings · routes/SharedAccountsRoutes.jsx:1102 | Co+SETTINGS | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/company/:companyId/accounts/settings/workflow` | ApprovalWorkflow · routes/SharedAccountsRoutes.jsx:1103 | Co+APPROVALS | A0262 | L/E/- | — |
| `/company/:companyId/accounts/supplier-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:749 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedAccountsRoutes.jsx:765 | Co+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:773 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/company/:companyId/accounts/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedAccountsRoutes.jsx:781 | Co+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:594 | Co | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | — |
| `/company/:companyId/accounts/supplier-quotations/new` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:757 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/company/:companyId/accounts/supplier-quotes` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:733 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/tax/gst-master` | GstMaster · routes/SharedAccountsRoutes.jsx:1091 | Co+GST_MASTER | A0232–A0234, A0236–A0239, A0241 | -/-/- | features/account/config/financeSidebarConfig.js:113 |
| `/company/:companyId/accounts/tax/gst-registrations` | GstRegistrations · routes/SharedAccountsRoutes.jsx:1094 | Co+GST_MASTER | A0232–A0234, A0236–A0237 | L/E/X | — |
| `/company/:companyId/accounts/tax/gst-registrations/:id` | GstRegistrationsDetails · routes/SharedAccountsRoutes.jsx:1095 | Co+GST_MASTER | A0235 | L/E/X | features/finance/pages/GstRegistrations.jsx:236 |
| `/company/:companyId/accounts/tax/gst-state-master` | GstStateMaster · routes/SharedAccountsRoutes.jsx:1092 | Co+GST_MASTER | A0237–A0239, A0241 | L/E/X | features/finance/pages/GstStateMasterDetails.jsx:104 |
| `/company/:companyId/accounts/tax/gst-state-master/:id` | GstStateMasterDetails · routes/SharedAccountsRoutes.jsx:1093 | Co+GST_MASTER | A0240 | L/E/X | — |
| `/company/:companyId/accounts/transactions/ap-payments` | ApPayments · routes/SharedAccountsRoutes.jsx:1042 | Co+AP_PAYMENTS | A0028–A0029, A0031–A0034, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288, A0295, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/finance/pages/ApPaymentDetails.jsx:70 |
| `/company/:companyId/accounts/transactions/ap-payments/:id` | ApPaymentDetails · routes/SharedAccountsRoutes.jsx:1050 | Co+AP_PAYMENTS | A0028–A0029, A0031–A0034, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288, A0295, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/finance/pages/ApPayments.jsx:331 |
| `/company/:companyId/accounts/transactions/bank-reconciliation` | BankReconciliation · routes/SharedAccountsRoutes.jsx:1059 | Co+BANK_TRANSACTIONS | A0050, A0064–A0066, A0068–A0069, A0071–A0079 | L/E/X | features/finance/pages/BankTransactions.jsx:414 |
| `/company/:companyId/accounts/transactions/banking` | BankTransactions · routes/SharedAccountsRoutes.jsx:1025 | Co+BANK_TRANSACTIONS | A0050–A0051, A0054–A0069, A0071–A0079 | L/E/X | config/shortcutConfig.js:73 |
| `/company/:companyId/accounts/transactions/banking/:id` | BankTransactionDetails · routes/SharedAccountsRoutes.jsx:1033 | Co+BANK_TRANSACTIONS | A0050, A0064–A0066, A0068–A0069, A0071–A0079 | L/-/X | — |
| `/company/:companyId/accounts/transactions/credit-notes` | CreditNotes · routes/SharedAccountsRoutes.jsx:993 | Co+CREDIT_NOTES | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0118–A0119, A0121–A0129, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0527, A0531, A0535, A0755, A0821–A0822, A0824–A0826, A1021, A1317–A1318 | L/E/X | metadata/resourceRegistry.js:724 |
| `/company/:companyId/accounts/transactions/credit-notes/:id` | CreditNoteDetails · routes/SharedAccountsRoutes.jsx:1001 | Co+CREDIT_NOTES | A0118–A0119, A0121–A0129 | L/E/X | — |
| `/company/:companyId/accounts/transactions/debit-notes` | DebitNotes · routes/SharedAccountsRoutes.jsx:1009 | Co+DEBIT_NOTES | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0160–A0161, A0164–A0172, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | metadata/resourceRegistry.js:786 |
| `/company/:companyId/accounts/transactions/debit-notes/:id` | DebitNoteDetails · routes/SharedAccountsRoutes.jsx:1017 | Co+DEBIT_NOTES | A0160–A0161, A0164–A0172 | L/E/X | — |
| `/company/:companyId/accounts/transactions/delivery-challans` | DeliveryChallansPage · routes/SharedAccountsRoutes.jsx:383 | Co+QUOTATIONS | A0131, A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428–A0429, A0431–A0437, A0477, A0485, A0518–A0519, A0526, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | layouts/SidebarNavUtils.js:16 |
| `/company/:companyId/accounts/transactions/expense-reports` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:878 | Co+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:155 |
| `/company/:companyId/accounts/transactions/expense-requests` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:862 | Co+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:115 |
| `/company/:companyId/accounts/transactions/expenses` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:846 | Co+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | features/finance/pages/ExpenseTracking.jsx:60 |
| `/company/:companyId/accounts/transactions/expenses/:tab` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:854 | Co+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/company/:companyId/accounts/transactions/goods-receipts` | GoodsReceipts · routes/SharedAccountsRoutes.jsx:617 | Co+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | layouts/SidebarNavUtils.js:64 |
| `/company/:companyId/accounts/transactions/journal` | JournalEntries · routes/SharedAccountsRoutes.jsx:908 | Co+GL_JOURNALS | A0019, A0021, A0023–A0027, A0102–A0103, A0106–A0108, A0185–A0190, A0202–A0218 | L/E/X | config/shortcutConfig.js:112 |
| `/company/:companyId/accounts/transactions/journal-entries` | Navigate · routes/SharedAccountsRoutes.jsx:905 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/transactions/journal-lines` | JournalLines · routes/SharedAccountsRoutes.jsx:924 | Co+GL_JOURNALS | A0102–A0103, A0106–A0108, A0193–A0201, A0203, A0212, A0214 | L/E/X | components/module-tabs/tabConfig.js:182 |
| `/company/:companyId/accounts/transactions/journal-lines/:id` | JournalLineDetails · routes/SharedAccountsRoutes.jsx:932 | Co+GL_JOURNALS | A0101, A0193–A0201, A0203, A0212, A0214 | L/E/X | features/finance/pages/JournalLines.jsx:553 |
| `/company/:companyId/accounts/transactions/journal-lines/account/:accountId` | JournalLinesByAccount · routes/SharedAccountsRoutes.jsx:948 | Co+GL_JOURNALS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/company/:companyId/accounts/transactions/journal-lines/journal/:journalId` | JournalLinesByJournal · routes/SharedAccountsRoutes.jsx:940 | Co+GL_JOURNALS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/company/:companyId/accounts/transactions/journal/:id` | JournalEntryDetails · routes/SharedAccountsRoutes.jsx:916 | Co+GL_JOURNALS | A0020, A0102–A0103, A0106–A0108, A0185, A0202–A0218 | L/E/X | features/finance/pages/JournalEntries.jsx:608 |
| `/company/:companyId/accounts/transactions/journals` | Navigate · routes/SharedAccountsRoutes.jsx:906 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/transactions/payment-vouchers` | Navigate · routes/SharedAccountsRoutes.jsx:973 | Co | — | -/-/- | — |
| `/company/:companyId/accounts/transactions/payments` | APPayments · routes/SharedAccountsRoutes.jsx:625 | Co+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | config/shortcutConfig.js:86 |
| `/company/:companyId/accounts/transactions/payments` | PaymentVouchers · routes/SharedAccountsRoutes.jsx:957 | Co+PAYMENT_VOUCHERS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | config/shortcutConfig.js:86 |
| `/company/:companyId/accounts/transactions/payments/:id` | PaymentVoucherDetails · routes/SharedAccountsRoutes.jsx:965 | Co+PAYMENT_VOUCHERS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | features/purchase/pages/PaymentVouchers.jsx:645 |
| `/company/:companyId/accounts/transactions/proforma-invoices` | ProformaInvoicesPage · routes/SharedAccountsRoutes.jsx:351 | Co+QUOTATIONS | A0050–A0051, A0054–A0063, A0102, A0131, A0142, A0226, A0233, A0237, A0242, A0326, A0416, A0475–A0477, A0479–A0484, A0487, A0493–A0494, A0496, A0500, A0520, A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942 | L/E/X | layouts/SidebarNavUtils.js:12 |
| `/company/:companyId/accounts/transactions/proforma-invoices/:id` | ProformaInvoiceDetails · routes/SharedAccountsRoutes.jsx:359 | Co+QUOTATIONS | A0050, A0102, A0131, A0142, A0173, A0221, A0226, A0233, A0237, A0242, A0324, A0409–A0411, A0414–A0417, A0428, A0431, A0437, A0476–A0477, A0480–A0485, A0487, A0493–A0494, A0496, A0500, A0518, A0520, A0526–A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942, A1298, A1300–A1301, A1305, A1308 | L/-/X | features/sales/pages/QuotationDetails.jsx:845 |
| `/company/:companyId/accounts/transactions/purchase` | APInvoices · routes/SharedAccountsRoutes.jsx:633 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:70 |
| `/company/:companyId/accounts/transactions/purchase-invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:641 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:72 |
| `/company/:companyId/accounts/transactions/purchase-invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:657 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/company/:companyId/accounts/transactions/purchase-orders` | PurchaseOrders · routes/SharedAccountsRoutes.jsx:593 | Co+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/SidebarNavUtils.js:56 |
| `/company/:companyId/accounts/transactions/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedAccountsRoutes.jsx:609 | Co+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | features/purchase/pages/PurchaseOrderDetails.jsx:109 |
| `/company/:companyId/accounts/transactions/purchase-orders/new` | PurchaseOrderCreate · routes/SharedAccountsRoutes.jsx:601 | Co+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | features/purchase/pages/PurchaseOrders.jsx:503 |
| `/company/:companyId/accounts/transactions/purchase-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:537 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:44 |
| `/company/:companyId/accounts/transactions/purchase-requisitions` | PurchaseRequests · routes/SharedAccountsRoutes.jsx:473 | Co+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:32 |
| `/company/:companyId/accounts/transactions/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedAccountsRoutes.jsx:489 | Co+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | features/purchase/pages/RFQDetail.jsx:204 |
| `/company/:companyId/accounts/transactions/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:497 | Co+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/purchase/pages/PurchaseRequests.jsx:486 |
| `/company/:companyId/accounts/transactions/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:520 | Co | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | features/purchase/pages/PurchaseRequests.jsx:781 |
| `/company/:companyId/accounts/transactions/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:481 | Co+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/purchase/pages/PurchaseRequests.jsx:781 |
| `/company/:companyId/accounts/transactions/purchase/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:649 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/company/:companyId/accounts/transactions/quotations` | QuotationsPage · routes/SharedAccountsRoutes.jsx:343 | Co+QUOTATIONS | A0050, A0102, A0131, A0142, A0226, A0233, A0237, A0242, A0374, A0385, A0416, A0475, A0477, A0486–A0487, A0492–A0497, A0499–A0501, A0519, A0521, A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942 | L/E/X | layouts/SidebarNavUtils.js:10 |
| `/company/:companyId/accounts/transactions/quotations/:id` | QuotationDetails · routes/SharedAccountsRoutes.jsx:391 | Co+QUOTATIONS | A0050, A0102, A0173, A0221, A0324, A0409–A0411, A0414–A0417, A0428, A0431, A0437, A0477, A0485, A0493, A0495–A0497, A0499–A0500, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrderDetails.jsx:251 |
| `/company/:companyId/accounts/transactions/receipt-vouchers` | Navigate · routes/SharedAccountsRoutes.jsx:976 | Co | — | -/-/- | components/module-tabs/tabConfig.js:51 |
| `/company/:companyId/accounts/transactions/receipts` | ReceiptVouchers · routes/SharedAccountsRoutes.jsx:977 | Co+RECEIPTS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0243, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | layouts/SidebarNavUtils.js:22 |
| `/company/:companyId/accounts/transactions/receipts/:id` | ReceiptVoucherDetails · routes/SharedAccountsRoutes.jsx:985 | Co+RECEIPTS | A0218, A0325–A0335, A0430 | L/E/X | features/finance/pages/ReceiptVouchers.jsx:470 |
| `/company/:companyId/accounts/transactions/reimbursements` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:870 | Co+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:142 |
| `/company/:companyId/accounts/transactions/rfqs` | RFQs · routes/SharedAccountsRoutes.jsx:505 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | layouts/SidebarNavUtils.js:38 |
| `/company/:companyId/accounts/transactions/rfqs/:id` | RFQDetail · routes/SharedAccountsRoutes.jsx:521 | Co+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/transactions/rfqs/:id/edit` | RFQForm · routes/SharedAccountsRoutes.jsx:529 | Co+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/transactions/rfqs/new` | RFQForm · routes/SharedAccountsRoutes.jsx:513 | Co+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/accounts/transactions/sales` | SalesInvoices · routes/SharedAccountsRoutes.jsx:327 | Co+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | layouts/SidebarNavUtils.js:18 |
| `/company/:companyId/accounts/transactions/sales-invoices` | Navigate · routes/SharedAccountsRoutes.jsx:975 | Co | — | -/-/- | components/module-tabs/tabConfig.js:44 |
| `/company/:companyId/accounts/transactions/sales-orders` | SalesOrdersPage · routes/SharedAccountsRoutes.jsx:367 | Co+QUOTATIONS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | layouts/SidebarNavUtils.js:14 |
| `/company/:companyId/accounts/transactions/sales-orders/:id` | SalesOrderDetails · routes/SharedAccountsRoutes.jsx:375 | Co+QUOTATIONS | A0173, A0221, A0324–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0430–A0432, A0435–A0437, A0477, A0485, A0496, A0518, A0526, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/-/X | features/sales/pages/QuotationsPage.jsx:459 |
| `/company/:companyId/accounts/transactions/sales/:id` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:399 | Co+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/DeliveryChallansPage.jsx:253 |
| `/company/:companyId/accounts/transactions/sales/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedAccountsRoutes.jsx:335 | Co+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/company/:companyId/accounts/transactions/supplier-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:553 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:48 |
| `/company/:companyId/accounts/transactions/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedAccountsRoutes.jsx:569 | Co+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:454 |
| `/company/:companyId/accounts/transactions/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:577 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:464 |
| `/company/:companyId/accounts/transactions/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedAccountsRoutes.jsx:585 | Co+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:475 |
| `/company/:companyId/accounts/transactions/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:586 | Co | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | features/purchase/pages/SupplierQuotations.jsx:515 |
| `/company/:companyId/accounts/transactions/supplier-quotations/new` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:561 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | features/purchase/pages/SupplierQuotations.jsx:515 |
| `/company/:companyId/accounts/transactions/supplier-quotes` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:545 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:46 |
| `/company/:companyId/accounts/vendors` | Navigate · routes/SharedAccountsRoutes.jsx:159 | Co | — | -/-/- | — |
| `/company/:companyId/admin` | AdminDashboard · routes/AppRoutes.jsx:844 | Co+SSO | A0002, A0045, A1044 | L/-/X | layouts/ownerSidebarConfig.js:69 |
| `/company/:companyId/admin/system-logs` | SystemLogsPage · routes/AppRoutes.jsx:845 | Co+SSO | — | -/E/X | — |
| `/company/:companyId/automation` | AutomationListPage · routes/AppRoutes.jsx:832 | Co+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/sales-crm/pages/IntegrationsPage.jsx:667 |
| `/company/:companyId/automation/:id` | AutomationEditorPage · routes/AppRoutes.jsx:837 | Co+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | — |
| `/company/:companyId/automation/executions` | AutomationExecutionsPage · routes/AppRoutes.jsx:835 | Co+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/automation-builder/pages/AutomationExecutionDetailPage.jsx:127 |
| `/company/:companyId/automation/executions/:executionId` | AutomationExecutionDetailPage · routes/AppRoutes.jsx:836 | Co+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/automation-builder/pages/AutomationExecutionsPage.jsx:250 |
| `/company/:companyId/automation/workflows` | AutomationListPage · routes/AppRoutes.jsx:833 | Co+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/workflows/pages/WorkflowManagementPage.jsx:754 |
| `/company/:companyId/automation/workflows/:workflowId` | AutomationEditorPage · routes/AppRoutes.jsx:834 | Co+WORKFLOW | A1231–A1241, A1245–A1263 | L/E/X | features/automation-builder/pages/AutomationExecutionsPage.jsx:226 |
| `/company/:companyId/chat` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:202 | Co | — | -/-/- | layouts/OwnerLayout.jsx:126 |
| `/company/:companyId/chat/:channelId` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:203 | Co | — | -/-/- | — |
| `/company/:companyId/company-dashboard` | CompanyDashboard · routes/AppRoutes.jsx:798 | Co | A1044 | L/-/X | layouts/OwnerSidebar.jsx:86 |
| `/company/:companyId/crm` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:191 | Co | — | -/-/- | features/sales-crm/pages/ActivitiesPage.jsx:26 |
| `/company/:companyId/crm/accounts` | AccountsPage · routes/SharedCrmRoutes.jsx:73 | Co+CRM | A0594–A0596, A0598 | L/E/X | components/module-tabs/tabConfig.js:288 |
| `/company/:companyId/crm/accounts/:id` | AccountDetailsPage · routes/SharedCrmRoutes.jsx:81 | Co+CRM | A0594–A0595, A0597, A0621–A0622, A0624, A0641, A0647, A0652–A0653, A0658, A0662–A0663 | L/E/- | — |
| `/company/:companyId/crm/activities` | ActivitiesPage · routes/SharedCrmRoutes.jsx:149 | Co+CRM | A0599–A0600, A0621, A0641, A0652 | L/E/- | layouts/SidebarNavUtils.js:114 |
| `/company/:companyId/crm/analytics` | SalesAnalytics · routes/SharedCrmRoutes.jsx:327 | Co+ANALYTICS | A0374, A0384 | L/-/- | — |
| `/company/:companyId/crm/attribution` | AttributionPage · routes/SharedCrmRoutes.jsx:169 | Co+CRM | A0614 | L/-/- | layouts/SidebarNavUtils.js:98 |
| `/company/:companyId/crm/audit` | AuditLogsPage · routes/SharedCrmRoutes.jsx:301 | Co+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/company/:companyId/crm/automation` | AutomationPage · routes/SharedCrmRoutes.jsx:223 | Co+CRM | A0604–A0611 | L/E/X | — |
| `/company/:companyId/crm/campaigns` | CampaignsPage · routes/SharedCrmRoutes.jsx:159 | Co+CRM | A0612–A0613 | L/E/- | layouts/SidebarNavUtils.js:94 |
| `/company/:companyId/crm/chat` | ChatPage · routes/SharedCrmRoutes.jsx:205 | Co+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | — |
| `/company/:companyId/crm/chat/:channelId` | ChatPage · routes/SharedCrmRoutes.jsx:213 | Co+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | — |
| `/company/:companyId/crm/communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:187 | Co+CRM | A0617, A0619 | L/E/X | components/settings/settingsNavigation.js:215 |
| `/company/:companyId/crm/communications` | CommunicationsPage · routes/SharedCrmRoutes.jsx:179 | Co+CRM | A0617, A0619 | L/E/X | — |
| `/company/:companyId/crm/contacts` | ContactsPage · routes/SharedCrmRoutes.jsx:91 | Co+CRM | A0594–A0595, A0621–A0624 | L/E/X | components/module-tabs/tabConfig.js:295 |
| `/company/:companyId/crm/customer-communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:195 | Co+CRM | A0617, A0619 | L/E/X | — |
| `/company/:companyId/crm/customers` | CustomerManagement · routes/SharedCrmRoutes.jsx:311 | Co+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/company/:companyId/crm/customers/:id` | CustomerDetails · routes/SharedCrmRoutes.jsx:319 | Co+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/company/:companyId/crm/dashboard` | CrmDashboardPage · routes/SharedCrmRoutes.jsx:45 | Co+CRM | A0594, A0625, A0641–A0642, A0647–A0648, A0652–A0653, A0658, A0663, A0671, A0675, A0683 | L/E/- | layouts/OwnerTopHeader.jsx:92 |
| `/company/:companyId/crm/integrations` | IntegrationsPage · routes/SharedCrmRoutes.jsx:233 | Co+CRM | A0606, A0608, A0626, A0628–A0629, A0631–A0633, A0635, A0637–A0640, A0671, A1231–A1241, A1245–A1263 | L/E/X | layouts/SidebarNavUtils.js:90 |
| `/company/:companyId/crm/integrations-campaigns` | Navigate · routes/SharedCrmRoutes.jsx:241 | Co | — | -/-/- | — |
| `/company/:companyId/crm/invoices` | SalesInvoices · routes/SharedCrmRoutes.jsx:275 | Co+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | — |
| `/company/:companyId/crm/invoices/:id` | SalesInvoiceDetails · routes/SharedCrmRoutes.jsx:291 | Co+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/company/:companyId/crm/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedCrmRoutes.jsx:283 | Co+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/company/:companyId/crm/leads` | LeadsPage · routes/SharedCrmRoutes.jsx:55 | Co+CRM | A0600, A0606, A0621, A0641–A0643, A0646, A0648–A0650, A0652, A0671, A0675, A1204, A1207–A1210, A1212–A1226 | L/E/X | components/module-tabs/tabConfig.js:281 |
| `/company/:companyId/crm/leads/:id` | LeadDetailsPage · routes/SharedCrmRoutes.jsx:63 | Co+CRM | A0599–A0600, A0606, A0618, A0621, A0641–A0642, A0646–A0652, A0671, A0675, A0683–A0685, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/company/:companyId/crm/opportunities` | OpportunitiesPage · routes/SharedCrmRoutes.jsx:101 | Co+CRM | A0594, A0599, A0641, A0647, A0652–A0658, A0663, A0684–A0685 | L/E/X | components/module-tabs/tabConfig.js:302 |
| `/company/:companyId/crm/orders` | SalesOrders · routes/SharedCrmRoutes.jsx:265 | Co+SALES_ORDERS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | — |
| `/company/:companyId/crm/pipelines` | PipelinesPage · routes/SharedCrmRoutes.jsx:111 | Co+CRM | A0658–A0659, A0661 | L/E/- | — |
| `/company/:companyId/crm/quotations` | QuotationsPage · routes/SharedCrmRoutes.jsx:121 | Co+CRM | A0594, A0641, A0647, A0652, A0662–A0663, A0665–A0668 | L/E/X | — |
| `/company/:companyId/crm/quotations/:id` | QuotationDetailsPage · routes/SharedCrmRoutes.jsx:129 | Co+CRM | A0664–A0668 | L/-/X | — |
| `/company/:companyId/crm/settings` | CrmSettingsPage · routes/SharedCrmRoutes.jsx:247 | Co+CRM | A0601–A0603, A0606, A0635–A0637, A0649, A0669–A0678, A0680–A0682 | L/-/X | components/settings/settingsNavigation.js:215 |
| `/company/:companyId/crm/settings/providers` | GlobalIntegrationProvidersPage · routes/SharedCrmRoutes.jsx:255 | Co+CRM | A0635–A0637 | L/E/X | — |
| `/company/:companyId/crm/tasks` | TasksPage · routes/SharedCrmRoutes.jsx:139 | Co+CRM | A0683–A0685 | L/E/X | layouts/SidebarNavUtils.js:110 |
| `/company/:companyId/dashboard` | Dashboard · routes/AppRoutes.jsx:796 | Co | A0148–A0156, A0158, A0262, A0303, A0316–A0323, A0544, A0641–A0642, A0648, A0651, A0703, A0732, A0754, A0774, A0893, A1044 | L/E/X | layouts/OwnerTopHeader.jsx:120 |
| `/company/:companyId/features` | FeatureList · routes/AppRoutes.jsx:856 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | layouts/OwnerSidebar.jsx:152 |
| `/company/:companyId/finance/budget-lines` | BudgetLines · routes/AppRoutes.jsx:817 | Co+BUDGET_HEADERS | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/X | — |
| `/company/:companyId/finance/expenses` | ExpenseTracking · routes/AppRoutes.jsx:808 | Co | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:121 |
| `/company/:companyId/finance/journal-lines` | JournalLines · routes/AppRoutes.jsx:809 | Co+GL_JOURNALS | A0102–A0103, A0106–A0108, A0193–A0201, A0203, A0212, A0214 | L/E/X | components/module-tabs/tabConfig.js:187 |
| `/company/:companyId/gst-reports/*` | CompanyGstRedirect · routes/AppRoutes.jsx:800 | Co | — | -/-/- | — |
| `/company/:companyId/hr` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:108 | Co | — | -/-/- | layouts/ownerSidebarConfig.js:77 |
| `/company/:companyId/hr/attendance` | AttendancePage · routes/SharedCompanyRoutes.jsx:115 | Co+HR | A0701–A0706, A0709–A0711, A0721–A0723, A0736, A0747, A1231–A1241, A1245–A1263 | L/-/X | components/module-tabs/tabConfig.js:622 |
| `/company/:companyId/hr/audit` | HrAuditLogsPage · routes/SharedCompanyRoutes.jsx:126 | Co+HR | A0707–A0708 | L/E/- | components/module-tabs/tabConfig.js:628 |
| `/company/:companyId/hr/audit-logs` | HrAuditLogsPage · routes/SharedCompanyRoutes.jsx:122 | Co+HR | A0707–A0708 | L/E/- | components/module-tabs/tabConfig.js:628 |
| `/company/:companyId/hr/biometrics` | AttendancePage · routes/SharedCompanyRoutes.jsx:116 | Co+HR | A0701–A0706, A0709–A0711, A0721–A0723, A0736, A0747, A1231–A1241, A1245–A1263 | L/-/X | components/module-tabs/tabConfig.js:622 |
| `/company/:companyId/hr/dashboard` | HRDashboard · routes/SharedCompanyRoutes.jsx:109 | Co+HR | A0703, A0732 | -/E/- | components/module-tabs/tabConfig.js:618 |
| `/company/:companyId/hr/employees` | EmployeeList · routes/SharedCompanyRoutes.jsx:112 | Co+HR | A0705–A0706, A0711, A0721, A0736, A1204, A1207–A1210, A1212–A1226 | -/-/- | components/module-tabs/tabConfig.js:620 |
| `/company/:companyId/hr/employees/:id` | EmployeeProfile · routes/SharedCompanyRoutes.jsx:113 | Co+HR | A0705–A0706, A0710–A0711, A0717–A0718, A0721, A0736 | -/-/- | — |
| `/company/:companyId/hr/ess` | HrEssPage · routes/SharedCompanyRoutes.jsx:114 | Co+HR | A0705–A0706, A0710–A0711, A0717, A0721, A0736, A0742 | -/-/X | components/module-tabs/tabConfig.js:621 |
| `/company/:companyId/hr/leave` | LeaveManagement · routes/SharedCompanyRoutes.jsx:117 | Co+HR | A0705–A0706, A0710–A0711, A0721, A0724, A0726–A0729, A0736, A1231–A1241, A1245–A1263 | -/-/X | components/module-tabs/tabConfig.js:623 |
| `/company/:companyId/hr/loans-fnf` | HrLoansFnfPage · routes/SharedCompanyRoutes.jsx:119 | Co+HR | A0705–A0706, A0711, A0719–A0721, A0730–A0732, A0736, A0743 | -/-/X | components/module-tabs/tabConfig.js:625 |
| `/company/:companyId/hr/organization` | HrOrganizationPage · routes/SharedCompanyRoutes.jsx:110 | Co+HR | A0705–A0706, A0710–A0711, A0713–A0717, A0721, A0736, A0747, A0872 | L/E/X | components/module-tabs/tabConfig.js:619 |
| `/company/:companyId/hr/payroll` | PayrollPage · routes/SharedCompanyRoutes.jsx:118 | Co+HR | A0101, A0698–A0700, A0705–A0706, A0711, A0721, A0730–A0737, A0744–A0745, A1231–A1241, A1245–A1263 | -/E/X | components/module-tabs/tabConfig.js:624 |
| `/company/:companyId/hr/performance` | PerformanceReview · routes/SharedCompanyRoutes.jsx:124 | Co+HR | — | -/-/- | — |
| `/company/:companyId/hr/profile` | EmployeeProfile · routes/SharedCompanyRoutes.jsx:111 | Co+HR | A0705–A0706, A0710–A0711, A0717–A0718, A0721, A0736 | -/-/- | components/module-tabs/tabConfig.js:620 |
| `/company/:companyId/hr/recruitment` | RecruitmentPage · routes/SharedCompanyRoutes.jsx:123 | Co+HR | — | -/-/- | — |
| `/company/:companyId/hr/reports` | HrReportsPage · routes/SharedCompanyRoutes.jsx:121 | Co+HR | A0717, A0721, A0731, A0738–A0741 | L/-/- | components/module-tabs/tabConfig.js:627 |
| `/company/:companyId/hr/shifts` | ShiftScheduling · routes/SharedCompanyRoutes.jsx:125 | Co+HR | A0705–A0706, A0710–A0711, A0713–A0717, A0721, A0736, A0747, A0872 | -/-/- | components/module-tabs/tabConfig.js:619 |
| `/company/:companyId/hr/workforce` | WorkforceAllocationPage · routes/SharedCompanyRoutes.jsx:120 | Co+HR | A0705–A0706, A0710–A0711, A0721, A0736, A0747, A0891 | -/-/- | components/module-tabs/tabConfig.js:626 |
| `/company/:companyId/inventory` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:133 | Co | — | -/-/- | layouts/OwnerSidebar.jsx:108 |
| `/company/:companyId/inventory/adjustments` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:181 | Co | — | -/-/- | — |
| `/company/:companyId/inventory/cost-layers` | InventoryCostLayerManagement · routes/SharedCompanyRoutes.jsx:140 | Co+INVENTORY_VALUATION | A0755, A0757–A0761, A0821–A0822, A0824–A0826, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/inventory/cost-layers/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:141 | Co+INVENTORY_VALUATION | A0756, A0825, A1319 | L/E/X | features/inventory/pages/InventoryCostLayerManagement.jsx:251 |
| `/company/:companyId/inventory/current-stock` | StockTracking · routes/SharedCompanyRoutes.jsx:153 | Co+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/inventory/dashboard` | InventoryDashboard · routes/SharedCompanyRoutes.jsx:134 | Co+INVENTORY | A0754, A0774 | L/E/- | layouts/OwnerTopHeader.jsx:91 |
| `/company/:companyId/inventory/inventory-posting` | InventoryDashboard · routes/SharedCompanyRoutes.jsx:177 | Co+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:528 |
| `/company/:companyId/inventory/movements` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:180 | Co | — | -/-/- | — |
| `/company/:companyId/inventory/opening-stock` | OpeningStockManagement · routes/SharedCompanyRoutes.jsx:148 | Co+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:493 |
| `/company/:companyId/inventory/opening-stocks` | OpeningStockManagement · routes/SharedCompanyRoutes.jsx:149 | Co+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:494 |
| `/company/:companyId/inventory/opening-stocks/:id` | OpeningStockDetails · routes/SharedCompanyRoutes.jsx:150 | Co+OPENING_STOCK | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0755, A0785–A0789, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/OpeningStockManagement.jsx:194 |
| `/company/:companyId/inventory/periods` | InventoryPeriodManagement · routes/SharedCompanyRoutes.jsx:142 | Co+INVENTORY_VALUATION | A0763–A0767 | L/E/X | — |
| `/company/:companyId/inventory/periods/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:143 | Co+INVENTORY_VALUATION | A0762, A0825, A1319 | L/E/X | features/inventory/pages/InventoryPeriodManagement.jsx:215 |
| `/company/:companyId/inventory/product-batches` | ProductBatchManagement · routes/SharedCompanyRoutes.jsx:164 | Co+PRODUCT_BATCHES | A0755, A0791–A0795, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:51 |
| `/company/:companyId/inventory/product-batches/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:165 | Co+PRODUCT_BATCHES | A0790, A0825, A1319 | L/E/X | features/inventory/pages/ProductBatchManagement.jsx:244 |
| `/company/:companyId/inventory/product-categories` | ProductCategoryManagement · routes/SharedCompanyRoutes.jsx:168 | Co+PRODUCT_CATEGORIES | A0797–A0801 | L/E/X | features/inventory/config/inventorySidebarConfig.js:48 |
| `/company/:companyId/inventory/product-categories/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:169 | Co+PRODUCT_CATEGORIES | A0796, A0825, A1319 | L/E/X | features/inventory/pages/ProductCategoryManagement.jsx:212 |
| `/company/:companyId/inventory/product-prices` | ProductPriceManagement · routes/SharedCompanyRoutes.jsx:170 | Co+PRODUCT_PRICES | A0755, A0803–A0807, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:50 |
| `/company/:companyId/inventory/product-prices/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:171 | Co+PRODUCT_PRICES | A0802, A0825, A1319 | L/E/X | — |
| `/company/:companyId/inventory/product-serials` | ProductSerialManagement · routes/SharedCompanyRoutes.jsx:172 | Co+PRODUCT_SERIALS | A0755, A0809–A0813, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:52 |
| `/company/:companyId/inventory/product-serials/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:173 | Co+PRODUCT_SERIALS | A0808, A0825, A1319 | L/E/X | features/inventory/pages/ProductSerialManagement.jsx:258 |
| `/company/:companyId/inventory/product-uoms` | ProductUomManagement · routes/SharedCompanyRoutes.jsx:174 | Co+PRODUCT_UOMS | A0861–A0865 | L/E/X | — |
| `/company/:companyId/inventory/product-uoms/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:175 | Co+PRODUCT_UOMS | A0814, A0825, A1319 | L/E/X | features/inventory/pages/ProductUomManagement.jsx:208 |
| `/company/:companyId/inventory/products` | ProductManagement · routes/SharedCompanyRoutes.jsx:166 | Co+PRODUCTS | A0102, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0865 | L/E/X | metadata/resourceRegistry.js:1065 |
| `/company/:companyId/inventory/products/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:167 | Co+PRODUCTS | A0820, A0825, A1319 | L/E/X | features/inventory/pages/ProductManagement.jsx:291 |
| `/company/:companyId/inventory/reports` | InventorySnapshotManagement · routes/SharedCompanyRoutes.jsx:176 | Co+INVENTORY_REPORTS | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:83 |
| `/company/:companyId/inventory/snapshots` | InventorySnapshotManagement · routes/SharedCompanyRoutes.jsx:144 | Co+INVENTORY_VALUATION | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/inventory/snapshots/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:145 | Co+INVENTORY_VALUATION | A0768, A0825, A1319 | L/E/X | features/inventory/pages/InventorySnapshotManagement.jsx:513 |
| `/company/:companyId/inventory/stock` | StockTracking · routes/SharedCompanyRoutes.jsx:151 | Co+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:69 |
| `/company/:companyId/inventory/stock-adjustments` | StockAdjustmentManagement · routes/SharedCompanyRoutes.jsx:162 | Co+STOCK_ADJUSTMENTS | A0755, A0821–A0822, A0824–A0831, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:514 |
| `/company/:companyId/inventory/stock-adjustments/:id` | StockAdjustmentDetails · routes/SharedCompanyRoutes.jsx:163 | Co+STOCK_ADJUSTMENTS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0827–A0831, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/StockAdjustmentManagement.jsx:80 |
| `/company/:companyId/inventory/stock-movement-lines` | StockMovementLineManagement · routes/SharedCompanyRoutes.jsx:156 | Co+STOCK_MOVEMENTS | A0755, A0821–A0822, A0824–A0826, A0833–A0837 | L/E/X | components/module-tabs/tabConfig.js:522 |
| `/company/:companyId/inventory/stock-movement-lines/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:157 | Co+STOCK_MOVEMENTS | A0825, A0832, A1319 | L/E/X | features/inventory/pages/StockMovementLineManagement.jsx:234 |
| `/company/:companyId/inventory/stock-movements` | StockMovementManagement · routes/SharedCompanyRoutes.jsx:154 | Co+STOCK_MOVEMENTS | A0839–A0843 | L/E/X | components/module-tabs/tabConfig.js:521 |
| `/company/:companyId/inventory/stock-movements/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:155 | Co+STOCK_MOVEMENTS | A0825, A0838, A1319 | L/E/X | features/inventory/pages/StockMovementManagement.jsx:251 |
| `/company/:companyId/inventory/stock-reservations` | StockReservationManagement · routes/SharedCompanyRoutes.jsx:158 | Co+STOCK_RESERVATIONS | A0755, A0821–A0822, A0824–A0826, A0845–A0851, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:500 |
| `/company/:companyId/inventory/stock-reservations/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:159 | Co+STOCK_RESERVATIONS | A0825, A0844, A1319 | L/E/X | features/inventory/pages/StockReservationManagement.jsx:305 |
| `/company/:companyId/inventory/stock-transfers` | StockTransferManagement · routes/SharedCompanyRoutes.jsx:160 | Co+STOCK_TRANSFERS | A0854–A0859, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:507 |
| `/company/:companyId/inventory/stock-transfers/:id` | StockTransferDetails · routes/SharedCompanyRoutes.jsx:161 | Co+STOCK_TRANSFERS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0854–A0859, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/StockTransferManagement.jsx:212 |
| `/company/:companyId/inventory/stocks` | StockTracking · routes/SharedCompanyRoutes.jsx:152 | Co+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/inventory/transfers` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:182 | Co | — | -/-/- | — |
| `/company/:companyId/inventory/unit-of-measures` | UnitOfMeasureManagement · routes/SharedCompanyRoutes.jsx:135 | Co+PRODUCT_UOMS | A0861–A0865 | L/E/X | components/settings/settingsNavigation.js:169 |
| `/company/:companyId/inventory/unit-of-measures/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:136 | Co+PRODUCT_UOMS | A0825, A0860, A1319 | L/E/X | features/inventory/pages/UnitOfMeasureManagement.jsx:208 |
| `/company/:companyId/inventory/valuation` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:183 | Co | — | -/-/- | — |
| `/company/:companyId/inventory/valuations` | InventoryValuationManagement · routes/SharedCompanyRoutes.jsx:146 | Co+INVENTORY_VALUATION | A0755, A0780–A0784, A0821–A0822, A0824–A0826, A0839–A0843, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/- | features/inventory/config/inventorySidebarConfig.js:82 |
| `/company/:companyId/inventory/valuations/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:147 | Co+INVENTORY_VALUATION | A0779, A0825, A1319 | L/E/X | features/inventory/pages/InventoryValuationManagement.jsx:458 |
| `/company/:companyId/inventory/warehouse` | WarehouseManagement · routes/SharedCompanyRoutes.jsx:137 | Co+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/inventory/warehouse-locations` | WarehouseLocationManagementPage · routes/SharedCompanyRoutes.jsx:139 | Co+WAREHOUSE_LOCATIONS | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:61 |
| `/company/:companyId/inventory/warehouse/:id` | WarehouseDetails · routes/SharedCompanyRoutes.jsx:138 | Co+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | features/inventory/pages/WarehouseManagement.jsx:289 |
| `/company/:companyId/inventory/warehouses` | WarehouseManagement · routes/SharedCompanyRoutes.jsx:184 | Co+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | metadata/resourceRegistry.js:1142 |
| `/company/:companyId/manufacturing` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:245 | Co | — | -/-/- | layouts/ownerSidebarConfig.js:85 |
| `/company/:companyId/manufacturing/audit` | AuditLogsPage · routes/AppRoutes.jsx:838 | Co | A0041, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/company/:companyId/manufacturing/batches` | BatchesPage · routes/SharedCompanyRoutes.jsx:250 | Co+MANUFACTURING | A0791 | L/E/- | components/module-tabs/tabConfig.js:568 |
| `/company/:companyId/manufacturing/boms` | BomPage · routes/SharedCompanyRoutes.jsx:248 | Co+MANUFACTURING | A0821, A0881–A0883, A0885–A0886, A0889–A0890 | L/E/X | features/manufacturing/pages/ManufacturingDashboard.jsx:52 |
| `/company/:companyId/manufacturing/consumption` | ProductionPage · routes/SharedCompanyRoutes.jsx:249 | Co+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:556 |
| `/company/:companyId/manufacturing/dashboard` | ManufacturingDashboard · routes/SharedCompanyRoutes.jsx:246 | Co+MANUFACTURING | A0893 | L/E/- | — |
| `/company/:companyId/manufacturing/job-cards` | ProductionPage · routes/SharedCompanyRoutes.jsx:252 | Co+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:562 |
| `/company/:companyId/manufacturing/production` | ProductionPage · routes/SharedCompanyRoutes.jsx:247 | Co+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/manufacturing/pages/ManufacturingDashboard.jsx:45 |
| `/company/:companyId/manufacturing/wip` | ProductionPage · routes/SharedCompanyRoutes.jsx:253 | Co+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:574 |
| `/company/:companyId/manufacturing/work-centers` | ProductionPage · routes/SharedCompanyRoutes.jsx:251 | Co+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/manufacturing/pages/ProductionPage.jsx:83 |
| `/company/:companyId/modules` | CompanyModules · routes/AppRoutes.jsx:794 | Co | — | L/E/- | layouts/OwnerSidebar.jsx:87 |
| `/company/:companyId/modules/:id` | ModuleDetails · routes/AppRoutes.jsx:795 | Co | A1024, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/company/:companyId/portal-access` | PortalAccess · routes/AppRoutes.jsx:849 | Co+PORTAL_ACCESS | A1024–A1025, A1027–A1031, A1147, A1204, A1207–A1210, A1212–A1226 | L/E/X | pages/settings/SecuritySettings.jsx:89 |
| `/company/:companyId/profile` | ProfilePage · routes/AppRoutes.jsx:891 | Co | A0047, A1004, A1007, A1010, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/- | layouts/OwnerSidebar.jsx:182 |
| `/company/:companyId/purchase` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:206 | Co | — | -/-/- | api/common/interceptors.js:255 |
| `/company/:companyId/purchase/grn` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:210 | Co | — | -/-/- | — |
| `/company/:companyId/purchase/invoices` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:211 | Co | — | -/-/- | — |
| `/company/:companyId/purchase/orders` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:209 | Co | — | -/-/- | — |
| `/company/:companyId/purchase/payments` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:212 | Co | — | -/-/- | — |
| `/company/:companyId/purchase/requisitions` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:207 | Co | — | -/-/- | — |
| `/company/:companyId/purchase/rfqs` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:208 | Co | — | -/-/- | — |
| `/company/:companyId/purchases` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:213 | Co | — | -/-/- | layouts/OwnerTopHeader.jsx:93 |
| `/company/:companyId/purchases/dashboard` | PurchaseDashboard · routes/SharedCompanyRoutes.jsx:214 | Co+PURCHASES | A0303, A0316–A0323, A0544 | L/E/X | — |
| `/company/:companyId/purchases/goods-receipts` | GoodsReceipts · routes/SharedCompanyRoutes.jsx:230 | Co+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | layouts/SidebarNavUtils.js:68 |
| `/company/:companyId/purchases/invoices` | APInvoices · routes/SharedCompanyRoutes.jsx:239 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:76 |
| `/company/:companyId/purchases/invoices/:id` | APInvoiceDetails · routes/SharedCompanyRoutes.jsx:240 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/company/:companyId/purchases/orders` | PurchaseOrders · routes/SharedCompanyRoutes.jsx:227 | Co+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/SidebarNavUtils.js:62 |
| `/company/:companyId/purchases/payments` | APPayments · routes/SharedCompanyRoutes.jsx:231 | Co+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/module-tabs/tabConfig.js:103 |
| `/company/:companyId/purchases/purchase-invoices` | APInvoices · routes/SharedCompanyRoutes.jsx:241 | Co+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/company/:companyId/purchases/purchase-orders` | PurchaseOrders · routes/SharedCompanyRoutes.jsx:226 | Co+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/SidebarNavUtils.js:60 |
| `/company/:companyId/purchases/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedCompanyRoutes.jsx:229 | Co+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/company/:companyId/purchases/purchase-orders/new` | PurchaseOrderCreate · routes/SharedCompanyRoutes.jsx:228 | Co+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/company/:companyId/purchases/purchase-requisitions` | PurchaseRequests · routes/SharedCompanyRoutes.jsx:218 | Co+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedCompanyRoutes.jsx:220 | Co+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/company/:companyId/purchases/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedCompanyRoutes.jsx:221 | Co+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/purchases/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:536 | Co | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | — |
| `/company/:companyId/purchases/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedCompanyRoutes.jsx:219 | Co+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/company/:companyId/purchases/quotations` | SupplierQuotations · routes/SharedCompanyRoutes.jsx:232 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:52 |
| `/company/:companyId/purchases/requisitions` | PurchaseRequests · routes/SharedCompanyRoutes.jsx:217 | Co+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:36 |
| `/company/:companyId/purchases/rfqs` | RFQs · routes/SharedCompanyRoutes.jsx:222 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | layouts/SidebarNavUtils.js:42 |
| `/company/:companyId/purchases/rfqs/:id` | RFQDetail · routes/SharedCompanyRoutes.jsx:224 | Co+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/rfqs/:id/edit` | RFQForm · routes/SharedCompanyRoutes.jsx:225 | Co+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/rfqs/new` | RFQForm · routes/SharedCompanyRoutes.jsx:223 | Co+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/supplier-quotations` | SupplierQuotations · routes/SharedCompanyRoutes.jsx:234 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:54 |
| `/company/:companyId/purchases/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedCompanyRoutes.jsx:236 | Co+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedCompanyRoutes.jsx:237 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/company/:companyId/purchases/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedCompanyRoutes.jsx:238 | Co+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:602 | Co | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | — |
| `/company/:companyId/purchases/supplier-quotations/new` | SupplierQuotationForm · routes/SharedCompanyRoutes.jsx:235 | Co+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/company/:companyId/purchases/supplier-quotes` | SupplierQuotations · routes/SharedCompanyRoutes.jsx:233 | Co+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/purchases/vendors` | VendorManagement · routes/SharedCompanyRoutes.jsx:215 | Co+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/company/:companyId/reports` | FinancialReports · routes/AppRoutes.jsx:859 | Co | — | -/-/- | api/common/interceptors.js:263 |
| `/company/:companyId/reports/bs` | BalanceSheet · routes/AppRoutes.jsx:864 | Co | A0185–A0190, A0204, A0342, A0344, A0514 | L/E/X | — |
| `/company/:companyId/reports/payables` | PayablesReport · routes/AppRoutes.jsx:861 | Co | — | L/E/X | — |
| `/company/:companyId/reports/pl` | ProfitLoss · routes/AppRoutes.jsx:863 | Co | A0185–A0190, A0208, A0356, A0358, A0516 | L/E/X | — |
| `/company/:companyId/reports/receivables` | ReceivablesReport · routes/AppRoutes.jsx:860 | Co | — | L/E/X | — |
| `/company/:companyId/reports/tb` | TrialBalance · routes/AppRoutes.jsx:862 | Co | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0185–A0190, A0206, A0210, A0360, A0362, A0515, A0517 | L/E/X | components/module-tabs/tabConfig.js:237 |
| `/company/:companyId/roles` | RoleList · routes/AppRoutes.jsx:848 | Co+ROLE | A1046–A1056, A1135–A1141, A1149–A1158, A1203–A1204, A1206–A1210, A1212–A1226, A1231–A1241, A1245–A1263, A1315 | L/E/X | layouts/CompanyLayout.jsx:64 |
| `/company/:companyId/roles/permissions` | RolePermissionsSettings · routes/AppRoutes.jsx:852 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1149–A1158, A1315 | L/E/X | — |
| `/company/:companyId/sales` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:189 | Co | — | -/-/- | layouts/OwnerSidebar.jsx:115 |
| `/company/:companyId/sales-crm` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:190 | Co | — | -/-/- | features/sales-crm/pages/LeadsPage.jsx:51 |
| `/company/:companyId/sales-crm/accounts` | AccountsPage · routes/SharedCrmRoutes.jsx:73 | Co+CRM | A0594–A0596, A0598 | L/E/X | layouts/CrmSidebarConfig.js:10 |
| `/company/:companyId/sales-crm/accounts/:id` | AccountDetailsPage · routes/SharedCrmRoutes.jsx:81 | Co+CRM | A0594–A0595, A0597, A0621–A0622, A0624, A0641, A0647, A0652–A0653, A0658, A0662–A0663 | L/E/- | — |
| `/company/:companyId/sales-crm/activities` | ActivitiesPage · routes/SharedCrmRoutes.jsx:149 | Co+CRM | A0599–A0600, A0621, A0641, A0652 | L/E/- | layouts/SidebarNavUtils.js:112 |
| `/company/:companyId/sales-crm/analytics` | SalesAnalytics · routes/SharedCrmRoutes.jsx:327 | Co+ANALYTICS | A0374, A0384 | L/-/- | — |
| `/company/:companyId/sales-crm/attribution` | AttributionPage · routes/SharedCrmRoutes.jsx:169 | Co+CRM | A0614 | L/-/- | layouts/SidebarNavUtils.js:96 |
| `/company/:companyId/sales-crm/audit` | AuditLogsPage · routes/SharedCrmRoutes.jsx:301 | Co+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/company/:companyId/sales-crm/automation` | AutomationPage · routes/SharedCrmRoutes.jsx:223 | Co+CRM | A0604–A0611 | L/E/X | features/sales-crm/pages/IntegrationsPage.jsx:659 |
| `/company/:companyId/sales-crm/campaigns` | CampaignsPage · routes/SharedCrmRoutes.jsx:159 | Co+CRM | A0612–A0613 | L/E/- | layouts/SidebarNavUtils.js:92 |
| `/company/:companyId/sales-crm/chat` | ChatPage · routes/SharedCrmRoutes.jsx:205 | Co+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | components/common/NotificationBell.jsx:232 |
| `/company/:companyId/sales-crm/chat/:channelId` | ChatPage · routes/SharedCrmRoutes.jsx:213 | Co+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | — |
| `/company/:companyId/sales-crm/communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:187 | Co+CRM | A0617, A0619 | L/E/X | — |
| `/company/:companyId/sales-crm/communications` | CommunicationsPage · routes/SharedCrmRoutes.jsx:179 | Co+CRM | A0617, A0619 | L/E/X | layouts/CrmSidebarConfig.js:15 |
| `/company/:companyId/sales-crm/contacts` | ContactsPage · routes/SharedCrmRoutes.jsx:91 | Co+CRM | A0594–A0595, A0621–A0624 | L/E/X | layouts/CrmSidebarConfig.js:11 |
| `/company/:companyId/sales-crm/customer-communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:195 | Co+CRM | A0617, A0619 | L/E/X | — |
| `/company/:companyId/sales-crm/customers` | CustomerManagement · routes/SharedCrmRoutes.jsx:311 | Co+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/company/:companyId/sales-crm/customers/:id` | CustomerDetails · routes/SharedCrmRoutes.jsx:319 | Co+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/company/:companyId/sales-crm/dashboard` | CrmDashboardPage · routes/SharedCrmRoutes.jsx:45 | Co+CRM | A0594, A0625, A0641–A0642, A0647–A0648, A0652–A0653, A0658, A0663, A0671, A0675, A0683 | L/E/- | layouts/CrmSidebarConfig.js:8 |
| `/company/:companyId/sales-crm/integrations` | IntegrationsPage · routes/SharedCrmRoutes.jsx:233 | Co+CRM | A0606, A0608, A0626, A0628–A0629, A0631–A0633, A0635, A0637–A0640, A0671, A1231–A1241, A1245–A1263 | L/E/X | layouts/SidebarNavUtils.js:88 |
| `/company/:companyId/sales-crm/integrations-campaigns` | Navigate · routes/SharedCrmRoutes.jsx:241 | Co | — | -/-/- | — |
| `/company/:companyId/sales-crm/invoices` | SalesInvoices · routes/SharedCrmRoutes.jsx:275 | Co+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | features/sales/pages/SalesOrdersPage.jsx:71 |
| `/company/:companyId/sales-crm/invoices/:id` | SalesInvoiceDetails · routes/SharedCrmRoutes.jsx:291 | Co+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/sales/pages/SalesOrdersPage.jsx:71 |
| `/company/:companyId/sales-crm/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedCrmRoutes.jsx:283 | Co+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | features/sales/pages/SalesOrdersPage.jsx:127 |
| `/company/:companyId/sales-crm/leads` | LeadsPage · routes/SharedCrmRoutes.jsx:55 | Co+CRM | A0600, A0606, A0621, A0641–A0643, A0646, A0648–A0650, A0652, A0671, A0675, A1204, A1207–A1210, A1212–A1226 | L/E/X | layouts/CrmSidebarConfig.js:9 |
| `/company/:companyId/sales-crm/leads/:id` | LeadDetailsPage · routes/SharedCrmRoutes.jsx:63 | Co+CRM | A0599–A0600, A0606, A0618, A0621, A0641–A0642, A0646–A0652, A0671, A0675, A0683–A0685, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/company/:companyId/sales-crm/opportunities` | OpportunitiesPage · routes/SharedCrmRoutes.jsx:101 | Co+CRM | A0594, A0599, A0641, A0647, A0652–A0658, A0663, A0684–A0685 | L/E/X | layouts/CrmSidebarConfig.js:12 |
| `/company/:companyId/sales-crm/orders` | SalesOrders · routes/SharedCrmRoutes.jsx:265 | Co+SALES_ORDERS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | components/module-tabs/tabConfig.js:30 |
| `/company/:companyId/sales-crm/pipelines` | PipelinesPage · routes/SharedCrmRoutes.jsx:111 | Co+CRM | A0658–A0659, A0661 | L/E/- | components/module-tabs/tabConfig.js:302 |
| `/company/:companyId/sales-crm/quotations` | QuotationsPage · routes/SharedCrmRoutes.jsx:121 | Co+CRM | A0594, A0641, A0647, A0652, A0662–A0663, A0665–A0668 | L/E/X | layouts/CrmSidebarConfig.js:13 |
| `/company/:companyId/sales-crm/quotations/:id` | QuotationDetailsPage · routes/SharedCrmRoutes.jsx:129 | Co+CRM | A0664–A0668 | L/-/X | — |
| `/company/:companyId/sales-crm/settings` | CrmSettingsPage · routes/SharedCrmRoutes.jsx:247 | Co+CRM | A0601–A0603, A0606, A0635–A0637, A0649, A0669–A0678, A0680–A0682 | L/-/X | features/sales-crm/pages/IntegrationsPage.jsx:677 |
| `/company/:companyId/sales-crm/settings/providers` | GlobalIntegrationProvidersPage · routes/SharedCrmRoutes.jsx:255 | Co+CRM | A0635–A0637 | L/E/X | features/sales-crm/pages/IntegrationsPage.jsx:599 |
| `/company/:companyId/sales-crm/tasks` | TasksPage · routes/SharedCrmRoutes.jsx:139 | Co+CRM | A0683–A0685 | L/E/X | layouts/CrmSidebarConfig.js:14 |
| `/company/:companyId/sales/delivery-challans` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:195 | Co | — | -/-/- | — |
| `/company/:companyId/sales/invoices` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:194 | Co | — | -/-/- | components/module-tabs/tabConfig.js:44 |
| `/company/:companyId/sales/orders` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:193 | Co | — | -/-/- | — |
| `/company/:companyId/sales/quotations` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:192 | Co | — | -/-/- | — |
| `/company/:companyId/security/features` | FeatureList · routes/AppRoutes.jsx:854 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | components/module-tabs/tabConfig.js:415 |
| `/company/:companyId/security/permissions` | PermissionList · routes/AppRoutes.jsx:855 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | — |
| `/company/:companyId/security/roles` | RolePermissionsSettings · routes/AppRoutes.jsx:851 | Co+ROLE | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1149–A1158, A1315 | L/E/X | components/module-tabs/tabConfig.js:422 |
| `/company/:companyId/security/users` | Navigate · routes/AppRoutes.jsx:853 | Co | — | -/-/- | components/settings/settingsNavigation.js:60 |
| `/company/:companyId/sessions` | SessionList · routes/AppRoutes.jsx:850 | Co+SESSION | A1161–A1169 | L/E/X | layouts/OwnerSidebar.jsx:150 |
| `/company/:companyId/settings` | CompanySettingsRedirect · routes/AppRoutes.jsx:867 | Co | — | -/-/- | layouts/CompanyLayout.jsx:170 |
| `/company/:companyId/settings/account` | SalesSettings · routes/AppRoutes.jsx:884 | Co | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/company/:companyId/settings/appearance` | AppearanceSettings · routes/AppRoutes.jsx:878 | Co | A1074–A1077 | L/-/X | components/settings/settingsConfig.js:73 |
| `/company/:companyId/settings/appearance-themes` | CompanySettingsRedirect · routes/AppRoutes.jsx:881 | Co | — | -/-/- | components/settings/settingsNavigation.js:100 |
| `/company/:companyId/settings/audit-logs` | AuditLogsSettings · routes/AppRoutes.jsx:876 | Co | — | -/-/- | components/settings/settingsConfig.js:57 |
| `/company/:companyId/settings/crm` | CrmSettingsPage · routes/AppRoutes.jsx:887 | Co | — | -/-/- | components/settings/settingsNavigation.js:214 |
| `/company/:companyId/settings/general` | GeneralSettings · routes/AppRoutes.jsx:868 | Co | A0946–A0947 | L/-/X | components/settings/settingsConfig.js:17 |
| `/company/:companyId/settings/guide` | UserManualGuidePage · routes/AppRoutes.jsx:879 | Co | A0993–A1001, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155, A1205 | L/E/X | components/settings/settingsConfig.js:81 |
| `/company/:companyId/settings/integrations` | IntegrationsSettings · routes/AppRoutes.jsx:875 | Co | — | -/-/- | components/settings/settingsConfig.js:49 |
| `/company/:companyId/settings/inventory` | InventorySettingsPage · routes/AppRoutes.jsx:885 | Co | — | -/-/- | components/settings/settingsNavigation.js:168 |
| `/company/:companyId/settings/my-account` | CompanyProfileRedirect · routes/AppRoutes.jsx:890 | Co | — | -/-/- | components/settings/settingsNavigation.js:39 |
| `/company/:companyId/settings/notifications` | NotificationsSettings · routes/AppRoutes.jsx:872 | Co | — | -/-/- | components/settings/settingsConfig.js:41 |
| `/company/:companyId/settings/organization` | OrganizationSettingsPage · routes/AppRoutes.jsx:888 | Co | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | layouts/OwnerSidebar.jsx:162 |
| `/company/:companyId/settings/organization/:section` | OrganizationSettingsPage · routes/AppRoutes.jsx:889 | Co | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | — |
| `/company/:companyId/settings/plans` | SubscriptionPlansSettings · routes/AppRoutes.jsx:882 | Co | A0047, A0968–A0969, A0974–A0975, A0978–A0979, A1006–A1007, A1010, A1033–A1036, A1046–A1059, A1068–A1072, A1133, A1154–A1155, A1171–A1184, A1186–A1197, A1316 | L/E/X | components/settings/settingsConfig.js:33 |
| `/company/:companyId/settings/preferences` | PreferencesSettings · routes/AppRoutes.jsx:877 | Co | — | -/-/- | components/settings/settingsConfig.js:65 |
| `/company/:companyId/settings/sales` | SalesSettings · routes/AppRoutes.jsx:883 | Co | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:137 |
| `/company/:companyId/settings/security` | SecuritySettings · routes/AppRoutes.jsx:869 | Co | — | -/-/- | components/module-tabs/tabConfig.js:379 |
| `/company/:companyId/settings/security/features` | FeatureList · routes/AppRoutes.jsx:870 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | components/module-tabs/tabConfig.js:385 |
| `/company/:companyId/settings/security/permissions` | PermissionList · routes/AppRoutes.jsx:871 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | components/module-tabs/tabConfig.js:391 |
| `/company/:companyId/settings/security/roles` | RolePermissionsSettings · routes/AppRoutes.jsx:873 | Co | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1149–A1158, A1315 | L/E/X | pages/settings/SecuritySettings.jsx:103 |
| `/company/:companyId/settings/security/users` | CompanySettingsRedirect · routes/AppRoutes.jsx:874 | Co | — | -/-/- | pages/settings/SecuritySettings.jsx:117 |
| `/company/:companyId/settings/themes` | CompanySettingsRedirect · routes/AppRoutes.jsx:880 | Co | — | -/-/- | components/settings/settingsNavigation.js:100 |
| `/company/:companyId/settings/workflow` | WorkflowSettingsPage · routes/AppRoutes.jsx:886 | Co | — | -/-/- | layouts/OwnerLayout.jsx:120 |
| `/company/:companyId/subscription` | SubscriptionPage · routes/AppRoutes.jsx:799 | Co | A0047, A0968–A0969, A0974–A0975, A0978–A0979, A1006–A1008, A1010, A1033–A1036, A1057, A1133, A1171–A1184, A1186–A1197, A1316 | L/E/X | layouts/OwnerSidebar.jsx:172 |
| `/company/:companyId/users` | UserList · routes/AppRoutes.jsx:846 | Co+USER | A0905, A0916–A0917, A0922–A0932, A1021–A1022, A1024–A1031, A1038, A1040–A1042, A1073, A1086, A1090, A1097–A1100, A1110–A1111, A1116–A1126, A1149–A1153, A1156–A1158, A1204, A1207–A1210, A1212–A1226 | L/E/X | features/company-management/pages/CompanyList.jsx:507 |
| `/company/:companyId/users/:id` | UserDetails · routes/AppRoutes.jsx:847 | Co+USER | A0905, A0916–A0917, A0922–A0932, A1024–A1025, A1027–A1031, A1046–A1056, A1073, A1097, A1110–A1111, A1116–A1126, A1135–A1141, A1149–A1158, A1161–A1169, A1204, A1207–A1210, A1212–A1226, A1315 | L/E/X | — |
| `/company/:companyId/workflow` | CompanyWorkflowRedirect · routes/AppRoutes.jsx:830 | Co | — | -/-/- | layouts/OwnerLayout.jsx:124 |
| `/company/:companyId/workflow` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:260 | Co | — | -/-/- | layouts/OwnerLayout.jsx:124 |
| `/company/:companyId/workflow/approvals` | CompanyWorkflowApprovalsRedirect · routes/AppRoutes.jsx:831 | Co | — | -/-/- | — |
| `/company/:companyId/workflow/approvals` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:261 | Co | — | -/-/- | — |
| `/company/:companyId/workflows` | WorkflowManagementPage · routes/AppRoutes.jsx:828 | Co+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1131–A1132, A1149–A1153, A1156–A1158, A1243–A1244, A1264–A1272, A1278–A1311 | L/E/X | layouts/OwnerTopHeader.jsx:94 |
| `/company/:companyId/workflows` | WorkflowManagementPage · routes/SharedCompanyRoutes.jsx:256 | Co+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1131–A1132, A1149–A1153, A1156–A1158, A1243–A1244, A1264–A1272, A1278–A1311 | L/E/X | layouts/OwnerTopHeader.jsx:94 |
| `/company/:companyId/workflows/approvals` | ApprovalRequestsPage · routes/AppRoutes.jsx:829 | Co+WORKFLOW_TASKS | A1297–A1301 | L/E/X | components/common/NotificationBell.jsx:223 |
| `/company/:companyId/workflows/approvals` | ApprovalRequestsPage · routes/SharedCompanyRoutes.jsx:257 | Co+WORKFLOW | A1297–A1301 | L/E/X | components/common/NotificationBell.jsx:223 |
| `/company/:companyId/workflows/document/:documentType/:documentId` | DynamicWorkflowPage · routes/SharedCompanyRoutes.jsx:259 | Co+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1132, A1242–A1244, A1264–A1272, A1280, A1285, A1297–A1311 | L/-/X | — |
| `/company/:companyId/workflows/transactions/:transactionId` | DynamicWorkflowPage · routes/SharedCompanyRoutes.jsx:258 | Co+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1132, A1242–A1244, A1264–A1272, A1280, A1285, A1297–A1311 | L/-/X | — |
| `/cost-layers` | InventoryCostLayerManagement · routes/SharedInventoryRoutes.jsx:47 | Auth+INVENTORY_VALUATION | A0755, A0757–A0761, A0821–A0822, A0824–A0826, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/cost-layers/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:48 | Auth+INVENTORY_VALUATION | A0756, A0825, A1319 | L/E/X | — |
| `/crm` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:191 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:114 |
| `/crm/accounts` | AccountsPage · routes/SharedCrmRoutes.jsx:73 | Auth+CRM | A0594–A0596, A0598 | L/E/X | components/module-tabs/tabConfig.js:288 |
| `/crm/accounts/:id` | AccountDetailsPage · routes/SharedCrmRoutes.jsx:81 | Auth+CRM | A0594–A0595, A0597, A0621–A0622, A0624, A0641, A0647, A0652–A0653, A0658, A0662–A0663 | L/E/- | — |
| `/crm/activities` | ActivitiesPage · routes/SharedCrmRoutes.jsx:149 | Auth+CRM | A0599–A0600, A0621, A0641, A0652 | L/E/- | layouts/SidebarNavUtils.js:114 |
| `/crm/analytics` | SalesAnalytics · routes/SharedCrmRoutes.jsx:327 | Auth+ANALYTICS | A0374, A0384 | L/-/- | — |
| `/crm/attribution` | AttributionPage · routes/SharedCrmRoutes.jsx:169 | Auth+CRM | A0614 | L/-/- | layouts/SidebarNavUtils.js:98 |
| `/crm/audit` | AuditLogsPage · routes/SharedCrmRoutes.jsx:301 | Auth+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/crm/automation` | AutomationPage · routes/SharedCrmRoutes.jsx:223 | Auth+CRM | A0604–A0611 | L/E/X | — |
| `/crm/campaigns` | CampaignsPage · routes/SharedCrmRoutes.jsx:159 | Auth+CRM | A0612–A0613 | L/E/- | layouts/SidebarNavUtils.js:94 |
| `/crm/chat` | ChatPage · routes/SharedCrmRoutes.jsx:205 | Auth+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | — |
| `/crm/chat/:channelId` | ChatPage · routes/SharedCrmRoutes.jsx:213 | Auth+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | — |
| `/crm/communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:187 | Auth+CRM | A0617, A0619 | L/E/X | components/settings/settingsNavigation.js:215 |
| `/crm/communications` | CommunicationsPage · routes/SharedCrmRoutes.jsx:179 | Auth+CRM | A0617, A0619 | L/E/X | — |
| `/crm/contacts` | ContactsPage · routes/SharedCrmRoutes.jsx:91 | Auth+CRM | A0594–A0595, A0621–A0624 | L/E/X | components/module-tabs/tabConfig.js:295 |
| `/crm/customer-communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:195 | Auth+CRM | A0617, A0619 | L/E/X | — |
| `/crm/customers` | CustomerManagement · routes/SharedCrmRoutes.jsx:311 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/crm/customers/:id` | CustomerDetails · routes/SharedCrmRoutes.jsx:319 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/crm/dashboard` | CrmDashboardPage · routes/SharedCrmRoutes.jsx:45 | Auth+CRM | A0594, A0625, A0641–A0642, A0647–A0648, A0652–A0653, A0658, A0663, A0671, A0675, A0683 | L/E/- | layouts/OwnerTopHeader.jsx:92 |
| `/crm/integrations` | IntegrationsPage · routes/SharedCrmRoutes.jsx:233 | Auth+CRM | A0606, A0608, A0626, A0628–A0629, A0631–A0633, A0635, A0637–A0640, A0671, A1231–A1241, A1245–A1263 | L/E/X | layouts/SidebarNavUtils.js:90 |
| `/crm/integrations-campaigns` | Navigate · routes/SharedCrmRoutes.jsx:241 | Auth | — | -/-/- | — |
| `/crm/invoices` | SalesInvoices · routes/SharedCrmRoutes.jsx:275 | Auth+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | — |
| `/crm/invoices/:id` | SalesInvoiceDetails · routes/SharedCrmRoutes.jsx:291 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/crm/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedCrmRoutes.jsx:283 | Auth+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/crm/leads` | LeadsPage · routes/SharedCrmRoutes.jsx:55 | Auth+CRM | A0600, A0606, A0621, A0641–A0643, A0646, A0648–A0650, A0652, A0671, A0675, A1204, A1207–A1210, A1212–A1226 | L/E/X | components/module-tabs/tabConfig.js:281 |
| `/crm/leads/:id` | LeadDetailsPage · routes/SharedCrmRoutes.jsx:63 | Auth+CRM | A0599–A0600, A0606, A0618, A0621, A0641–A0642, A0646–A0652, A0671, A0675, A0683–A0685, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/crm/opportunities` | OpportunitiesPage · routes/SharedCrmRoutes.jsx:101 | Auth+CRM | A0594, A0599, A0641, A0647, A0652–A0658, A0663, A0684–A0685 | L/E/X | components/module-tabs/tabConfig.js:302 |
| `/crm/orders` | SalesOrders · routes/SharedCrmRoutes.jsx:265 | Auth+SALES_ORDERS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | — |
| `/crm/pipelines` | PipelinesPage · routes/SharedCrmRoutes.jsx:111 | Auth+CRM | A0658–A0659, A0661 | L/E/- | — |
| `/crm/quotations` | QuotationsPage · routes/SharedCrmRoutes.jsx:121 | Auth+CRM | A0594, A0641, A0647, A0652, A0662–A0663, A0665–A0668 | L/E/X | — |
| `/crm/quotations/:id` | QuotationDetailsPage · routes/SharedCrmRoutes.jsx:129 | Auth+CRM | A0664–A0668 | L/-/X | — |
| `/crm/settings` | CrmSettingsPage · routes/SharedCrmRoutes.jsx:247 | Auth+CRM | A0601–A0603, A0606, A0635–A0637, A0649, A0669–A0678, A0680–A0682 | L/-/X | components/settings/settingsNavigation.js:215 |
| `/crm/settings/providers` | GlobalIntegrationProvidersPage · routes/SharedCrmRoutes.jsx:255 | Auth+CRM | A0635–A0637 | L/E/X | — |
| `/crm/tasks` | TasksPage · routes/SharedCrmRoutes.jsx:139 | Auth+CRM | A0683–A0685 | L/E/X | layouts/SidebarNavUtils.js:110 |
| `/current-stock` | StockTracking · routes/SharedInventoryRoutes.jsx:60 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/customers` | Navigate · routes/SharedAccountsRoutes.jsx:158 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:117 |
| `/dashboard` | Dashboard · routes/AppRoutes.jsx:730 | Auth | A0148–A0156, A0158, A0262, A0303, A0316–A0323, A0544, A0641–A0642, A0648, A0651, A0703, A0732, A0754, A0774, A0893, A1044 | L/E/X | layouts/OwnerSidebar.jsx:85 |
| `/dashboard` | AccountDashboard · routes/SharedAccountsRoutes.jsx:123 | Auth | A0047, A1004 | L/E/X | layouts/OwnerSidebar.jsx:85 |
| `/dashboard` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:40 | Auth+INVENTORY | A0754, A0774 | L/E/- | layouts/OwnerSidebar.jsx:85 |
| `/data-deletion` | DataDeletionPage · routes/AppRoutes.jsx:450 | Public | — | -/-/- | pages/public/PublicLegalLayout.jsx:8 |
| `/features` | FeatureList · routes/AppRoutes.jsx:750 | Auth+FEATURE | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | layouts/OwnerSidebar.jsx:152 |
| `/fiscal-years` | Navigate · routes/SharedAccountsRoutes.jsx:160 | Auth | — | -/-/- | — |
| `/forgot-password` | ForgotPassword · routes/AppRoutes.jsx:465 | Public | A0043, A0045, A0047–A0048, A1002–A1005, A1007–A1009, A1012, A1039, A1133, A1170, A1198, A1204, A1207–A1210, A1212–A1226 | L/-/X | api/common/logout.js:33 |
| `/forgot-password/:token` | ForgotPassword · routes/AppRoutes.jsx:466 | Public | A0043, A0045, A0047–A0048, A1002–A1005, A1007–A1009, A1012, A1039, A1133, A1170, A1198, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/goods-receipts` | GoodsReceipts · routes/AppRoutes.jsx:705 | Auth+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | layouts/OwnerSidebar.jsx:129 |
| `/goods-receipts` | GoodsReceipts · routes/SharedAccountsRoutes.jsx:813 | Auth+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | layouts/OwnerSidebar.jsx:129 |
| `/hr` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:108 | Auth | — | -/-/- | layouts/ownerSidebarConfig.js:77 |
| `/hr/attendance` | AttendancePage · routes/SharedCompanyRoutes.jsx:115 | Auth+HR | A0701–A0706, A0709–A0711, A0721–A0723, A0736, A0747, A1231–A1241, A1245–A1263 | L/-/X | components/module-tabs/tabConfig.js:622 |
| `/hr/audit` | HrAuditLogsPage · routes/SharedCompanyRoutes.jsx:126 | Auth+HR | A0707–A0708 | L/E/- | components/module-tabs/tabConfig.js:628 |
| `/hr/audit-logs` | HrAuditLogsPage · routes/SharedCompanyRoutes.jsx:122 | Auth+HR | A0707–A0708 | L/E/- | components/module-tabs/tabConfig.js:628 |
| `/hr/biometrics` | AttendancePage · routes/SharedCompanyRoutes.jsx:116 | Auth+HR | A0701–A0706, A0709–A0711, A0721–A0723, A0736, A0747, A1231–A1241, A1245–A1263 | L/-/X | components/module-tabs/tabConfig.js:622 |
| `/hr/dashboard` | HRDashboard · routes/SharedCompanyRoutes.jsx:109 | Auth+HR | A0703, A0732 | -/E/- | components/module-tabs/tabConfig.js:618 |
| `/hr/employees` | EmployeeList · routes/SharedCompanyRoutes.jsx:112 | Auth+HR | A0705–A0706, A0711, A0721, A0736, A1204, A1207–A1210, A1212–A1226 | -/-/- | components/module-tabs/tabConfig.js:620 |
| `/hr/employees/:id` | EmployeeProfile · routes/SharedCompanyRoutes.jsx:113 | Auth+HR | A0705–A0706, A0710–A0711, A0717–A0718, A0721, A0736 | -/-/- | — |
| `/hr/ess` | HrEssPage · routes/SharedCompanyRoutes.jsx:114 | Auth+HR | A0705–A0706, A0710–A0711, A0717, A0721, A0736, A0742 | -/-/X | components/module-tabs/tabConfig.js:621 |
| `/hr/leave` | LeaveManagement · routes/SharedCompanyRoutes.jsx:117 | Auth+HR | A0705–A0706, A0710–A0711, A0721, A0724, A0726–A0729, A0736, A1231–A1241, A1245–A1263 | -/-/X | components/module-tabs/tabConfig.js:623 |
| `/hr/loans-fnf` | HrLoansFnfPage · routes/SharedCompanyRoutes.jsx:119 | Auth+HR | A0705–A0706, A0711, A0719–A0721, A0730–A0732, A0736, A0743 | -/-/X | components/module-tabs/tabConfig.js:625 |
| `/hr/organization` | HrOrganizationPage · routes/SharedCompanyRoutes.jsx:110 | Auth+HR | A0705–A0706, A0710–A0711, A0713–A0717, A0721, A0736, A0747, A0872 | L/E/X | components/module-tabs/tabConfig.js:619 |
| `/hr/payroll` | PayrollPage · routes/SharedCompanyRoutes.jsx:118 | Auth+HR | A0101, A0698–A0700, A0705–A0706, A0711, A0721, A0730–A0737, A0744–A0745, A1231–A1241, A1245–A1263 | -/E/X | components/module-tabs/tabConfig.js:624 |
| `/hr/performance` | PerformanceReview · routes/SharedCompanyRoutes.jsx:124 | Auth+HR | — | -/-/- | — |
| `/hr/profile` | EmployeeProfile · routes/SharedCompanyRoutes.jsx:111 | Auth+HR | A0705–A0706, A0710–A0711, A0717–A0718, A0721, A0736 | -/-/- | components/module-tabs/tabConfig.js:620 |
| `/hr/recruitment` | RecruitmentPage · routes/SharedCompanyRoutes.jsx:123 | Auth+HR | — | -/-/- | — |
| `/hr/reports` | HrReportsPage · routes/SharedCompanyRoutes.jsx:121 | Auth+HR | A0717, A0721, A0731, A0738–A0741 | L/-/- | components/module-tabs/tabConfig.js:627 |
| `/hr/shifts` | ShiftScheduling · routes/SharedCompanyRoutes.jsx:125 | Auth+HR | A0705–A0706, A0710–A0711, A0713–A0717, A0721, A0736, A0747, A0872 | -/-/- | components/module-tabs/tabConfig.js:619 |
| `/hr/workforce` | WorkforceAllocationPage · routes/SharedCompanyRoutes.jsx:120 | Auth+HR | A0705–A0706, A0710–A0711, A0721, A0736, A0747, A0891 | -/-/- | components/module-tabs/tabConfig.js:626 |
| `/integration/purchase-invoice` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:85 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | — |
| `/integration/sales-invoice` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:84 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | — |
| `/integration/stock` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:86 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | — |
| `/inventory` | Navigate · routes/AppRoutes.jsx:680 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:108 |
| `/inventory` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:133 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:108 |
| `/inventory-posting` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:87 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:530 |
| `/inventory/adjustments` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:181 | Auth | — | -/-/- | — |
| `/inventory/cost-layers` | InventoryCostLayerManagement · routes/SharedInventoryRoutes.jsx:47 | Auth+INVENTORY_VALUATION | A0755, A0757–A0761, A0821–A0822, A0824–A0826, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/cost-layers` | InventoryCostLayerManagement · routes/SharedCompanyRoutes.jsx:140 | Auth+INVENTORY_VALUATION | A0755, A0757–A0761, A0821–A0822, A0824–A0826, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/cost-layers/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:48 | Auth+INVENTORY_VALUATION | A0756, A0825, A1319 | L/E/X | features/inventory/pages/InventoryCostLayerManagement.jsx:251 |
| `/inventory/cost-layers/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:141 | Auth+INVENTORY_VALUATION | A0756, A0825, A1319 | L/E/X | features/inventory/pages/InventoryCostLayerManagement.jsx:251 |
| `/inventory/current-stock` | StockTracking · routes/SharedInventoryRoutes.jsx:60 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/current-stock` | StockTracking · routes/SharedCompanyRoutes.jsx:153 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/dashboard` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:40 | Auth+INVENTORY | A0754, A0774 | L/E/- | layouts/OwnerTopHeader.jsx:91 |
| `/inventory/dashboard` | InventoryDashboard · routes/SharedCompanyRoutes.jsx:134 | Auth+INVENTORY | A0754, A0774 | L/E/- | layouts/OwnerTopHeader.jsx:91 |
| `/inventory/integration/purchase-invoice` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:85 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:532 |
| `/inventory/integration/sales-invoice` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:84 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:531 |
| `/inventory/integration/stock` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:86 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:533 |
| `/inventory/inventory-posting` | InventoryDashboard · routes/SharedInventoryRoutes.jsx:87 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:528 |
| `/inventory/inventory-posting` | InventoryDashboard · routes/SharedCompanyRoutes.jsx:177 | Auth+INVENTORY_POSTING | A0754, A0774 | L/E/- | components/module-tabs/tabConfig.js:528 |
| `/inventory/movements` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:180 | Auth | — | -/-/- | — |
| `/inventory/opening-stock` | OpeningStockManagement · routes/SharedInventoryRoutes.jsx:55 | Auth+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:493 |
| `/inventory/opening-stock` | OpeningStockManagement · routes/SharedCompanyRoutes.jsx:148 | Auth+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:493 |
| `/inventory/opening-stocks` | OpeningStockManagement · routes/SharedInventoryRoutes.jsx:56 | Auth+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:494 |
| `/inventory/opening-stocks` | OpeningStockManagement · routes/SharedCompanyRoutes.jsx:149 | Auth+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:494 |
| `/inventory/opening-stocks/:id` | OpeningStockDetails · routes/SharedInventoryRoutes.jsx:57 | Auth+OPENING_STOCK | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0755, A0785–A0789, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/OpeningStockManagement.jsx:194 |
| `/inventory/opening-stocks/:id` | OpeningStockDetails · routes/SharedCompanyRoutes.jsx:150 | Auth+OPENING_STOCK | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0755, A0785–A0789, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/OpeningStockManagement.jsx:194 |
| `/inventory/periods` | InventoryPeriodManagement · routes/SharedInventoryRoutes.jsx:49 | Auth+INVENTORY_VALUATION | A0763–A0767 | L/E/X | — |
| `/inventory/periods` | InventoryPeriodManagement · routes/SharedCompanyRoutes.jsx:142 | Auth+INVENTORY_VALUATION | A0763–A0767 | L/E/X | — |
| `/inventory/periods/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:50 | Auth+INVENTORY_VALUATION | A0762, A0825, A1319 | L/E/X | features/inventory/pages/InventoryPeriodManagement.jsx:215 |
| `/inventory/periods/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:143 | Auth+INVENTORY_VALUATION | A0762, A0825, A1319 | L/E/X | features/inventory/pages/InventoryPeriodManagement.jsx:215 |
| `/inventory/product-batches` | ProductBatchManagement · routes/SharedInventoryRoutes.jsx:71 | Auth+PRODUCT_BATCHES | A0755, A0791–A0795, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:51 |
| `/inventory/product-batches` | ProductBatchManagement · routes/SharedCompanyRoutes.jsx:164 | Auth+PRODUCT_BATCHES | A0755, A0791–A0795, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:51 |
| `/inventory/product-batches/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:72 | Auth+PRODUCT_BATCHES | A0790, A0825, A1319 | L/E/X | features/inventory/pages/ProductBatchManagement.jsx:244 |
| `/inventory/product-batches/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:165 | Auth+PRODUCT_BATCHES | A0790, A0825, A1319 | L/E/X | features/inventory/pages/ProductBatchManagement.jsx:244 |
| `/inventory/product-categories` | ProductCategoryManagement · routes/SharedInventoryRoutes.jsx:75 | Auth+PRODUCT_CATEGORIES | A0797–A0801 | L/E/X | features/inventory/config/inventorySidebarConfig.js:48 |
| `/inventory/product-categories` | ProductCategoryManagement · routes/SharedCompanyRoutes.jsx:168 | Auth+PRODUCT_CATEGORIES | A0797–A0801 | L/E/X | features/inventory/config/inventorySidebarConfig.js:48 |
| `/inventory/product-categories/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:76 | Auth+PRODUCT_CATEGORIES | A0796, A0825, A1319 | L/E/X | features/inventory/pages/ProductCategoryManagement.jsx:212 |
| `/inventory/product-categories/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:169 | Auth+PRODUCT_CATEGORIES | A0796, A0825, A1319 | L/E/X | features/inventory/pages/ProductCategoryManagement.jsx:212 |
| `/inventory/product-prices` | ProductPriceManagement · routes/SharedInventoryRoutes.jsx:77 | Auth+PRODUCT_PRICES | A0755, A0803–A0807, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:50 |
| `/inventory/product-prices` | ProductPriceManagement · routes/SharedCompanyRoutes.jsx:170 | Auth+PRODUCT_PRICES | A0755, A0803–A0807, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:50 |
| `/inventory/product-prices/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:78 | Auth+PRODUCT_PRICES | A0802, A0825, A1319 | L/E/X | — |
| `/inventory/product-prices/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:171 | Auth+PRODUCT_PRICES | A0802, A0825, A1319 | L/E/X | — |
| `/inventory/product-serials` | ProductSerialManagement · routes/SharedInventoryRoutes.jsx:79 | Auth+PRODUCT_SERIALS | A0755, A0809–A0813, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:52 |
| `/inventory/product-serials` | ProductSerialManagement · routes/SharedCompanyRoutes.jsx:172 | Auth+PRODUCT_SERIALS | A0755, A0809–A0813, A0821–A0822, A0824–A0826 | L/E/X | features/inventory/config/inventorySidebarConfig.js:52 |
| `/inventory/product-serials/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:80 | Auth+PRODUCT_SERIALS | A0808, A0825, A1319 | L/E/X | features/inventory/pages/ProductSerialManagement.jsx:258 |
| `/inventory/product-serials/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:173 | Auth+PRODUCT_SERIALS | A0808, A0825, A1319 | L/E/X | features/inventory/pages/ProductSerialManagement.jsx:258 |
| `/inventory/product-uoms` | ProductUomManagement · routes/SharedInventoryRoutes.jsx:81 | Auth+PRODUCT_UOMS | A0861–A0865 | L/E/X | — |
| `/inventory/product-uoms` | ProductUomManagement · routes/SharedCompanyRoutes.jsx:174 | Auth+PRODUCT_UOMS | A0861–A0865 | L/E/X | — |
| `/inventory/product-uoms/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:82 | Auth+PRODUCT_UOMS | A0814, A0825, A1319 | L/E/X | features/inventory/pages/ProductUomManagement.jsx:208 |
| `/inventory/product-uoms/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:175 | Auth+PRODUCT_UOMS | A0814, A0825, A1319 | L/E/X | features/inventory/pages/ProductUomManagement.jsx:208 |
| `/inventory/products` | ProductManagement · routes/SharedInventoryRoutes.jsx:73 | Auth+PRODUCTS | A0102, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0865 | L/E/X | metadata/resourceRegistry.js:1065 |
| `/inventory/products` | ProductManagement · routes/SharedCompanyRoutes.jsx:166 | Auth+PRODUCTS | A0102, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0865 | L/E/X | metadata/resourceRegistry.js:1065 |
| `/inventory/products/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:74 | Auth+PRODUCTS | A0820, A0825, A1319 | L/E/X | features/inventory/pages/ProductManagement.jsx:291 |
| `/inventory/products/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:167 | Auth+PRODUCTS | A0820, A0825, A1319 | L/E/X | features/inventory/pages/ProductManagement.jsx:291 |
| `/inventory/reports` | InventorySnapshotManagement · routes/SharedInventoryRoutes.jsx:83 | Auth+INVENTORY_REPORTS | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:83 |
| `/inventory/reports` | InventorySnapshotManagement · routes/SharedCompanyRoutes.jsx:176 | Auth+INVENTORY_REPORTS | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:83 |
| `/inventory/snapshots` | InventorySnapshotManagement · routes/SharedInventoryRoutes.jsx:51 | Auth+INVENTORY_VALUATION | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/snapshots` | InventorySnapshotManagement · routes/SharedCompanyRoutes.jsx:144 | Auth+INVENTORY_VALUATION | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/snapshots/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:52 | Auth+INVENTORY_VALUATION | A0768, A0825, A1319 | L/E/X | features/inventory/pages/InventorySnapshotManagement.jsx:513 |
| `/inventory/snapshots/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:145 | Auth+INVENTORY_VALUATION | A0768, A0825, A1319 | L/E/X | features/inventory/pages/InventorySnapshotManagement.jsx:513 |
| `/inventory/stock` | StockTracking · routes/SharedInventoryRoutes.jsx:58 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:69 |
| `/inventory/stock` | StockTracking · routes/SharedCompanyRoutes.jsx:151 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:69 |
| `/inventory/stock-adjustments` | StockAdjustmentManagement · routes/SharedInventoryRoutes.jsx:69 | Auth+STOCK_ADJUSTMENTS | A0755, A0821–A0822, A0824–A0831, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:514 |
| `/inventory/stock-adjustments` | StockAdjustmentManagement · routes/SharedCompanyRoutes.jsx:162 | Auth+STOCK_ADJUSTMENTS | A0755, A0821–A0822, A0824–A0831, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:514 |
| `/inventory/stock-adjustments/:id` | StockAdjustmentDetails · routes/SharedInventoryRoutes.jsx:70 | Auth+STOCK_ADJUSTMENTS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0827–A0831, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/StockAdjustmentManagement.jsx:80 |
| `/inventory/stock-adjustments/:id` | StockAdjustmentDetails · routes/SharedCompanyRoutes.jsx:163 | Auth+STOCK_ADJUSTMENTS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0827–A0831, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/StockAdjustmentManagement.jsx:80 |
| `/inventory/stock-movement-lines` | StockMovementLineManagement · routes/SharedInventoryRoutes.jsx:63 | Auth+STOCK_MOVEMENTS | A0755, A0821–A0822, A0824–A0826, A0833–A0837 | L/E/X | components/module-tabs/tabConfig.js:522 |
| `/inventory/stock-movement-lines` | StockMovementLineManagement · routes/SharedCompanyRoutes.jsx:156 | Auth+STOCK_MOVEMENTS | A0755, A0821–A0822, A0824–A0826, A0833–A0837 | L/E/X | components/module-tabs/tabConfig.js:522 |
| `/inventory/stock-movement-lines/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:64 | Auth+STOCK_MOVEMENTS | A0825, A0832, A1319 | L/E/X | features/inventory/pages/StockMovementLineManagement.jsx:234 |
| `/inventory/stock-movement-lines/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:157 | Auth+STOCK_MOVEMENTS | A0825, A0832, A1319 | L/E/X | features/inventory/pages/StockMovementLineManagement.jsx:234 |
| `/inventory/stock-movements` | StockMovementManagement · routes/SharedInventoryRoutes.jsx:61 | Auth+STOCK_MOVEMENTS | A0839–A0843 | L/E/X | components/module-tabs/tabConfig.js:521 |
| `/inventory/stock-movements` | StockMovementManagement · routes/SharedCompanyRoutes.jsx:154 | Auth+STOCK_MOVEMENTS | A0839–A0843 | L/E/X | components/module-tabs/tabConfig.js:521 |
| `/inventory/stock-movements/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:62 | Auth+STOCK_MOVEMENTS | A0825, A0838, A1319 | L/E/X | features/inventory/pages/StockMovementManagement.jsx:251 |
| `/inventory/stock-movements/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:155 | Auth+STOCK_MOVEMENTS | A0825, A0838, A1319 | L/E/X | features/inventory/pages/StockMovementManagement.jsx:251 |
| `/inventory/stock-reservations` | StockReservationManagement · routes/SharedInventoryRoutes.jsx:65 | Auth+STOCK_RESERVATIONS | A0755, A0821–A0822, A0824–A0826, A0845–A0851, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:500 |
| `/inventory/stock-reservations` | StockReservationManagement · routes/SharedCompanyRoutes.jsx:158 | Auth+STOCK_RESERVATIONS | A0755, A0821–A0822, A0824–A0826, A0845–A0851, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:500 |
| `/inventory/stock-reservations/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:66 | Auth+STOCK_RESERVATIONS | A0825, A0844, A1319 | L/E/X | features/inventory/pages/StockReservationManagement.jsx:305 |
| `/inventory/stock-reservations/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:159 | Auth+STOCK_RESERVATIONS | A0825, A0844, A1319 | L/E/X | features/inventory/pages/StockReservationManagement.jsx:305 |
| `/inventory/stock-transfers` | StockTransferManagement · routes/SharedInventoryRoutes.jsx:67 | Auth+STOCK_TRANSFERS | A0854–A0859, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:507 |
| `/inventory/stock-transfers` | StockTransferManagement · routes/SharedCompanyRoutes.jsx:160 | Auth+STOCK_TRANSFERS | A0854–A0859, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:507 |
| `/inventory/stock-transfers/:id` | StockTransferDetails · routes/SharedInventoryRoutes.jsx:68 | Auth+STOCK_TRANSFERS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0854–A0859, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/StockTransferManagement.jsx:212 |
| `/inventory/stock-transfers/:id` | StockTransferDetails · routes/SharedCompanyRoutes.jsx:161 | Auth+STOCK_TRANSFERS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0854–A0859, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/inventory/pages/StockTransferManagement.jsx:212 |
| `/inventory/stocks` | StockTracking · routes/SharedInventoryRoutes.jsx:59 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/stocks` | StockTracking · routes/SharedCompanyRoutes.jsx:152 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/transfers` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:182 | Auth | — | -/-/- | — |
| `/inventory/unit-of-measures` | UnitOfMeasureManagement · routes/SharedInventoryRoutes.jsx:41 | Auth+PRODUCT_UOMS | A0861–A0865 | L/E/X | components/settings/settingsNavigation.js:169 |
| `/inventory/unit-of-measures` | UnitOfMeasureManagement · routes/SharedCompanyRoutes.jsx:135 | Auth+PRODUCT_UOMS | A0861–A0865 | L/E/X | components/settings/settingsNavigation.js:169 |
| `/inventory/unit-of-measures/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:42 | Auth+PRODUCT_UOMS | A0825, A0860, A1319 | L/E/X | features/inventory/pages/UnitOfMeasureManagement.jsx:208 |
| `/inventory/unit-of-measures/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:136 | Auth+PRODUCT_UOMS | A0825, A0860, A1319 | L/E/X | features/inventory/pages/UnitOfMeasureManagement.jsx:208 |
| `/inventory/valuation` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:183 | Auth | — | -/-/- | — |
| `/inventory/valuations` | InventoryValuationManagement · routes/SharedInventoryRoutes.jsx:53 | Auth+INVENTORY_VALUATION | A0755, A0780–A0784, A0821–A0822, A0824–A0826, A0839–A0843, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/- | features/inventory/config/inventorySidebarConfig.js:82 |
| `/inventory/valuations` | InventoryValuationManagement · routes/SharedCompanyRoutes.jsx:146 | Auth+INVENTORY_VALUATION | A0755, A0780–A0784, A0821–A0822, A0824–A0826, A0839–A0843, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/- | features/inventory/config/inventorySidebarConfig.js:82 |
| `/inventory/valuations/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:54 | Auth+INVENTORY_VALUATION | A0779, A0825, A1319 | L/E/X | features/inventory/pages/InventoryValuationManagement.jsx:458 |
| `/inventory/valuations/:id` | GenericEntityDetails · routes/SharedCompanyRoutes.jsx:147 | Auth+INVENTORY_VALUATION | A0779, A0825, A1319 | L/E/X | features/inventory/pages/InventoryValuationManagement.jsx:458 |
| `/inventory/warehouse` | WarehouseManagement · routes/SharedInventoryRoutes.jsx:44 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/warehouse` | WarehouseManagement · routes/SharedCompanyRoutes.jsx:137 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/inventory/warehouse-locations` | WarehouseLocationManagementPage · routes/SharedInventoryRoutes.jsx:46 | Auth+WAREHOUSE_LOCATIONS | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:61 |
| `/inventory/warehouse-locations` | WarehouseLocationManagementPage · routes/SharedCompanyRoutes.jsx:139 | Auth+WAREHOUSE_LOCATIONS | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | features/inventory/config/inventorySidebarConfig.js:61 |
| `/inventory/warehouse/:id` | WarehouseDetails · routes/SharedInventoryRoutes.jsx:45 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | features/inventory/pages/WarehouseManagement.jsx:289 |
| `/inventory/warehouse/:id` | WarehouseDetails · routes/SharedCompanyRoutes.jsx:138 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | features/inventory/pages/WarehouseManagement.jsx:289 |
| `/inventory/warehouses` | WarehouseManagement · routes/SharedInventoryRoutes.jsx:43 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | metadata/resourceRegistry.js:1142 |
| `/inventory/warehouses` | WarehouseManagement · routes/SharedCompanyRoutes.jsx:184 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | metadata/resourceRegistry.js:1142 |
| `/landing` | LandingPage · routes/AppRoutes.jsx:446 | Public | — | -/-/- | api/common/logout.js:101 |
| `/login` | Navigate · routes/AppRoutes.jsx:458 | Public | — | -/-/- | api/common/logout.js:29 |
| `/manufacturing` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:245 | Auth | — | -/-/- | layouts/SidebarNavUtils.js:156 |
| `/manufacturing/batches` | BatchesPage · routes/SharedCompanyRoutes.jsx:250 | Auth+MANUFACTURING | A0791 | L/E/- | components/module-tabs/tabConfig.js:568 |
| `/manufacturing/boms` | BomPage · routes/SharedCompanyRoutes.jsx:248 | Auth+MANUFACTURING | A0821, A0881–A0883, A0885–A0886, A0889–A0890 | L/E/X | components/module-tabs/tabConfig.js:543 |
| `/manufacturing/consumption` | ProductionPage · routes/SharedCompanyRoutes.jsx:249 | Auth+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:556 |
| `/manufacturing/dashboard` | ManufacturingDashboard · routes/SharedCompanyRoutes.jsx:246 | Auth+MANUFACTURING | A0893 | L/E/- | — |
| `/manufacturing/job-cards` | ProductionPage · routes/SharedCompanyRoutes.jsx:252 | Auth+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:562 |
| `/manufacturing/production` | ProductionPage · routes/SharedCompanyRoutes.jsx:247 | Auth+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:549 |
| `/manufacturing/wip` | ProductionPage · routes/SharedCompanyRoutes.jsx:253 | Auth+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | components/module-tabs/tabConfig.js:574 |
| `/manufacturing/work-centers` | ProductionPage · routes/SharedCompanyRoutes.jsx:251 | Auth+MANUFACTURING | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0866, A0872, A0881, A0892–A0893, A0896–A0900, A0902–A0904, A1298, A1300–A1301, A1305, A1308 | L/E/X | features/manufacturing/pages/ProductionPage.jsx:83 |
| `/masters/account-categories` | AccountCategories · routes/SharedAccountsRoutes.jsx:261 | Auth+ACCOUNT_CATEGORIES | A0005–A0006, A0008–A0011 | L/E/X | — |
| `/masters/account-categories/:id` | AccountCategoryDetails · routes/SharedAccountsRoutes.jsx:269 | Auth+ACCOUNT_CATEGORIES | A0005–A0006, A0008–A0011 | L/E/X | — |
| `/masters/account-groups` | AccountGroups · routes/SharedAccountsRoutes.jsx:277 | Auth+ACCOUNT_GROUPS | A0005–A0006, A0008–A0013, A0015–A0018 | L/E/X | — |
| `/masters/account-groups/:id` | AccountGroupDetails · routes/SharedAccountsRoutes.jsx:285 | Auth+ACCOUNT_GROUPS | A0005–A0006, A0008–A0013, A0015–A0018 | L/E/X | — |
| `/masters/bank-accounts` | BankAccounts · routes/SharedAccountsRoutes.jsx:229 | Auth+BANK_ACCOUNTS | A0050–A0051, A0053–A0063 | L/E/X | — |
| `/masters/bank-accounts/:id` | BankAccountDetails · routes/SharedAccountsRoutes.jsx:237 | Auth+BANK_ACCOUNTS | A0050–A0051, A0054–A0063 | L/E/X | — |
| `/masters/bank-accounts/:id/ledger` | BankLedger · routes/SharedAccountsRoutes.jsx:115 | Auth+BANK_ACCOUNTS | A0050–A0051, A0054–A0063 | L/E/X | — |
| `/masters/chart-of-accounts` | ChartOfAccounts · routes/SharedAccountsRoutes.jsx:181 | Auth+CHART_OF_ACCOUNTS | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108 | L/E/X | — |
| `/masters/chart-of-accounts/:id` | LedgerDetails · routes/SharedAccountsRoutes.jsx:189 | Auth+CHART_OF_ACCOUNTS | A0102–A0103, A0106–A0108 | L/E/X | — |
| `/masters/customers` | CustomerManagement · routes/SharedAccountsRoutes.jsx:197 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/masters/customers/:id` | CustomerDetails · routes/SharedAccountsRoutes.jsx:205 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/masters/expense-categories` | ExpenseCategoriesManagement · routes/SharedAccountsRoutes.jsx:245 | Auth+EXPENSES | A0174–A0180 | L/E/X | — |
| `/masters/expense-categories/:id` | ExpenseCategoryDetails · routes/SharedAccountsRoutes.jsx:253 | Auth+EXPENSES | A0174–A0180 | L/E/X | — |
| `/masters/gst-slabs` | GstSlabs · routes/SharedAccountsRoutes.jsx:293 | Auth+GST_SLABS | A0226–A0227, A0229–A0231 | L/E/X | — |
| `/masters/gst-slabs/:id` | GstSlabDetails · routes/SharedAccountsRoutes.jsx:301 | Auth+GST_SLABS | A0226–A0227, A0229–A0231 | L/-/X | — |
| `/masters/hsn-sac` | HsnSac · routes/SharedAccountsRoutes.jsx:309 | Auth+HSN_SAC | A0242–A0249 | L/E/X | — |
| `/masters/hsn-sac/:id` | HsnSacDetails · routes/SharedAccountsRoutes.jsx:317 | Auth+HSN_SAC | A0242–A0249 | L/-/X | — |
| `/masters/ledgers` | ChartOfAccounts · routes/SharedAccountsRoutes.jsx:165 | Auth+CHART_OF_ACCOUNTS | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108 | L/E/X | — |
| `/masters/ledgers/:id` | LedgerDetails · routes/SharedAccountsRoutes.jsx:173 | Auth+CHART_OF_ACCOUNTS | A0102–A0103, A0106–A0108 | L/E/X | — |
| `/masters/vendors` | VendorManagement · routes/SharedAccountsRoutes.jsx:213 | Auth+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/masters/vendors/:id` | VendorDetails · routes/SharedAccountsRoutes.jsx:221 | Auth+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/modules` | Navigate · routes/AppRoutes.jsx:459 | Public | — | -/-/- | layouts/OwnerSidebar.jsx:87 |
| `/modules` | CompanyModules · routes/AppRoutes.jsx:728 | Auth | — | L/E/- | layouts/OwnerSidebar.jsx:87 |
| `/modules/:id` | ModuleDetails · routes/AppRoutes.jsx:729 | Auth | A1024, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/o/:organizationCode` | OrgRedirect · routes/AppRoutes.jsx:455 | Public | — | -/-/- | — |
| `/o/:organizationCode/login` | Login · routes/AppRoutes.jsx:454 | Public | A0047, A1002, A1004, A1007, A1010, A1039, A1133, A1200 | L/E/X | pages/public/TrialSignupPage.jsx:466 |
| `/opening-stock` | OpeningStockManagement · routes/SharedInventoryRoutes.jsx:55 | Auth+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:494 |
| `/opening-stocks` | OpeningStockManagement · routes/SharedInventoryRoutes.jsx:56 | Auth+OPENING_STOCK | A0785–A0789, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:494 |
| `/opening-stocks/:id` | OpeningStockDetails · routes/SharedInventoryRoutes.jsx:57 | Auth+OPENING_STOCK | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0755, A0785–A0789, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/organization/accounting-periods` | AccountingPeriods · routes/SharedAccountsRoutes.jsx:140 | Auth+ACCOUNTING_PERIODS | A0019, A0021, A0023–A0027, A0185–A0190 | L/E/X | — |
| `/organization/accounting-periods/:id` | AccountingPeriodDetails · routes/SharedAccountsRoutes.jsx:148 | Auth+ACCOUNTING_PERIODS | A0019, A0021, A0023–A0027, A0185–A0190 | L/E/X | — |
| `/organization/dashboard` | Navigate · routes/AppRoutes.jsx:667 | Auth | — | -/-/- | — |
| `/organization/financial-years` | FiscalYears · routes/SharedAccountsRoutes.jsx:124 | Auth+FISCAL_YEARS | A0185–A0190 | L/E/X | — |
| `/organization/financial-years/:id` | FiscalYearDetails · routes/SharedAccountsRoutes.jsx:132 | Auth+FISCAL_YEARS | A0185–A0190 | L/E/X | — |
| `/organization/settings` | OrganizationSettingsPage · routes/AppRoutes.jsx:659 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | layouts/OwnerSidebar.jsx:164 |
| `/owner` | Navigate · routes/AppRoutes.jsx:643 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:81 |
| `/owner/appearance` | Navigate · routes/AppRoutes.jsx:662 | Auth | — | -/-/- | — |
| `/owner/companies` | CompanyList · routes/AppRoutes.jsx:645 | Auth | A1021–A1022, A1024–A1031, A1040, A1042–A1043, A1058–A1059, A1068–A1072 | L/E/X | layouts/OwnerSidebar.jsx:92 |
| `/owner/companies/:id` | CompanyDetails · routes/AppRoutes.jsx:646 | Auth | A1022, A1024–A1031, A1040–A1043, A1058–A1059, A1068–A1072 | L/E/X | features/company-management/pages/CompanyList.jsx:489 |
| `/owner/dashboard` | OwnerDashboard · routes/AppRoutes.jsx:644 | Auth | A0905–A0915, A0918–A0921, A0933–A0936, A1073, A1078–A1085, A1108–A1109, A1112–A1115, A1127–A1130 | L/E/X | layouts/OwnerSidebar.jsx:78 |
| `/owner/modules` | Navigate · routes/AppRoutes.jsx:648 | Auth | — | -/-/- | — |
| `/owner/modules/finance` | Navigate · routes/AppRoutes.jsx:649 | Auth | — | -/-/- | — |
| `/owner/modules/inventory` | Navigate · routes/AppRoutes.jsx:650 | Auth | — | -/-/- | — |
| `/owner/modules/purchasing` | Navigate · routes/AppRoutes.jsx:652 | Auth | — | -/-/- | — |
| `/owner/modules/sales` | Navigate · routes/AppRoutes.jsx:651 | Auth | — | -/-/- | — |
| `/owner/organization` | OrganizationSettingsPage · routes/AppRoutes.jsx:658 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | components/settings/settingsNavigation.js:49 |
| `/owner/permissions` | Navigate · routes/AppRoutes.jsx:664 | Auth | — | -/-/- | — |
| `/owner/profile` | Navigate · routes/AppRoutes.jsx:666 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:184 |
| `/owner/roles` | Navigate · routes/AppRoutes.jsx:663 | Auth | — | -/-/- | — |
| `/owner/settings` | OrganizationSettingsPage · routes/AppRoutes.jsx:655 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | layouts/OwnerSidebar.jsx:160 |
| `/owner/settings/:section` | OrganizationSettingsPage · routes/AppRoutes.jsx:656 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | — |
| `/owner/settings/appearance` | OrganizationSettingsPage · routes/AppRoutes.jsx:661 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | — |
| `/owner/settings/organization` | OrganizationSettingsPage · routes/AppRoutes.jsx:657 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | components/settings/settingsNavigation.js:49 |
| `/owner/settings/subscription` | Navigate · routes/AppRoutes.jsx:665 | Auth | — | -/-/- | — |
| `/owner/subscription` | SubscriptionPage · routes/AppRoutes.jsx:660 | Auth | A0047, A0968–A0969, A0974–A0975, A0978–A0979, A1006–A1008, A1010, A1033–A1036, A1057, A1133, A1171–A1184, A1186–A1197, A1316 | L/E/X | layouts/OwnerSidebar.jsx:174 |
| `/owner/users` | Navigate · routes/AppRoutes.jsx:647 | Auth | — | -/-/- | — |
| `/owner/workflow` | Navigate · routes/AppRoutes.jsx:654 | Auth | — | -/-/- | — |
| `/owner/workflows` | Navigate · routes/AppRoutes.jsx:653 | Auth | — | -/-/- | — |
| `/payments` | APPayments · routes/AppRoutes.jsx:708 | Auth+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/OwnerSidebar.jsx:130 |
| `/payments` | APPayments · routes/SharedAccountsRoutes.jsx:837 | Auth+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/OwnerSidebar.jsx:130 |
| `/periods` | InventoryPeriodManagement · routes/SharedInventoryRoutes.jsx:49 | Auth+INVENTORY_VALUATION | A0763–A0767 | L/E/X | — |
| `/periods/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:50 | Auth+INVENTORY_VALUATION | A0762, A0825, A1319 | L/E/X | — |
| `/portal-access` | PortalAccess · routes/AppRoutes.jsx:743 | Auth+PORTAL_ACCESS | A1024–A1025, A1027–A1031, A1147, A1204, A1207–A1210, A1212–A1226 | L/E/X | layouts/CompanyLayout.jsx:65 |
| `/privacy-policy` | PrivacyPolicyPage · routes/AppRoutes.jsx:448 | Public | — | -/-/- | pages/public/DataDeletionPage.jsx:48 |
| `/product-batches` | ProductBatchManagement · routes/SharedInventoryRoutes.jsx:71 | Auth+PRODUCT_BATCHES | A0755, A0791–A0795, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/product-batches/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:72 | Auth+PRODUCT_BATCHES | A0790, A0825, A1319 | L/E/X | — |
| `/product-categories` | ProductCategoryManagement · routes/SharedInventoryRoutes.jsx:75 | Auth+PRODUCT_CATEGORIES | A0797–A0801 | L/E/X | — |
| `/product-categories/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:76 | Auth+PRODUCT_CATEGORIES | A0796, A0825, A1319 | L/E/X | — |
| `/product-prices` | ProductPriceManagement · routes/SharedInventoryRoutes.jsx:77 | Auth+PRODUCT_PRICES | A0755, A0803–A0807, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/product-prices/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:78 | Auth+PRODUCT_PRICES | A0802, A0825, A1319 | L/E/X | — |
| `/product-serials` | ProductSerialManagement · routes/SharedInventoryRoutes.jsx:79 | Auth+PRODUCT_SERIALS | A0755, A0809–A0813, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/product-serials/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:80 | Auth+PRODUCT_SERIALS | A0808, A0825, A1319 | L/E/X | — |
| `/product-uoms` | ProductUomManagement · routes/SharedInventoryRoutes.jsx:81 | Auth+PRODUCT_UOMS | A0861–A0865 | L/E/X | — |
| `/product-uoms/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:82 | Auth+PRODUCT_UOMS | A0814, A0825, A1319 | L/E/X | — |
| `/products` | ProductManagement · routes/SharedInventoryRoutes.jsx:73 | Auth+PRODUCTS | A0102, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0865 | L/E/X | — |
| `/products/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:74 | Auth+PRODUCTS | A0820, A0825, A1319 | L/E/X | — |
| `/profile` | ProfilePage · routes/AppRoutes.jsx:781 | Auth | A0047, A1004, A1007, A1010, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/- | layouts/OwnerSidebar.jsx:182 |
| `/purchase` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:206 | Auth | — | -/-/- | api/common/interceptors.js:255 |
| `/purchase-invoices` | APInvoices · routes/AppRoutes.jsx:706 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:74 |
| `/purchase-invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:821 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:74 |
| `/purchase-invoices/:id` | APInvoiceDetails · routes/AppRoutes.jsx:707 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/purchase-invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:829 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/purchase-orders` | PurchaseOrders · routes/AppRoutes.jsx:702 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/OwnerSidebar.jsx:128 |
| `/purchase-orders` | PurchaseOrders · routes/SharedAccountsRoutes.jsx:789 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/OwnerSidebar.jsx:128 |
| `/purchase-orders/:id` | PurchaseOrderDetails · routes/AppRoutes.jsx:704 | Auth+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedAccountsRoutes.jsx:805 | Auth+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/purchase-orders/new` | PurchaseOrderCreate · routes/AppRoutes.jsx:703 | Auth+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/purchase-orders/new` | PurchaseOrderCreate · routes/SharedAccountsRoutes.jsx:797 | Auth+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/purchase-quotations` | SupplierQuotations · routes/AppRoutes.jsx:696 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchase-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:741 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchase-requisitions` | PurchaseRequests · routes/AppRoutes.jsx:687 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/OwnerSidebar.jsx:125 |
| `/purchase-requisitions` | PurchaseRequests · routes/SharedAccountsRoutes.jsx:669 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/OwnerSidebar.jsx:125 |
| `/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/AppRoutes.jsx:689 | Auth+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedAccountsRoutes.jsx:685 | Auth+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/AppRoutes.jsx:690 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:693 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:480 | Auth | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | — |
| `/purchase-requisitions/new` | PurchaseRequisitionForm · routes/AppRoutes.jsx:688 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:677 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/purchase/grn` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:210 | Auth | — | -/-/- | — |
| `/purchase/invoices` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:211 | Auth | — | -/-/- | — |
| `/purchase/orders` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:209 | Auth | — | -/-/- | — |
| `/purchase/payments` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:212 | Auth | — | -/-/- | — |
| `/purchase/requisitions` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:207 | Auth | — | -/-/- | — |
| `/purchase/rfqs` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:208 | Auth | — | -/-/- | — |
| `/purchases` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:213 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:124 |
| `/purchases/dashboard` | PurchaseDashboard · routes/SharedCompanyRoutes.jsx:214 | Auth+PURCHASES | A0303, A0316–A0323, A0544 | L/E/X | — |
| `/purchases/goods-receipts` | GoodsReceipts · routes/SharedCompanyRoutes.jsx:230 | Auth+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | layouts/SidebarNavUtils.js:68 |
| `/purchases/invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:887 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:76 |
| `/purchases/invoices` | APInvoices · routes/SharedCompanyRoutes.jsx:239 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | layouts/SidebarNavUtils.js:76 |
| `/purchases/invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:895 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/purchases/invoices/:id` | APInvoiceDetails · routes/SharedCompanyRoutes.jsx:240 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/purchases/orders` | PurchaseOrders · routes/SharedCompanyRoutes.jsx:227 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/SidebarNavUtils.js:62 |
| `/purchases/payments` | APPayments · routes/SharedCompanyRoutes.jsx:231 | Auth+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/module-tabs/tabConfig.js:103 |
| `/purchases/purchase-invoices` | APInvoices · routes/SharedCompanyRoutes.jsx:241 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/purchases/purchase-orders` | PurchaseOrders · routes/SharedCompanyRoutes.jsx:226 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | layouts/SidebarNavUtils.js:60 |
| `/purchases/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedCompanyRoutes.jsx:229 | Auth+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/purchases/purchase-orders/new` | PurchaseOrderCreate · routes/SharedCompanyRoutes.jsx:228 | Auth+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/purchases/purchase-requisitions` | PurchaseRequests · routes/SharedCompanyRoutes.jsx:218 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedCompanyRoutes.jsx:220 | Auth+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/purchases/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedCompanyRoutes.jsx:221 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/purchases/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:512 | Auth | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | — |
| `/purchases/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedCompanyRoutes.jsx:219 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/purchases/quotations` | SupplierQuotations · routes/SharedCompanyRoutes.jsx:232 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:52 |
| `/purchases/requisitions` | PurchaseRequests · routes/SharedCompanyRoutes.jsx:217 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:36 |
| `/purchases/rfqs` | RFQs · routes/SharedCompanyRoutes.jsx:222 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | layouts/SidebarNavUtils.js:42 |
| `/purchases/rfqs/:id` | RFQDetail · routes/SharedCompanyRoutes.jsx:224 | Auth+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/rfqs/:id/edit` | RFQForm · routes/SharedCompanyRoutes.jsx:225 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/rfqs/new` | RFQForm · routes/SharedCompanyRoutes.jsx:223 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/supplier-quotations` | SupplierQuotations · routes/SharedCompanyRoutes.jsx:234 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:54 |
| `/purchases/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedCompanyRoutes.jsx:236 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedCompanyRoutes.jsx:237 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/purchases/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedCompanyRoutes.jsx:238 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:578 | Auth | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | — |
| `/purchases/supplier-quotations/new` | SupplierQuotationForm · routes/SharedCompanyRoutes.jsx:235 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/purchases/supplier-quotes` | SupplierQuotations · routes/SharedCompanyRoutes.jsx:233 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/purchases/vendors` | VendorManagement · routes/SharedCompanyRoutes.jsx:215 | Auth+VENDORS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/quotation/accept/:token` | QuotationAcceptancePage · routes/AppRoutes.jsx:477 | Public | A0489–A0491, A0495, A0499 | L/-/X | — |
| `/register` | Register · routes/AppRoutes.jsx:472 | Public | A0043, A0045, A0047–A0048, A1002–A1005, A1007–A1009, A1012, A1133, A1170, A1198 | L/-/X | api/common/logout.js:35 |
| `/reports` | InventorySnapshotManagement · routes/SharedInventoryRoutes.jsx:83 | Auth+INVENTORY_REPORTS | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | api/common/interceptors.js:263 |
| `/reports/balance-sheet` | BalanceSheet · routes/SharedAccountsRoutes.jsx:1079 | Auth+REPORTS | A0185–A0190, A0204, A0342, A0344, A0514 | L/E/X | components/module-tabs/tabConfig.js:258 |
| `/reports/bank-ledger` | BankLedger · routes/SharedAccountsRoutes.jsx:1076 | Auth+REPORTS | A0050–A0051, A0054–A0063 | L/E/X | — |
| `/reports/budget-variance` | BudgetVarianceReport · routes/SharedAccountsRoutes.jsx:1073 | Auth+BUDGET_HEADERS | A0081, A0089, A0091–A0100, A0102–A0103, A0106–A0108 | L/E/- | — |
| `/reports/cash-flow` | CashFlow · routes/SharedAccountsRoutes.jsx:1080 | Auth+REPORTS | A0185–A0190, A0346–A0347, A0349 | L/E/X | components/module-tabs/tabConfig.js:269 |
| `/reports/gst` | Navigate · routes/SharedAccountsRoutes.jsx:1081 | Auth+GST_REPORTS | — | -/-/- | — |
| `/reports/gst/export` | ExportReportsPage · routes/SharedAccountsRoutes.jsx:1086 | Auth+GST_REPORTS | A0353 | -/E/X | components/module-tabs/tabConfig.js:467 |
| `/reports/gst/gstr1` | GstReportPage · routes/SharedAccountsRoutes.jsx:1082 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:432 |
| `/reports/gst/gstr2b` | Gstr2bHistoryPage · routes/SharedAccountsRoutes.jsx:1087 | Auth+GST_REPORTS | A0353 | L/E/X | components/module-tabs/tabConfig.js:460 |
| `/reports/gst/gstr3b` | GstReportPage · routes/SharedAccountsRoutes.jsx:1083 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:439 |
| `/reports/gst/hsn-summary` | GstReportPage · routes/SharedAccountsRoutes.jsx:1084 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:446 |
| `/reports/gst/itc` | GstReportPage · routes/SharedAccountsRoutes.jsx:1085 | Auth+GST_REPORTS | A0353 | -/-/- | components/module-tabs/tabConfig.js:453 |
| `/reports/hsn-report` | HsnReport · routes/SharedAccountsRoutes.jsx:1071 | Auth+REPORTS | A0242–A0249 | L/E/- | — |
| `/reports/ledger` | GeneralLedger · routes/SharedAccountsRoutes.jsx:1075 | Auth+REPORTS | A0102–A0103, A0106–A0108, A0206, A0515 | L/E/X | components/module-tabs/tabConfig.js:221 |
| `/reports/ledger/:accountId` | LedgerView · routes/SharedAccountsRoutes.jsx:1077 | Auth+REPORTS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/reports/profit-loss` | ProfitLoss · routes/SharedAccountsRoutes.jsx:1078 | Auth+REPORTS | A0185–A0190, A0208, A0356, A0358, A0516 | L/E/X | components/module-tabs/tabConfig.js:247 |
| `/reports/sac-report` | SacReport · routes/SharedAccountsRoutes.jsx:1074 | Auth+REPORTS | A0242–A0249 | L/E/- | — |
| `/reports/tax-reports` | GstReports · routes/SharedAccountsRoutes.jsx:1072 | Auth+TAX_REPORTS | — | -/-/- | — |
| `/reports/trial-balance` | TrialBalance · routes/SharedAccountsRoutes.jsx:1070 | Auth+REPORTS | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0185–A0190, A0206, A0210, A0360, A0362, A0515, A0517 | L/E/X | components/module-tabs/tabConfig.js:235 |
| `/reset-password` | ResetPassword · routes/AppRoutes.jsx:467 | Public | A1204, A1207–A1210, A1212–A1226 | L/-/X | api/common/logout.js:31 |
| `/reset-password/:token` | ResetPassword · routes/AppRoutes.jsx:468 | Public | A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/rfqs` | RFQs · routes/AppRoutes.jsx:691 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | layouts/OwnerSidebar.jsx:126 |
| `/rfqs` | RFQs · routes/SharedAccountsRoutes.jsx:701 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | layouts/OwnerSidebar.jsx:126 |
| `/rfqs/:id` | RFQDetail · routes/AppRoutes.jsx:693 | Auth+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/rfqs/:id` | RFQDetail · routes/SharedAccountsRoutes.jsx:717 | Auth+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/rfqs/:id/edit` | RFQForm · routes/AppRoutes.jsx:694 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/rfqs/:id/edit` | RFQForm · routes/SharedAccountsRoutes.jsx:725 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/rfqs/new` | RFQForm · routes/AppRoutes.jsx:692 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/rfqs/new` | RFQForm · routes/SharedAccountsRoutes.jsx:709 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/roles` | RoleList · routes/AppRoutes.jsx:742 | Auth+ROLE | A1046–A1056, A1135–A1141, A1149–A1158, A1203–A1204, A1206–A1210, A1212–A1226, A1231–A1241, A1245–A1263, A1315 | L/E/X | layouts/CompanyLayout.jsx:64 |
| `/roles/permissions` | RolePermissionsSettings · routes/AppRoutes.jsx:746 | Auth+ROLE | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1149–A1158, A1315 | L/E/X | — |
| `/sales` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:189 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:115 |
| `/sales-crm` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:190 | Auth | — | -/-/- | layouts/OwnerSidebar.jsx:116 |
| `/sales-crm/accounts` | AccountsPage · routes/SharedCrmRoutes.jsx:73 | Auth+CRM | A0594–A0596, A0598 | L/E/X | layouts/CrmSidebarConfig.js:10 |
| `/sales-crm/accounts/:id` | AccountDetailsPage · routes/SharedCrmRoutes.jsx:81 | Auth+CRM | A0594–A0595, A0597, A0621–A0622, A0624, A0641, A0647, A0652–A0653, A0658, A0662–A0663 | L/E/- | — |
| `/sales-crm/activities` | ActivitiesPage · routes/SharedCrmRoutes.jsx:149 | Auth+CRM | A0599–A0600, A0621, A0641, A0652 | L/E/- | layouts/SidebarNavUtils.js:112 |
| `/sales-crm/analytics` | SalesAnalytics · routes/SharedCrmRoutes.jsx:327 | Auth+ANALYTICS | A0374, A0384 | L/-/- | — |
| `/sales-crm/attribution` | AttributionPage · routes/SharedCrmRoutes.jsx:169 | Auth+CRM | A0614 | L/-/- | layouts/SidebarNavUtils.js:96 |
| `/sales-crm/audit` | AuditLogsPage · routes/SharedCrmRoutes.jsx:301 | Auth+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/sales-crm/automation` | AutomationPage · routes/SharedCrmRoutes.jsx:223 | Auth+CRM | A0604–A0611 | L/E/X | layouts/CrmSidebarConfig.js:16 |
| `/sales-crm/campaigns` | CampaignsPage · routes/SharedCrmRoutes.jsx:159 | Auth+CRM | A0612–A0613 | L/E/- | layouts/SidebarNavUtils.js:92 |
| `/sales-crm/chat` | ChatPage · routes/SharedCrmRoutes.jsx:205 | Auth+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | components/common/NotificationBell.jsx:233 |
| `/sales-crm/chat/:channelId` | ChatPage · routes/SharedCrmRoutes.jsx:213 | Auth+COMMUNICATION_CHAT | A0572–A0590, A1204, A1207–A1210, A1212–A1226 | L/E/X | — |
| `/sales-crm/communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:187 | Auth+CRM | A0617, A0619 | L/E/X | — |
| `/sales-crm/communications` | CommunicationsPage · routes/SharedCrmRoutes.jsx:179 | Auth+CRM | A0617, A0619 | L/E/X | layouts/CrmSidebarConfig.js:15 |
| `/sales-crm/contacts` | ContactsPage · routes/SharedCrmRoutes.jsx:91 | Auth+CRM | A0594–A0595, A0621–A0624 | L/E/X | layouts/CrmSidebarConfig.js:11 |
| `/sales-crm/customer-communication` | CommunicationsPage · routes/SharedCrmRoutes.jsx:195 | Auth+CRM | A0617, A0619 | L/E/X | — |
| `/sales-crm/customers` | CustomerManagement · routes/SharedCrmRoutes.jsx:311 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/sales-crm/customers/:id` | CustomerDetails · routes/SharedCrmRoutes.jsx:319 | Auth+CUSTOMERS | A0131–A0132, A0141–A0147, A0237, A1021 | L/E/X | — |
| `/sales-crm/dashboard` | CrmDashboardPage · routes/SharedCrmRoutes.jsx:45 | Auth+CRM | A0594, A0625, A0641–A0642, A0647–A0648, A0652–A0653, A0658, A0663, A0671, A0675, A0683 | L/E/- | layouts/CrmSidebarConfig.js:8 |
| `/sales-crm/integrations` | IntegrationsPage · routes/SharedCrmRoutes.jsx:233 | Auth+CRM | A0606, A0608, A0626, A0628–A0629, A0631–A0633, A0635, A0637–A0640, A0671, A1231–A1241, A1245–A1263 | L/E/X | layouts/SidebarNavUtils.js:88 |
| `/sales-crm/integrations-campaigns` | Navigate · routes/SharedCrmRoutes.jsx:241 | Auth | — | -/-/- | — |
| `/sales-crm/invoices` | SalesInvoices · routes/SharedCrmRoutes.jsx:275 | Auth+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | components/module-tabs/tabConfig.js:44 |
| `/sales-crm/invoices/:id` | SalesInvoiceDetails · routes/SharedCrmRoutes.jsx:291 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/sales-crm/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedCrmRoutes.jsx:283 | Auth+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/sales-crm/leads` | LeadsPage · routes/SharedCrmRoutes.jsx:55 | Auth+CRM | A0600, A0606, A0621, A0641–A0643, A0646, A0648–A0650, A0652, A0671, A0675, A1204, A1207–A1210, A1212–A1226 | L/E/X | layouts/CrmSidebarConfig.js:9 |
| `/sales-crm/leads/:id` | LeadDetailsPage · routes/SharedCrmRoutes.jsx:63 | Auth+CRM | A0599–A0600, A0606, A0618, A0621, A0641–A0642, A0646–A0652, A0671, A0675, A0683–A0685, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/sales-crm/opportunities` | OpportunitiesPage · routes/SharedCrmRoutes.jsx:101 | Auth+CRM | A0594, A0599, A0641, A0647, A0652–A0658, A0663, A0684–A0685 | L/E/X | layouts/CrmSidebarConfig.js:12 |
| `/sales-crm/orders` | SalesOrders · routes/SharedCrmRoutes.jsx:265 | Auth+SALES_ORDERS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | components/module-tabs/tabConfig.js:30 |
| `/sales-crm/pipelines` | PipelinesPage · routes/SharedCrmRoutes.jsx:111 | Auth+CRM | A0658–A0659, A0661 | L/E/- | components/module-tabs/tabConfig.js:302 |
| `/sales-crm/quotations` | QuotationsPage · routes/SharedCrmRoutes.jsx:121 | Auth+CRM | A0594, A0641, A0647, A0652, A0662–A0663, A0665–A0668 | L/E/X | layouts/CrmSidebarConfig.js:13 |
| `/sales-crm/quotations/:id` | QuotationDetailsPage · routes/SharedCrmRoutes.jsx:129 | Auth+CRM | A0664–A0668 | L/-/X | — |
| `/sales-crm/settings` | CrmSettingsPage · routes/SharedCrmRoutes.jsx:247 | Auth+CRM | A0601–A0603, A0606, A0635–A0637, A0649, A0669–A0678, A0680–A0682 | L/-/X | layouts/CrmSidebarConfig.js:18 |
| `/sales-crm/settings/providers` | GlobalIntegrationProvidersPage · routes/SharedCrmRoutes.jsx:255 | Auth+CRM | A0635–A0637 | L/E/X | features/sales-crm/pages/IntegrationsPage.jsx:599 |
| `/sales-crm/tasks` | TasksPage · routes/SharedCrmRoutes.jsx:139 | Auth+CRM | A0683–A0685 | L/E/X | layouts/CrmSidebarConfig.js:14 |
| `/sales/delivery-challans` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:195 | Auth | — | -/-/- | — |
| `/sales/invoices` | SalesInvoices · routes/SharedAccountsRoutes.jsx:407 | Auth+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | components/module-tabs/tabConfig.js:44 |
| `/sales/invoices` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:194 | Auth | — | -/-/- | components/module-tabs/tabConfig.js:44 |
| `/sales/invoices/:id` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:423 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/sales/invoices/:invoiceId` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:431 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/sales/invoices/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedAccountsRoutes.jsx:415 | Auth+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/sales/orders` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:193 | Auth | — | -/-/- | — |
| `/sales/quotations` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:192 | Auth | — | -/-/- | — |
| `/security/features` | FeatureList · routes/AppRoutes.jsx:748 | Auth+FEATURE | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | components/module-tabs/tabConfig.js:415 |
| `/security/permissions` | PermissionList · routes/AppRoutes.jsx:749 | Auth+PERMISSION | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | — |
| `/security/roles` | RolePermissionsSettings · routes/AppRoutes.jsx:745 | Auth+ROLE | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1149–A1158, A1315 | L/E/X | components/module-tabs/tabConfig.js:422 |
| `/security/users` | Navigate · routes/AppRoutes.jsx:747 | Auth+USER | — | -/-/- | components/settings/settingsNavigation.js:60 |
| `/sessions` | SessionList · routes/AppRoutes.jsx:744 | Auth+SESSION | A1161–A1169 | L/E/X | layouts/OwnerSidebar.jsx:150 |
| `/set-password` | ResetPassword · routes/AppRoutes.jsx:469 | Public | A1204, A1207–A1210, A1212–A1226 | L/-/X | api/common/logout.js:32 |
| `/set-password/:token` | ResetPassword · routes/AppRoutes.jsx:470 | Public | A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/settings` | Navigate · routes/AppRoutes.jsx:753 | Auth | — | -/-/- | layouts/CompanyLayout.jsx:171 |
| `/settings/account` | SalesSettings · routes/AppRoutes.jsx:774 | Auth | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/settings/appearance` | AppearanceSettings · routes/AppRoutes.jsx:764 | Auth | A1074–A1077 | L/-/X | components/settings/settingsConfig.js:73 |
| `/settings/appearance-themes` | Navigate · routes/AppRoutes.jsx:767 | Auth | — | -/-/- | components/settings/settingsNavigation.js:100 |
| `/settings/audit-logs` | AuditLogsSettings · routes/AppRoutes.jsx:762 | Auth | — | -/-/- | components/settings/settingsConfig.js:57 |
| `/settings/audit-logs` | AuditLogsPage · routes/SharedAccountsRoutes.jsx:1104 | Auth+AUDIT_LOGS | A0041, A1058–A1059, A1068–A1072 | L/E/X | components/settings/settingsConfig.js:57 |
| `/settings/crm` | CrmSettingsPage · routes/AppRoutes.jsx:777 | Auth | — | -/-/- | components/settings/settingsNavigation.js:214 |
| `/settings/features` | Navigate · routes/AppRoutes.jsx:771 | Auth | — | -/-/- | — |
| `/settings/general` | GeneralSettings · routes/AppRoutes.jsx:754 | Auth | A0946–A0947 | L/-/X | components/settings/settingsConfig.js:17 |
| `/settings/guide` | UserManualGuidePage · routes/AppRoutes.jsx:765 | Auth | A0993–A1001, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155, A1205 | L/E/X | components/settings/settingsConfig.js:81 |
| `/settings/integrations` | IntegrationsSettings · routes/AppRoutes.jsx:761 | Auth | — | -/-/- | components/settings/settingsConfig.js:49 |
| `/settings/inventory` | InventorySettingsPage · routes/AppRoutes.jsx:775 | Auth | — | -/-/- | components/settings/settingsNavigation.js:168 |
| `/settings/my-account` | Navigate · routes/AppRoutes.jsx:780 | Auth | — | -/-/- | components/settings/settingsNavigation.js:39 |
| `/settings/notifications` | NotificationsSettings · routes/AppRoutes.jsx:760 | Auth | — | -/-/- | components/settings/settingsConfig.js:41 |
| `/settings/organization` | OrganizationSettingsPage · routes/AppRoutes.jsx:778 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | layouts/OwnerSidebar.jsx:162 |
| `/settings/organization/:section` | OrganizationSettingsPage · routes/AppRoutes.jsx:779 | Auth | A0905–A0936, A0963, A0965, A0967, A0972, A0979, A1021–A1022, A1024–A1031, A1038, A1040–A1043, A1046–A1056, A1058–A1059, A1068–A1103, A1105–A1130, A1135–A1141, A1147, A1149–A1158, A1170, A1204, A1207–A1210, A1212–A1226, A1315 | L/-/X | — |
| `/settings/permissions` | Navigate · routes/AppRoutes.jsx:772 | Auth | — | -/-/- | — |
| `/settings/plans` | SubscriptionPlansSettings · routes/AppRoutes.jsx:768 | Auth | A0047, A0968–A0969, A0974–A0975, A0978–A0979, A1006–A1007, A1010, A1033–A1036, A1046–A1059, A1068–A1072, A1133, A1154–A1155, A1171–A1184, A1186–A1197, A1316 | L/E/X | components/settings/settingsConfig.js:33 |
| `/settings/preferences` | PreferencesSettings · routes/AppRoutes.jsx:763 | Auth | — | -/-/- | components/settings/settingsConfig.js:65 |
| `/settings/roles` | Navigate · routes/AppRoutes.jsx:769 | Auth | — | -/-/- | metadata/resourceRegistry.js:1281 |
| `/settings/sales` | SalesSettings · routes/AppRoutes.jsx:773 | Auth | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:137 |
| `/settings/sales` | SalesSettings · routes/SharedAccountsRoutes.jsx:1101 | Auth+FINANCE | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A0527–A0542, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:137 |
| `/settings/security` | SecuritySettings · routes/AppRoutes.jsx:755 | Auth | — | -/-/- | components/module-tabs/tabConfig.js:379 |
| `/settings/security/features` | FeatureList · routes/AppRoutes.jsx:756 | Auth | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | components/module-tabs/tabConfig.js:385 |
| `/settings/security/permissions` | PermissionList · routes/AppRoutes.jsx:757 | Auth | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1154–A1155, A1315 | L/E/X | components/module-tabs/tabConfig.js:391 |
| `/settings/security/roles` | RolePermissionsSettings · routes/AppRoutes.jsx:758 | Auth | A1046–A1056, A1058–A1059, A1068–A1072, A1135–A1141, A1149–A1158, A1315 | L/E/X | components/module-tabs/tabConfig.js:421 |
| `/settings/security/users` | Navigate · routes/AppRoutes.jsx:759 | Auth | — | -/-/- | components/settings/settingsNavigation.js:59 |
| `/settings/tax-compliance` | TaxComplianceSettings · routes/SharedAccountsRoutes.jsx:1102 | Auth+SETTINGS | A0233, A0424–A0427, A0438–A0439, A0444–A0446, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/X | components/settings/settingsNavigation.js:138 |
| `/settings/themes` | Navigate · routes/AppRoutes.jsx:766 | Auth | — | -/-/- | components/settings/settingsNavigation.js:100 |
| `/settings/users` | Navigate · routes/AppRoutes.jsx:770 | Auth | — | -/-/- | metadata/resourceRegistry.js:1213 |
| `/settings/workflow` | WorkflowSettingsPage · routes/AppRoutes.jsx:776 | Auth | — | -/-/- | layouts/OwnerLayout.jsx:120 |
| `/settings/workflow` | ApprovalWorkflow · routes/SharedAccountsRoutes.jsx:1103 | Auth+APPROVALS | A0262 | L/E/- | layouts/OwnerLayout.jsx:120 |
| `/snapshots` | InventorySnapshotManagement · routes/SharedInventoryRoutes.jsx:51 | Auth+INVENTORY_VALUATION | A0755, A0769–A0773, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/snapshots/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:52 | Auth+INVENTORY_VALUATION | A0768, A0825, A1319 | L/E/X | — |
| `/stock` | StockTracking · routes/SharedInventoryRoutes.jsx:58 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/stock-adjustments` | StockAdjustmentManagement · routes/SharedInventoryRoutes.jsx:69 | Auth+STOCK_ADJUSTMENTS | A0755, A0821–A0822, A0824–A0831, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:515 |
| `/stock-adjustments/:id` | StockAdjustmentDetails · routes/SharedInventoryRoutes.jsx:70 | Auth+STOCK_ADJUSTMENTS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0827–A0831, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/stock-movement-lines` | StockMovementLineManagement · routes/SharedInventoryRoutes.jsx:63 | Auth+STOCK_MOVEMENTS | A0755, A0821–A0822, A0824–A0826, A0833–A0837 | L/E/X | — |
| `/stock-movement-lines/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:64 | Auth+STOCK_MOVEMENTS | A0825, A0832, A1319 | L/E/X | — |
| `/stock-movements` | StockMovementManagement · routes/SharedInventoryRoutes.jsx:61 | Auth+STOCK_MOVEMENTS | A0839–A0843 | L/E/X | components/module-tabs/tabConfig.js:522 |
| `/stock-movements/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:62 | Auth+STOCK_MOVEMENTS | A0825, A0838, A1319 | L/E/X | — |
| `/stock-reservations` | StockReservationManagement · routes/SharedInventoryRoutes.jsx:65 | Auth+STOCK_RESERVATIONS | A0755, A0821–A0822, A0824–A0826, A0845–A0851, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:501 |
| `/stock-reservations/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:66 | Auth+STOCK_RESERVATIONS | A0825, A0844, A1319 | L/E/X | — |
| `/stock-transfers` | StockTransferManagement · routes/SharedInventoryRoutes.jsx:67 | Auth+STOCK_TRANSFERS | A0854–A0859, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:508 |
| `/stock-transfers/:id` | StockTransferDetails · routes/SharedInventoryRoutes.jsx:68 | Auth+STOCK_TRANSFERS | A0173, A0221, A0324, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0477, A0485, A0518, A0526, A0854–A0859, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/stocks` | StockTracking · routes/SharedInventoryRoutes.jsx:59 | Auth+STOCK | A0755, A0774–A0778, A0785–A0789, A0791–A0795, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/subscription` | SubscriptionPage · routes/AppRoutes.jsx:732 | Auth | A0047, A0968–A0969, A0974–A0975, A0978–A0979, A1006–A1008, A1010, A1033–A1036, A1057, A1133, A1171–A1184, A1186–A1197, A1316 | L/E/X | layouts/OwnerSidebar.jsx:172 |
| `/super-admin` | CompanyLayout · routes/AppRoutes.jsx:896 | SA | A0001, A0042–A0045, A0047–A0048, A0110, A0967, A1002–A1005, A1007–A1012, A1021, A1024, A1133, A1170, A1198, A1200 | L/E/X | layouts/CompanyLayout.jsx:155 |
| `/super-admin` | Navigate · routes/AppRoutes.jsx:906 | SA | — | -/-/- | layouts/CompanyLayout.jsx:155 |
| `/super-admin/audit-logs` | AuditLogsPage · routes/AppRoutes.jsx:942 | SA | A0041, A1058–A1059, A1068–A1072 | L/E/X | components/common/SearchAccount.jsx:119 |
| `/super-admin/companies` | CompanyList · routes/AppRoutes.jsx:921 | SA | A1021–A1022, A1024–A1031, A1040, A1042–A1043, A1058–A1059, A1068–A1072 | L/E/X | layouts/dynamicSidebarConfig.js:118 |
| `/super-admin/companies/:id` | CompanyDetails · routes/AppRoutes.jsx:922 | SA | A1022, A1024–A1031, A1040–A1043, A1058–A1059, A1068–A1072 | L/E/X | features/company-management/pages/CompanyList.jsx:489 |
| `/super-admin/company-modules` | CompanyModuleManagement · routes/AppRoutes.jsx:923 | SA | A1021–A1022, A1024–A1031, A1040, A1042, A1058–A1059, A1068–A1072 | L/-/X | features/company-management/pages/CompanyModuleDetails.jsx:31 |
| `/super-admin/company-modules/:id` | CompanyModuleDetailsPage · routes/AppRoutes.jsx:924 | SA | A1024–A1025, A1027–A1031 | L/-/X | — |
| `/super-admin/crm-defaults` | GlobalCrmDefaultsPage · routes/AppRoutes.jsx:934 | SA | A0601–A0603, A0649 | L/-/X | layouts/dynamicSidebarConfig.js:167 |
| `/super-admin/crm-integrations` | GlobalIntegrationProvidersPage · routes/AppRoutes.jsx:933 | SA | A0635–A0637 | L/E/X | layouts/dynamicSidebarConfig.js:161 |
| `/super-admin/dashboard` | SuperAdminDashboard · routes/AppRoutes.jsx:907 | SA | A0961–A0962, A1021–A1022, A1024–A1031, A1040, A1042, A1058–A1059, A1068–A1072, A1161–A1169 | L/E/X | layouts/CompanyLayout.jsx:205 |
| `/super-admin/integrations` | GlobalIntegrationProvidersPage · routes/AppRoutes.jsx:936 | SA | A0635–A0637 | L/E/X | — |
| `/super-admin/integrations/providers` | GlobalIntegrationProvidersPage · routes/AppRoutes.jsx:937 | SA | A0635–A0637 | L/E/X | — |
| `/super-admin/module-routes` | ModuleRoutesList · routes/AppRoutes.jsx:932 | SA | A0043, A0045, A0047–A0048, A1002–A1005, A1007–A1009, A1012, A1058–A1059, A1061–A1072, A1133, A1170, A1198 | L/E/X | layouts/dynamicSidebarConfig.js:143 |
| `/super-admin/modules` | ModuleList · routes/AppRoutes.jsx:930 | SA | A1058–A1059, A1068–A1072 | L/E/X | layouts/dynamicSidebarConfig.js:132 |
| `/super-admin/modules/:id` | ModuleDetails · routes/AppRoutes.jsx:931 | SA | A1024, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/super-admin/organizations` | OrganizationList · routes/AppRoutes.jsx:910 | SA | A0962, A0965, A0977 | L/E/X | layouts/dynamicSidebarConfig.js:104 |
| `/super-admin/organizations/:organizationId` | OrganizationDetails · routes/AppRoutes.jsx:915 | SA | A0964–A0970, A0972, A0974–A0979, A1006, A1021, A1033–A1036, A1057–A1059, A1068–A1072, A1171–A1184, A1186–A1197, A1316 | L/-/X | components/common/SearchAccount.jsx:143 |
| `/super-admin/organizations/:organizationId/companies` | CompanyList · routes/AppRoutes.jsx:917 | SA | A1021–A1022, A1024–A1031, A1040, A1042–A1043, A1058–A1059, A1068–A1072 | L/E/X | features/super-admin/pages/OrganizationDetails.jsx:336 |
| `/super-admin/organizations/:organizationId/companies/:id` | CompanyDetails · routes/AppRoutes.jsx:918 | SA | A1022, A1024–A1031, A1040–A1043, A1058–A1059, A1068–A1072 | L/E/X | — |
| `/super-admin/organizations/provision` | ProvisionOrganization · routes/AppRoutes.jsx:911 | SA | A0043, A0045, A0047–A0048, A1002–A1005, A1007–A1009, A1012, A1058–A1059, A1068–A1072, A1133, A1170, A1198 | L/E/X | components/common/SearchAccount.jsx:83 |
| `/super-admin/plans` | SubscriptionPlansSettings · routes/AppRoutes.jsx:940 | SA | A0047, A0968–A0969, A0974–A0975, A0978–A0979, A1006–A1007, A1010, A1033–A1036, A1046–A1059, A1068–A1072, A1133, A1154–A1155, A1171–A1184, A1186–A1197, A1316 | L/E/X | layouts/dynamicSidebarConfig.js:182 |
| `/super-admin/profile` | ProfilePage · routes/AppRoutes.jsx:945 | SA | A0047, A1004, A1007, A1010, A1046–A1056, A1058–A1059, A1068–A1072, A1154–A1155 | L/E/- | layouts/CompanyLayout.jsx:645 |
| `/super-admin/reports` | FinancialReports · routes/AppRoutes.jsx:939 | SA | — | -/-/- | — |
| `/super-admin/role-templates` | PlatformRoleTemplatesPage · routes/AppRoutes.jsx:914 | SA | A0980–A0986 | L/E/X | layouts/dynamicSidebarConfig.js:155 |
| `/super-admin/roles` | RoleList · routes/AppRoutes.jsx:929 | SA | A1046–A1056, A1135–A1141, A1149–A1158, A1203–A1204, A1206–A1210, A1212–A1226, A1231–A1241, A1245–A1263, A1315 | L/E/X | components/common/SearchAccount.jsx:110 |
| `/super-admin/settings` | SuperAdminSettingsPage · routes/AppRoutes.jsx:943 | SA | — | -/-/- | layouts/CompanyLayout.jsx:168 |
| `/super-admin/settings/*` | SuperAdminSettingsPage · routes/AppRoutes.jsx:944 | SA | — | -/-/- | — |
| `/super-admin/system-logs` | SystemLogsPage · routes/AppRoutes.jsx:941 | SA | — | -/E/X | layouts/dynamicSidebarConfig.js:196 |
| `/super-admin/user-manual` | PlatformUserManualPage · routes/AppRoutes.jsx:935 | SA | A0993–A1001, A1205 | L/E/X | layouts/dynamicSidebarConfig.js:173 |
| `/super-admin/users` | UserList · routes/AppRoutes.jsx:927 | SA | A0905, A0916–A0917, A0922–A0932, A1021–A1022, A1024–A1031, A1038, A1040–A1042, A1073, A1086, A1090, A1097–A1100, A1110–A1111, A1116–A1126, A1149–A1153, A1156–A1158, A1204, A1207–A1210, A1212–A1226 | L/E/X | components/module-tabs/tabConfig.js:401 |
| `/super-admin/users/:id` | UserDetails · routes/AppRoutes.jsx:928 | SA | A0905, A0916–A0917, A0922–A0932, A1024–A1025, A1027–A1031, A1046–A1056, A1073, A1097, A1110–A1111, A1116–A1126, A1135–A1141, A1149–A1158, A1161–A1169, A1204, A1207–A1210, A1212–A1226, A1315 | L/E/X | — |
| `/super-admin/workflow-templates` | PlatformWorkflowTemplatesPage · routes/AppRoutes.jsx:912 | SA | A1132, A1231–A1241, A1245–A1265, A1268–A1269, A1271–A1272, A1278–A1296 | L/E/X | layouts/dynamicSidebarConfig.js:149 |
| `/super-admin/workflow-templates/:templateId` | AutomationEditorPage · routes/AppRoutes.jsx:913 | SA | A1231–A1241, A1245–A1263 | L/E/X | features/super-admin/components/DefaultAutomationTemplatesPanel.jsx:258 |
| `/supplier-quotations` | SupplierQuotations · routes/AppRoutes.jsx:697 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/OwnerSidebar.jsx:127 |
| `/supplier-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:749 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/OwnerSidebar.jsx:127 |
| `/supplier-quotations/:id` | SupplierQuotationDetail · routes/AppRoutes.jsx:699 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedAccountsRoutes.jsx:765 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/AppRoutes.jsx:700 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:773 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/AppRoutes.jsx:701 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedAccountsRoutes.jsx:781 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:546 | Auth | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | — |
| `/supplier-quotations/new` | SupplierQuotationForm · routes/AppRoutes.jsx:698 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/supplier-quotations/new` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:757 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/supplier-quotes` | SupplierQuotations · routes/AppRoutes.jsx:695 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:50 |
| `/supplier-quotes` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:733 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | layouts/SidebarNavUtils.js:50 |
| `/tax/gst-master` | GstMaster · routes/SharedAccountsRoutes.jsx:1091 | Auth+GST_MASTER | A0232–A0234, A0236–A0239, A0241 | -/-/- | — |
| `/tax/gst-registrations` | GstRegistrations · routes/SharedAccountsRoutes.jsx:1094 | Auth+GST_MASTER | A0232–A0234, A0236–A0237 | L/E/X | — |
| `/tax/gst-registrations/:id` | GstRegistrationsDetails · routes/SharedAccountsRoutes.jsx:1095 | Auth+GST_MASTER | A0235 | L/E/X | — |
| `/tax/gst-state-master` | GstStateMaster · routes/SharedAccountsRoutes.jsx:1092 | Auth+GST_MASTER | A0237–A0239, A0241 | L/E/X | — |
| `/tax/gst-state-master/:id` | GstStateMasterDetails · routes/SharedAccountsRoutes.jsx:1093 | Auth+GST_MASTER | A0240 | L/E/X | — |
| `/terms-of-service` | TermsOfServicePage · routes/AppRoutes.jsx:449 | Public | — | -/-/- | pages/public/DataDeletionPage.jsx:50 |
| `/transactions/ap-payments` | ApPayments · routes/SharedAccountsRoutes.jsx:1042 | Auth+AP_PAYMENTS | A0028–A0029, A0031–A0034, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288, A0295, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/ap-payments/:id` | ApPaymentDetails · routes/SharedAccountsRoutes.jsx:1050 | Auth+AP_PAYMENTS | A0028–A0029, A0031–A0034, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288, A0295, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/bank-reconciliation` | BankReconciliation · routes/SharedAccountsRoutes.jsx:1059 | Auth+BANK_TRANSACTIONS | A0050, A0064–A0066, A0068–A0069, A0071–A0079 | L/E/X | — |
| `/transactions/banking` | BankTransactions · routes/SharedAccountsRoutes.jsx:1025 | Auth+BANK_TRANSACTIONS | A0050–A0051, A0054–A0069, A0071–A0079 | L/E/X | — |
| `/transactions/banking/:id` | BankTransactionDetails · routes/SharedAccountsRoutes.jsx:1033 | Auth+BANK_TRANSACTIONS | A0050, A0064–A0066, A0068–A0069, A0071–A0079 | L/-/X | — |
| `/transactions/credit-notes` | CreditNotes · routes/SharedAccountsRoutes.jsx:993 | Auth+CREDIT_NOTES | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0118–A0119, A0121–A0129, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0527, A0531, A0535, A0755, A0821–A0822, A0824–A0826, A1021, A1317–A1318 | L/E/X | components/module-tabs/tabConfig.js:197 |
| `/transactions/credit-notes/:id` | CreditNoteDetails · routes/SharedAccountsRoutes.jsx:1001 | Auth+CREDIT_NOTES | A0118–A0119, A0121–A0129 | L/E/X | — |
| `/transactions/debit-notes` | DebitNotes · routes/SharedAccountsRoutes.jsx:1009 | Auth+DEBIT_NOTES | A0005–A0006, A0008–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0160–A0161, A0164–A0172, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | components/module-tabs/tabConfig.js:209 |
| `/transactions/debit-notes/:id` | DebitNoteDetails · routes/SharedAccountsRoutes.jsx:1017 | Auth+DEBIT_NOTES | A0160–A0161, A0164–A0172 | L/E/X | — |
| `/transactions/delivery-challans` | DeliveryChallansPage · routes/SharedAccountsRoutes.jsx:383 | Auth+QUOTATIONS | A0131, A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428–A0429, A0431–A0437, A0477, A0485, A0518–A0519, A0526, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/transactions/expense-reports` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:878 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:156 |
| `/transactions/expense-requests` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:862 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | layouts/SidebarNavItem.jsx:56 |
| `/transactions/expenses` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:846 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | layouts/SidebarNavItem.jsx:32 |
| `/transactions/expenses/:tab` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:854 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | — |
| `/transactions/goods-receipts` | GoodsReceipts · routes/SharedAccountsRoutes.jsx:617 | Auth+GOODS_RECEIPTS | A0219, A0224–A0225, A0255, A0872 | L/E/X | components/module-tabs/tabConfig.js:89 |
| `/transactions/journal` | JournalEntries · routes/SharedAccountsRoutes.jsx:908 | Auth+GL_JOURNALS | A0019, A0021, A0023–A0027, A0102–A0103, A0106–A0108, A0185–A0190, A0202–A0218 | L/E/X | components/module-tabs/tabConfig.js:173 |
| `/transactions/journal-entries` | Navigate · routes/SharedAccountsRoutes.jsx:905 | Auth | — | -/-/- | — |
| `/transactions/journal-lines` | JournalLines · routes/SharedAccountsRoutes.jsx:924 | Auth+GL_JOURNALS | A0102–A0103, A0106–A0108, A0193–A0201, A0203, A0212, A0214 | L/E/X | components/module-tabs/tabConfig.js:185 |
| `/transactions/journal-lines/:id` | JournalLineDetails · routes/SharedAccountsRoutes.jsx:932 | Auth+GL_JOURNALS | A0101, A0193–A0201, A0203, A0212, A0214 | L/E/X | — |
| `/transactions/journal-lines/account/:accountId` | JournalLinesByAccount · routes/SharedAccountsRoutes.jsx:948 | Auth+GL_JOURNALS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/transactions/journal-lines/journal/:journalId` | JournalLinesByJournal · routes/SharedAccountsRoutes.jsx:940 | Auth+GL_JOURNALS | A0193–A0201, A0203, A0212, A0214 | L/E/- | — |
| `/transactions/journal/:id` | JournalEntryDetails · routes/SharedAccountsRoutes.jsx:916 | Auth+GL_JOURNALS | A0020, A0102–A0103, A0106–A0108, A0185, A0202–A0218 | L/E/X | — |
| `/transactions/journals` | Navigate · routes/SharedAccountsRoutes.jsx:906 | Auth | — | -/-/- | — |
| `/transactions/payment-vouchers` | Navigate · routes/SharedAccountsRoutes.jsx:973 | Auth | — | -/-/- | — |
| `/transactions/payments` | APPayments · routes/SharedAccountsRoutes.jsx:625 | Auth+PAYMENT_VOUCHERS | A0288–A0289, A0294, A0296, A0299, A0301, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/module-tabs/tabConfig.js:103 |
| `/transactions/payments` | PaymentVouchers · routes/SharedAccountsRoutes.jsx:957 | Auth+PAYMENT_VOUCHERS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | components/module-tabs/tabConfig.js:103 |
| `/transactions/payments/:id` | PaymentVoucherDetails · routes/SharedAccountsRoutes.jsx:965 | Auth+PAYMENT_VOUCHERS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/transactions/proforma-invoices` | ProformaInvoicesPage · routes/SharedAccountsRoutes.jsx:351 | Auth+QUOTATIONS | A0050–A0051, A0054–A0063, A0102, A0131, A0142, A0226, A0233, A0237, A0242, A0326, A0416, A0475–A0477, A0479–A0484, A0487, A0493–A0494, A0496, A0500, A0520, A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942 | L/E/X | — |
| `/transactions/proforma-invoices/:id` | ProformaInvoiceDetails · routes/SharedAccountsRoutes.jsx:359 | Auth+QUOTATIONS | A0050, A0102, A0131, A0142, A0173, A0221, A0226, A0233, A0237, A0242, A0324, A0409–A0411, A0414–A0417, A0428, A0431, A0437, A0476–A0477, A0480–A0485, A0487, A0493–A0494, A0496, A0500, A0518, A0520, A0526–A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942, A1298, A1300–A1301, A1305, A1308 | L/-/X | — |
| `/transactions/purchase` | APInvoices · routes/SharedAccountsRoutes.jsx:633 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | components/module-tabs/tabConfig.js:96 |
| `/transactions/purchase-invoices` | APInvoices · routes/SharedAccountsRoutes.jsx:641 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0102–A0103, A0106–A0108, A0119, A0161, A0219, A0237, A0242–A0249, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | components/module-tabs/tabConfig.js:96 |
| `/transactions/purchase-invoices/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:657 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/transactions/purchase-orders` | PurchaseOrders · routes/SharedAccountsRoutes.jsx:593 | Auth+PURCHASE_ORDERS | A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0221, A0303–A0323, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | components/module-tabs/tabConfig.js:82 |
| `/transactions/purchase-orders/:id` | PurchaseOrderDetails · routes/SharedAccountsRoutes.jsx:609 | Auth+PURCHASE_ORDERS | A0221, A0305–A0306, A0310–A0323, A0363–A0370, A0418–A0423, A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/transactions/purchase-orders/new` | PurchaseOrderCreate · routes/SharedAccountsRoutes.jsx:601 | Auth+PURCHASE_ORDERS | A0237, A0304, A0307, A0544, A0821, A0872 | L/E/X | — |
| `/transactions/purchase-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:537 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/module-tabs/tabConfig.js:75 |
| `/transactions/purchase-requisitions` | PurchaseRequests · routes/SharedAccountsRoutes.jsx:473 | Auth+PURCHASE_REQUISITIONS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/module-tabs/tabConfig.js:61 |
| `/transactions/purchase-requisitions/:id` | PurchaseRequisitionDetail · routes/SharedAccountsRoutes.jsx:489 | Auth+PURCHASE_REQUISITIONS | A0316–A0323 | L/E/X | — |
| `/transactions/purchase-requisitions/:id/edit` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:497 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/transactions/purchase-requisitions/new` | PurchaseRequisitionStandalone · routes/AppRoutes.jsx:504 | Auth | A0102, A0316–A0323, A0755, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | -/-/- | — |
| `/transactions/purchase-requisitions/new` | PurchaseRequisitionForm · routes/SharedAccountsRoutes.jsx:481 | Auth+PURCHASE_REQUISITIONS | A0102, A0316–A0323, A0755, A0797–A0801, A0821–A0822, A0824–A0826, A0861–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/transactions/purchase/:id` | APInvoiceDetails · routes/SharedAccountsRoutes.jsx:649 | Auth+PURCHASE_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0219, A0237, A0243, A0251–A0252, A0254, A0256–A0261, A0264–A0266, A0268–A0271, A0273, A0276–A0278, A0280, A0282–A0286, A0288–A0289, A0294–A0303, A0544–A0545, A0547–A0554, A0556–A0563, A0755, A0821–A0822, A0824–A0826, A0866, A0872 | L/E/X | — |
| `/transactions/quotations` | QuotationsPage · routes/SharedAccountsRoutes.jsx:343 | Auth+QUOTATIONS | A0050, A0102, A0131, A0142, A0226, A0233, A0237, A0242, A0374, A0385, A0416, A0475, A0477, A0486–A0487, A0492–A0497, A0499–A0501, A0519, A0521, A0527, A0531, A0535, A0539, A0755, A0821–A0822, A0824–A0826, A0942 | L/E/X | — |
| `/transactions/quotations/:id` | QuotationDetails · routes/SharedAccountsRoutes.jsx:391 | Auth+QUOTATIONS | A0050, A0102, A0173, A0221, A0324, A0409–A0411, A0414–A0417, A0428, A0431, A0437, A0477, A0485, A0493, A0495–A0497, A0499–A0500, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/transactions/receipt-vouchers` | Navigate · routes/SharedAccountsRoutes.jsx:976 | Auth | — | -/-/- | — |
| `/transactions/receipts` | ReceiptVouchers · routes/SharedAccountsRoutes.jsx:977 | Auth+RECEIPTS | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0243, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | — |
| `/transactions/receipts/:id` | ReceiptVoucherDetails · routes/SharedAccountsRoutes.jsx:985 | Auth+RECEIPTS | A0218, A0325–A0335, A0430 | L/E/X | — |
| `/transactions/reimbursements` | ExpenseTracking · routes/SharedAccountsRoutes.jsx:870 | Auth+EXPENSES | A0047, A0102–A0103, A0106–A0108, A0174–A0180, A0447–A0461, A0463, A0465–A0473, A0504–A0513, A0689–A0690, A0693, A1204, A1207–A1210, A1212–A1226 | L/-/X | components/module-tabs/tabConfig.js:143 |
| `/transactions/rfqs` | RFQs · routes/SharedAccountsRoutes.jsx:505 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | components/module-tabs/tabConfig.js:68 |
| `/transactions/rfqs/:id` | RFQDetail · routes/SharedAccountsRoutes.jsx:521 | Auth+PURCHASE_ORDERS | A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/rfqs/:id/edit` | RFQForm · routes/SharedAccountsRoutes.jsx:529 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/rfqs/new` | RFQForm · routes/SharedAccountsRoutes.jsx:513 | Auth+PURCHASE_ORDERS | A0316–A0323, A0363–A0370, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/sales` | SalesInvoices · routes/SharedAccountsRoutes.jsx:327 | Auth+SALES_INVOICES | A0012–A0013, A0015–A0018, A0050–A0051, A0054–A0063, A0102–A0103, A0106–A0108, A0131–A0132, A0141–A0147, A0226, A0233, A0237, A0242–A0249, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396–A0399, A0401, A0403–A0408, A0430–A0432, A0435–A0436, A0441, A0443, A0445, A0474, A0527, A0531, A0535, A0564, A0755, A0821–A0822, A0824–A0826, A0866–A0870, A0872–A0873, A0875–A0877, A1021, A1317–A1318 | L/E/X | — |
| `/transactions/sales-invoices` | Navigate · routes/SharedAccountsRoutes.jsx:975 | Auth | — | -/-/- | — |
| `/transactions/sales-orders` | SalesOrdersPage · routes/SharedAccountsRoutes.jsx:367 | Auth+QUOTATIONS | A0131, A0325–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0430–A0432, A0435–A0436, A0496, A0519, A0523–A0525, A0531, A0535, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A0942 | L/E/X | — |
| `/transactions/sales-orders/:id` | SalesOrderDetails · routes/SharedAccountsRoutes.jsx:375 | Auth+QUOTATIONS | A0173, A0221, A0324–A0335, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0430–A0432, A0435–A0437, A0477, A0485, A0496, A0518, A0526, A0564, A0755, A0866–A0870, A0872–A0873, A0875–A0877, A1298, A1300–A1301, A1305, A1308 | L/-/X | — |
| `/transactions/sales/:id` | SalesInvoiceDetails · routes/SharedAccountsRoutes.jsx:399 | Auth+SALES_INVOICES | A0173, A0221, A0324, A0374–A0375, A0377–A0385, A0387–A0390, A0392, A0394, A0396, A0398–A0399, A0401, A0403, A0409–A0411, A0414–A0415, A0417, A0428, A0431, A0437, A0440–A0443, A0445, A0477, A0485, A0518, A0526, A1298, A1300–A1301, A1305, A1308 | L/E/X | — |
| `/transactions/sales/create-from-order/:salesOrderId` | InvoicePreviewPage · routes/SharedAccountsRoutes.jsx:335 | Auth+SALES_INVOICES | A0519, A0525, A0564 | L/-/X | — |
| `/transactions/supplier-quotations` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:553 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/common/PurchaseNavigation.jsx:65 |
| `/transactions/supplier-quotations/:id` | SupplierQuotationDetail · routes/SharedAccountsRoutes.jsx:569 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/supplier-quotations/:id/edit` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:577 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/transactions/supplier-quotations/compare/:rfqId` | QuotationComparison · routes/SharedAccountsRoutes.jsx:585 | Auth+PURCHASE_ORDERS | A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | — |
| `/transactions/supplier-quotations/new` | SupplierQuotationStandalone · routes/AppRoutes.jsx:570 | Auth | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | -/-/- | — |
| `/transactions/supplier-quotations/new` | SupplierQuotationForm · routes/SharedAccountsRoutes.jsx:561 | Auth+PURCHASE_ORDERS | A0242–A0249, A0305, A0363–A0370, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563, A0755, A0821–A0822, A0824–A0826 | L/E/X | — |
| `/transactions/supplier-quotes` | SupplierQuotations · routes/SharedAccountsRoutes.jsx:545 | Auth+PURCHASE_ORDERS | A0305, A0418–A0423, A0544–A0545, A0547–A0554, A0556–A0559, A0561–A0563 | L/E/X | components/module-tabs/tabConfig.js:75 |
| `/try-free` | TrialSignupPage · routes/AppRoutes.jsx:447 | Public | A1015–A1019 | -/E/X | layouts/AuthLayout.jsx:147 |
| `/unit-of-measures` | UnitOfMeasureManagement · routes/SharedInventoryRoutes.jsx:41 | Auth+PRODUCT_UOMS | A0861–A0865 | L/E/X | — |
| `/unit-of-measures/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:42 | Auth+PRODUCT_UOMS | A0825, A0860, A1319 | L/E/X | — |
| `/users` | UserList · routes/AppRoutes.jsx:740 | Auth+USER | A0905, A0916–A0917, A0922–A0932, A1021–A1022, A1024–A1031, A1038, A1040–A1042, A1073, A1086, A1090, A1097–A1100, A1110–A1111, A1116–A1126, A1149–A1153, A1156–A1158, A1204, A1207–A1210, A1212–A1226 | L/E/X | layouts/CompanyLayout.jsx:63 |
| `/users/:id` | UserDetails · routes/AppRoutes.jsx:741 | Auth+USER | A0905, A0916–A0917, A0922–A0932, A1024–A1025, A1027–A1031, A1046–A1056, A1073, A1097, A1110–A1111, A1116–A1126, A1135–A1141, A1149–A1158, A1161–A1169, A1204, A1207–A1210, A1212–A1226, A1315 | L/E/X | — |
| `/valuations` | InventoryValuationManagement · routes/SharedInventoryRoutes.jsx:53 | Auth+INVENTORY_VALUATION | A0755, A0780–A0784, A0821–A0822, A0824–A0826, A0839–A0843, A0866–A0870, A0872–A0873, A0875–A0877 | L/E/- | — |
| `/valuations/:id` | GenericEntityDetails · routes/SharedInventoryRoutes.jsx:54 | Auth+INVENTORY_VALUATION | A0779, A0825, A1319 | L/E/X | — |
| `/vendors` | Navigate · routes/SharedAccountsRoutes.jsx:159 | Auth | — | -/-/- | — |
| `/verify-email` | VerifyEmail · routes/AppRoutes.jsx:471 | Public | A1204, A1207–A1210, A1212–A1226 | L/-/X | api/common/logout.js:34 |
| `/warehouse` | WarehouseManagement · routes/SharedInventoryRoutes.jsx:44 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/warehouse-locations` | WarehouseLocationManagementPage · routes/SharedInventoryRoutes.jsx:46 | Auth+WAREHOUSE_LOCATIONS | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/warehouse/:id` | WarehouseDetails · routes/SharedInventoryRoutes.jsx:45 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/-/X | — |
| `/warehouses` | WarehouseManagement · routes/SharedInventoryRoutes.jsx:43 | Auth+WAREHOUSES | A0866–A0870, A0872–A0873, A0875–A0877 | L/E/X | — |
| `/workflow` | Navigate · routes/AppRoutes.jsx:716 | Auth | — | -/-/- | layouts/OwnerLayout.jsx:124 |
| `/workflow` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:260 | Auth | — | -/-/- | layouts/OwnerLayout.jsx:124 |
| `/workflow/approvals` | Navigate · routes/AppRoutes.jsx:717 | Auth | — | -/-/- | — |
| `/workflow/approvals` | CompanyRedirect · routes/SharedCompanyRoutes.jsx:261 | Auth | — | -/-/- | — |
| `/workflows` | WorkflowManagementPage · routes/AppRoutes.jsx:712 | Auth+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1131–A1132, A1149–A1153, A1156–A1158, A1243–A1244, A1264–A1272, A1278–A1311 | L/E/X | layouts/OwnerLayout.jsx:123 |
| `/workflows` | WorkflowManagementPage · routes/SharedCompanyRoutes.jsx:256 | Auth+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1131–A1132, A1149–A1153, A1156–A1158, A1243–A1244, A1264–A1272, A1278–A1311 | L/E/X | layouts/OwnerLayout.jsx:123 |
| `/workflows/approvals` | ApprovalRequestsPage · routes/AppRoutes.jsx:713 | Auth+APPROVAL_REQUESTS | A1297–A1301 | L/E/X | layouts/SidebarNavItem.jsx:33 |
| `/workflows/approvals` | ApprovalRequestsPage · routes/SharedCompanyRoutes.jsx:257 | Auth+WORKFLOW | A1297–A1301 | L/E/X | layouts/SidebarNavItem.jsx:33 |
| `/workflows/document/:documentType/:documentId` | DynamicWorkflowPage · routes/AppRoutes.jsx:715 | Auth+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1132, A1242–A1244, A1264–A1272, A1280, A1285, A1297–A1311 | L/-/X | — |
| `/workflows/document/:documentType/:documentId` | DynamicWorkflowPage · routes/SharedCompanyRoutes.jsx:259 | Auth+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1132, A1242–A1244, A1264–A1272, A1280, A1285, A1297–A1311 | L/-/X | — |
| `/workflows/transactions/:transactionId` | DynamicWorkflowPage · routes/AppRoutes.jsx:714 | Auth+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1132, A1242–A1244, A1264–A1272, A1280, A1285, A1297–A1311 | L/-/X | — |
| `/workflows/transactions/:transactionId` | DynamicWorkflowPage · routes/SharedCompanyRoutes.jsx:258 | Auth+WORKFLOW | A0035–A0041, A0124–A0129, A0167–A0172, A0181–A0184, A0297–A0302, A0330–A0340, A0390, A0392, A0394, A0396, A0399, A0401, A1132, A1242–A1244, A1264–A1272, A1280, A1285, A1297–A1311 | L/-/X | — |
| `/workspace` | WorkspaceLandingRedirect · routes/AppRoutes.jsx:625 | Auth | A1005, A1010 | L/E/- | utils/moduleAccess.js:311 |

## Page and layout source index

| Implementation | Source |
| --- | --- |
| PurchaseModuleLayout | components/common/PurchaseModuleLayout.jsx:1 · indirect or unmapped |
| ModalLayout | components/layout/ModalLayout.jsx:1 · indirect or unmapped |
| SettingsLayout | components/settings/shared/SettingsLayout.jsx:1 · indirect or unmapped |
| AccountDashboard | features/account/pages/AccountDashboard.jsx:1 |
| BankAccountsManagement | features/account/pages/BankAccountsManagement.jsx:1 |
| BankTransactionsManagement | features/account/pages/BankTransactionsManagement.jsx:1 |
| CustomerDetails | features/account/pages/CustomerDetails.jsx:1 |
| CustomerManagement | features/account/pages/CustomerManagement.jsx:1 |
| ExpenseCategoriesManagement | features/account/pages/ExpenseCategoriesManagement.jsx:1 |
| ExpenseCategoryDetails | features/account/pages/ExpenseCategoryDetails.jsx:1 |
| VendorDetails | features/account/pages/VendorDetails.jsx:1 |
| VendorManagement | features/account/pages/VendorManagement.jsx:1 |
| AdminDashboard | features/admin/pages/AdminDashboard.jsx:1 |
| SystemLogsPage | features/admin/pages/SystemLogsPage.jsx:1 |
| AuditLogsPage | features/audit/pages/AuditLogsPage.jsx:1 |
| AdminLogin | features/auth/pages/AdminLogin.jsx:1 |
| AuthCallback | features/auth/pages/AuthCallback.jsx:1 |
| ForgotPassword | features/auth/pages/ForgotPassword.jsx:1 |
| Login | features/auth/pages/Login.jsx:1 |
| ModuleSelection | features/auth/pages/ModuleSelection.jsx:1 · indirect or unmapped |
| Register | features/auth/pages/Register.jsx:1 |
| ResetPassword | features/auth/pages/ResetPassword.jsx:1 |
| VerifyEmail | features/auth/pages/VerifyEmail.jsx:1 |
| AutomationEditorPage | features/automation-builder/pages/AutomationEditorPage.jsx:1 |
| AutomationExecutionDetailPage | features/automation-builder/pages/AutomationExecutionDetailPage.jsx:1 |
| AutomationExecutionsPage | features/automation-builder/pages/AutomationExecutionsPage.jsx:1 |
| AutomationListPage | features/automation-builder/pages/AutomationListPage.jsx:1 |
| ChatPage | features/chat/pages/ChatPage.jsx:1 |
| CompanyDashboard | features/company-management/pages/CompanyDashboard.jsx:1 |
| CompanyDetails | features/company-management/pages/CompanyDetails.jsx:1 |
| CompanyList | features/company-management/pages/CompanyList.jsx:1 |
| CompanyModuleDetails | features/company-management/pages/CompanyModuleDetails.jsx:1 |
| CompanyModuleManagement | features/company-management/pages/CompanyModuleManagement.jsx:1 |
| CompanyModules | features/company-management/pages/CompanyModules.jsx:1 |
| CompanySelect | features/company-management/pages/CompanySelect.jsx:1 |
| CommonWorkspaceView | features/dashboard/pages/CommonWorkspaceView.jsx:1 · indirect or unmapped |
| Dashboard | features/dashboard/pages/Dashboard.jsx:1 |
| OwnerDashboard | features/dashboard/pages/OwnerDashboard.jsx:1 |
| SuperAdminDashboard | features/dashboard/pages/SuperAdminDashboard.jsx:1 |
| AccountCategories | features/finance/pages/AccountCategories.jsx:1 |
| AccountCategoryDetails | features/finance/pages/AccountCategoryDetails.jsx:1 |
| AccountGroupDetails | features/finance/pages/AccountGroupDetails.jsx:1 |
| AccountGroups | features/finance/pages/AccountGroups.jsx:1 |
| AccountingPeriodDetails | features/finance/pages/AccountingPeriodDetails.jsx:1 |
| AccountingPeriods | features/finance/pages/AccountingPeriods.jsx:1 |
| AccountsPayable | features/finance/pages/AccountsPayable.jsx:1 · indirect or unmapped |
| ApPaymentDetails | features/finance/pages/ApPaymentDetails.jsx:1 |
| ApPayments | features/finance/pages/ApPayments.jsx:1 |
| BalanceSheet | features/finance/pages/BalanceSheet.jsx:1 |
| BankAccountDetails | features/finance/pages/BankAccountDetails.jsx:1 |
| BankAccounts | features/finance/pages/BankAccounts.jsx:1 · indirect or unmapped |
| BankLedger | features/finance/pages/BankLedger.jsx:1 |
| BankReconciliation | features/finance/pages/BankReconciliation.jsx:1 |
| BankTransactionDetails | features/finance/pages/BankTransactionDetails.jsx:1 |
| BankTransactions | features/finance/pages/BankTransactions.jsx:1 · indirect or unmapped |
| BudgetHeaderDetails | features/finance/pages/BudgetHeaderDetails.jsx:1 |
| BudgetHeaders | features/finance/pages/BudgetHeaders.jsx:1 |
| BudgetLineDetails | features/finance/pages/BudgetLineDetails.jsx:1 |
| BudgetLines | features/finance/pages/BudgetLines.jsx:1 |
| BudgetManagement | features/finance/pages/BudgetManagement.jsx:1 |
| BudgetVarianceReport | features/finance/pages/BudgetVarianceReport.jsx:1 |
| CashFlow | features/finance/pages/CashFlow.jsx:1 |
| ChartOfAccounts | features/finance/pages/ChartOfAccounts.jsx:1 |
| CreditNoteDetails | features/finance/pages/CreditNoteDetails.jsx:1 |
| CreditNotes | features/finance/pages/CreditNotes.jsx:1 |
| DebitNoteDetails | features/finance/pages/DebitNoteDetails.jsx:1 |
| DebitNotes | features/finance/pages/DebitNotes.jsx:1 |
| ExpenseTracking | features/finance/pages/ExpenseTracking.jsx:1 |
| FinanceDashboard | features/finance/pages/FinanceDashboard.jsx:1 · indirect or unmapped |
| FinancialReports | features/finance/pages/FinancialReports.jsx:1 |
| FiscalYearDetails | features/finance/pages/FiscalYearDetails.jsx:1 |
| FiscalYears | features/finance/pages/FiscalYears.jsx:1 |
| GeneralLedger | features/finance/pages/GeneralLedger.jsx:1 |
| GstMaster | features/finance/pages/GstMaster.jsx:1 |
| GstRegistrations | features/finance/pages/GstRegistrations.jsx:1 |
| GstRegistrationsDetails | features/finance/pages/GstRegistrationsDetails.jsx:1 |
| GstSlabDetails | features/finance/pages/GstSlabDetails.jsx:1 |
| GstSlabs | features/finance/pages/GstSlabs.jsx:1 |
| GstStateMaster | features/finance/pages/GstStateMaster.jsx:1 |
| GstStateMasterDetails | features/finance/pages/GstStateMasterDetails.jsx:1 |
| HsnReport | features/finance/pages/HsnReport.jsx:1 |
| HsnSac | features/finance/pages/HsnSac.jsx:1 |
| HsnSacDetails | features/finance/pages/HsnSacDetails.jsx:1 |
| JournalEntries | features/finance/pages/JournalEntries.jsx:1 |
| JournalEntryDetails | features/finance/pages/JournalEntryDetails.jsx:1 |
| JournalLineDetails | features/finance/pages/JournalLineDetails.jsx:1 |
| JournalLines | features/finance/pages/JournalLines.jsx:1 |
| JournalLinesByAccount | features/finance/pages/JournalLinesByAccount.jsx:1 |
| JournalLinesByJournal | features/finance/pages/JournalLinesByJournal.jsx:1 |
| LedgerDetails | features/finance/pages/LedgerDetails.jsx:1 |
| LedgerView | features/finance/pages/LedgerView.jsx:1 |
| ProfitLoss | features/finance/pages/ProfitLoss.jsx:1 |
| ReceiptVoucherDetails | features/finance/pages/ReceiptVoucherDetails.jsx:1 |
| ReceiptVouchers | features/finance/pages/ReceiptVouchers.jsx:1 |
| SacReport | features/finance/pages/SacReport.jsx:1 |
| SalesSettings | features/finance/pages/SalesSettings.jsx:1 |
| TaxComplianceSettings | features/finance/pages/TaxComplianceSettings.jsx:1 |
| TrialBalance | features/finance/pages/TrialBalance.jsx:1 |
| ExportReportsPage | features/gst-reports/pages/ExportReportsPage.jsx:1 |
| GstReportPage | features/gst-reports/pages/GstReportPage.jsx:1 |
| Gstr1Page | features/gst-reports/pages/Gstr1Page.jsx:1 · indirect or unmapped |
| Gstr2bHistoryPage | features/gst-reports/pages/Gstr2bHistoryPage.jsx:1 |
| Gstr3bPage | features/gst-reports/pages/Gstr3bPage.jsx:1 · indirect or unmapped |
| HsnSummaryPage | features/gst-reports/pages/HsnSummaryPage.jsx:1 · indirect or unmapped |
| ItcPage | features/gst-reports/pages/ItcPage.jsx:1 · indirect or unmapped |
| AttendancePage | features/hr/pages/AttendancePage.jsx:1 |
| EmployeeList | features/hr/pages/EmployeeList.jsx:1 |
| EmployeeProfile | features/hr/pages/EmployeeProfile.jsx:1 |
| HRDashboard | features/hr/pages/HRDashboard.jsx:1 |
| HrAuditLogsPage | features/hr/pages/HrAuditLogsPage.jsx:1 |
| HrEssPage | features/hr/pages/HrEssPage.jsx:1 |
| HrLoansFnfPage | features/hr/pages/HrLoansFnfPage.jsx:1 |
| HrOrganizationPage | features/hr/pages/HrOrganizationPage.jsx:1 |
| HrReportsPage | features/hr/pages/HrReportsPage.jsx:1 |
| LeaveManagement | features/hr/pages/LeaveManagement.jsx:1 |
| PayrollPage | features/hr/pages/PayrollPage.jsx:1 |
| PerformanceReview | features/hr/pages/PerformanceReview.jsx:1 |
| RecruitmentPage | features/hr/pages/RecruitmentPage.jsx:1 |
| ShiftScheduling | features/hr/pages/ShiftScheduling.jsx:1 |
| WorkforceAllocationPage | features/hr/pages/WorkforceAllocationPage.jsx:1 |
| GenericEntityDetails | features/inventory/pages/GenericEntityDetails.jsx:1 |
| InventoryCostLayerManagement | features/inventory/pages/InventoryCostLayerManagement.jsx:1 |
| InventoryDashboard | features/inventory/pages/InventoryDashboard.jsx:1 |
| InventoryPeriodManagement | features/inventory/pages/InventoryPeriodManagement.jsx:1 |
| InventorySnapshotManagement | features/inventory/pages/InventorySnapshotManagement.jsx:1 |
| InventoryValuationManagement | features/inventory/pages/InventoryValuationManagement.jsx:1 |
| OpeningStockDetails | features/inventory/pages/OpeningStockDetails.jsx:1 |
| OpeningStockManagement | features/inventory/pages/OpeningStockManagement.jsx:1 |
| ProductBatchManagement | features/inventory/pages/ProductBatchManagement.jsx:1 |
| ProductCategoryManagement | features/inventory/pages/ProductCategoryManagement.jsx:1 |
| ProductManagement | features/inventory/pages/ProductManagement.jsx:1 |
| ProductPriceManagement | features/inventory/pages/ProductPriceManagement.jsx:1 |
| ProductSerialManagement | features/inventory/pages/ProductSerialManagement.jsx:1 |
| ProductUomManagement | features/inventory/pages/ProductUomManagement.jsx:1 |
| StockAdjustmentDetails | features/inventory/pages/StockAdjustmentDetails.jsx:1 |
| StockAdjustmentManagement | features/inventory/pages/StockAdjustmentManagement.jsx:1 |
| StockMovementLineManagement | features/inventory/pages/StockMovementLineManagement.jsx:1 |
| StockMovementManagement | features/inventory/pages/StockMovementManagement.jsx:1 |
| StockReservationManagement | features/inventory/pages/StockReservationManagement.jsx:1 |
| StockTracking | features/inventory/pages/StockTracking.jsx:1 |
| StockTransferDetails | features/inventory/pages/StockTransferDetails.jsx:1 |
| StockTransferManagement | features/inventory/pages/StockTransferManagement.jsx:1 |
| UnitOfMeasureManagement | features/inventory/pages/UnitOfMeasureManagement.jsx:1 |
| WarehouseDetails | features/inventory/pages/WarehouseDetails.jsx:1 |
| WarehouseLocationManagementPage | features/inventory/pages/WarehouseLocationManagementPage.jsx:1 |
| WarehouseManagement | features/inventory/pages/WarehouseManagement.jsx:1 |
| BatchesPage | features/manufacturing/pages/BatchesPage.jsx:1 |
| BomPage | features/manufacturing/pages/BomPage.jsx:1 |
| ManufacturingDashboard | features/manufacturing/pages/ManufacturingDashboard.jsx:1 |
| ProductionPage | features/manufacturing/pages/ProductionPage.jsx:1 |
| FeatureList | features/modules/pages/FeatureList.jsx:1 |
| ModuleDetails | features/modules/pages/ModuleDetails.jsx:1 |
| ModuleList | features/modules/pages/ModuleList.jsx:1 |
| ModuleRoutesList | features/modules/pages/ModuleRoutesList.jsx:1 |
| PermissionList | features/modules/pages/PermissionList.jsx:1 |
| PortalAccessList | features/portal-access/pages/PortalAccessList.jsx:1 |
| ProfilePage | features/profile/pages/ProfilePage.jsx:1 |
| APInvoiceDetails | features/purchase/pages/APInvoiceDetails.jsx:1 |
| APInvoices | features/purchase/pages/APInvoices.jsx:1 |
| APPayments | features/purchase/pages/APPayments.jsx:1 |
| ApprovalWorkflow | features/purchase/pages/ApprovalWorkflow.jsx:1 |
| GoodsReceipts | features/purchase/pages/GoodsReceipts.jsx:1 |
| PaymentVoucherDetails | features/purchase/pages/PaymentVoucherDetails.jsx:1 |
| PaymentVouchers | features/purchase/pages/PaymentVouchers.jsx:1 |
| PurchaseDashboard | features/purchase/pages/PurchaseDashboard.jsx:1 |
| PurchaseOrderCreate | features/purchase/pages/PurchaseOrderCreate.jsx:1 |
| PurchaseOrderDetails | features/purchase/pages/PurchaseOrderDetails.jsx:1 |
| PurchaseOrders | features/purchase/pages/PurchaseOrders.jsx:1 |
| PurchaseRequests | features/purchase/pages/PurchaseRequests.jsx:1 |
| PurchaseRequisitionDetail | features/purchase/pages/PurchaseRequisitionDetail.jsx:1 |
| PurchaseRequisitionForm | features/purchase/pages/PurchaseRequisitionForm.jsx:1 |
| PurchaseRequisitionStandalone | features/purchase/pages/PurchaseRequisitionStandalone.jsx:1 |
| QuotationComparison | features/purchase/pages/QuotationComparison.jsx:1 |
| RFQDetail | features/purchase/pages/RFQDetail.jsx:1 |
| RFQForm | features/purchase/pages/RFQForm.jsx:1 |
| RFQs | features/purchase/pages/RFQs.jsx:1 |
| SupplierQuotationDetail | features/purchase/pages/SupplierQuotationDetail.jsx:1 |
| SupplierQuotationForm | features/purchase/pages/SupplierQuotationForm.jsx:1 |
| SupplierQuotationStandalone | features/purchase/pages/SupplierQuotationStandalone.jsx:1 |
| SupplierQuotations | features/purchase/pages/SupplierQuotations.jsx:1 |
| GstReports | features/reports/pages/GstReports.jsx:1 |
| PayablesReport | features/reports/pages/PayablesReport.jsx:1 |
| ReceivablesReport | features/reports/pages/ReceivablesReport.jsx:1 |
| ReportsPage | features/reports/pages/ReportsPage.jsx:1 · indirect or unmapped |
| RoleList | features/roles/pages/RoleList.jsx:1 |
| AccountDetailsPage | features/sales-crm/pages/AccountDetailsPage.jsx:1 |
| AccountsPage | features/sales-crm/pages/AccountsPage.jsx:1 |
| ActivitiesPage | features/sales-crm/pages/ActivitiesPage.jsx:1 |
| AttributionPage | features/sales-crm/pages/AttributionPage.jsx:1 |
| AutomationPage | features/sales-crm/pages/AutomationPage.jsx:1 |
| CampaignsPage | features/sales-crm/pages/CampaignsPage.jsx:1 |
| CommunicationsPage | features/sales-crm/pages/CommunicationsPage.jsx:1 |
| ContactsPage | features/sales-crm/pages/ContactsPage.jsx:1 |
| CrmDashboardPage | features/sales-crm/pages/CrmDashboardPage.jsx:1 |
| CrmSettingsPage | features/sales-crm/pages/CrmSettingsPage.jsx:1 |
| GlobalCrmDefaultsPage | features/sales-crm/pages/GlobalCrmDefaultsPage.jsx:1 |
| GlobalIntegrationProvidersPage | features/sales-crm/pages/GlobalIntegrationProvidersPage.jsx:1 |
| IntegrationsPage | features/sales-crm/pages/IntegrationsPage.jsx:1 |
| LeadDetailsPage | features/sales-crm/pages/LeadDetailsPage.jsx:1 |
| LeadsPage | features/sales-crm/pages/LeadsPage.jsx:1 |
| OpportunitiesPage | features/sales-crm/pages/OpportunitiesPage.jsx:1 |
| PipelinesPage | features/sales-crm/pages/PipelinesPage.jsx:1 |
| QuotationDetailsPage | features/sales-crm/pages/QuotationDetailsPage.jsx:1 |
| QuotationsPage | features/sales-crm/pages/QuotationsPage.jsx:1 |
| TasksPage | features/sales-crm/pages/TasksPage.jsx:1 |
| CustomerCommunication | features/sales/pages/CustomerCommunication.jsx:1 · indirect or unmapped |
| DeliveryChallansPage | features/sales/pages/DeliveryChallansPage.jsx:1 |
| InvoicePreviewPage | features/sales/pages/InvoicePreviewPage.jsx:1 |
| LeadTracking | features/sales/pages/LeadTracking.jsx:1 · indirect or unmapped |
| ProformaInvoiceDetails | features/sales/pages/ProformaInvoiceDetails.jsx:1 |
| ProformaInvoicesPage | features/sales/pages/ProformaInvoicesPage.jsx:1 |
| QuotationAcceptancePage | features/sales/pages/QuotationAcceptancePage.jsx:1 |
| QuotationDetails | features/sales/pages/QuotationDetails.jsx:1 |
| QuotationsPage | features/sales/pages/QuotationsPage.jsx:1 |
| SalesAnalytics | features/sales/pages/SalesAnalytics.jsx:1 |
| SalesCRMDashboard | features/sales/pages/SalesCRMDashboard.jsx:1 · indirect or unmapped |
| SalesDashboard | features/sales/pages/SalesDashboard.jsx:1 · indirect or unmapped |
| SalesInvoiceDetails | features/sales/pages/SalesInvoiceDetails.jsx:1 |
| SalesInvoices | features/sales/pages/SalesInvoices.jsx:1 |
| SalesOrderDetails | features/sales/pages/SalesOrderDetails.jsx:1 |
| SalesOrdersPage | features/sales/pages/SalesOrdersPage.jsx:1 |
| SessionList | features/sessions/pages/SessionList.jsx:1 |
| AccountWorkflow | features/settings/pages/AccountWorkflow.jsx:1 · indirect or unmapped |
| OrganizationSettingsPage | features/settings/pages/OrganizationSettingsPage.jsx:1 |
| SettingsPage | features/settings/pages/SettingsPage.jsx:1 |
| UserManualGuidePage | features/settings/pages/UserManualGuidePage.jsx:1 |
| OrganizationDetails | features/super-admin/pages/OrganizationDetails.jsx:1 |
| OrganizationList | features/super-admin/pages/OrganizationList.jsx:1 |
| PlatformRoleTemplatesPage | features/super-admin/pages/PlatformRoleTemplatesPage.jsx:1 |
| PlatformUserManualPage | features/super-admin/pages/PlatformUserManualPage.jsx:1 |
| PlatformWorkflowTemplatesPage | features/super-admin/pages/PlatformWorkflowTemplatesPage.jsx:1 |
| ProvisionOrganization | features/super-admin/pages/ProvisionOrganization.jsx:1 |
| SuperAdminSettingsPage | features/super-admin/pages/SuperAdminSettingsPage.jsx:1 |
| UserDetails | features/users/pages/UserDetails.jsx:1 |
| UserList | features/users/pages/UserList.jsx:1 |
| ApprovalRequestsPage | features/workflows/pages/ApprovalRequestsPage.jsx:1 |
| DynamicWorkflowPage | features/workflows/pages/DynamicWorkflowPage.jsx:1 |
| WorkflowManagementPage | features/workflows/pages/WorkflowManagementPage.jsx:1 |
| AccountantLayout | layouts/AccountantLayout.jsx:1 · indirect or unmapped |
| AccountantSidebarConfig | layouts/AccountantSidebarConfig.jsx:1 · indirect or unmapped |
| AppShellLayout | layouts/AppShellLayout.jsx:1 · indirect or unmapped |
| AuthLayout | layouts/AuthLayout.jsx:1 · indirect or unmapped |
| CompanyLayout | layouts/CompanyLayout.jsx:1 |
| CompanySidebarShell | layouts/CompanySidebarShell.jsx:1 · indirect or unmapped |
| CrmSidebarConfig | layouts/CrmSidebarConfig.jsx:1 · indirect or unmapped |
| DashboardLayout | layouts/DashboardLayout.jsx:1 · indirect or unmapped |
| InventorySidebarConfig | layouts/InventorySidebarConfig.jsx:1 · indirect or unmapped |
| OwnerLayout | layouts/OwnerLayout.jsx:1 · indirect or unmapped |
| OwnerSidebar | layouts/OwnerSidebar.jsx:1 · indirect or unmapped |
| OwnerTopHeader | layouts/OwnerTopHeader.jsx:1 · indirect or unmapped |
| SidebarContext | layouts/SidebarContext.jsx:1 · indirect or unmapped |
| SidebarNavItem | layouts/SidebarNavItem.jsx:1 · indirect or unmapped |
| NotAuthorized | pages/NotAuthorized.jsx:1 |
| NotFound | pages/NotFound.jsx:1 |
| DataDeletionPage | pages/public/DataDeletionPage.jsx:1 |
| LandingPage | pages/public/LandingPage.jsx:1 |
| PrivacyPolicyPage | pages/public/PrivacyPolicyPage.jsx:1 |
| PublicLegalLayout | pages/public/PublicLegalLayout.jsx:1 · indirect or unmapped |
| TermsOfServicePage | pages/public/TermsOfServicePage.jsx:1 |
| TrialSignupPage | pages/public/TrialSignupPage.jsx:1 |
| HorizontalCardRail | pages/public/landing/HorizontalCardRail.jsx:1 · indirect or unmapped |
| LandingCta | pages/public/landing/LandingCta.jsx:1 · indirect or unmapped |
| LandingDemoPreview | pages/public/landing/LandingDemoPreview.jsx:1 · indirect or unmapped |
| LandingFeatures | pages/public/landing/LandingFeatures.jsx:1 · indirect or unmapped |
| LandingFooter | pages/public/landing/LandingFooter.jsx:1 · indirect or unmapped |
| LandingHero | pages/public/landing/LandingHero.jsx:1 · indirect or unmapped |
| LandingIndustryUseCases | pages/public/landing/LandingIndustryUseCases.jsx:1 · indirect or unmapped |
| LandingModules | pages/public/landing/LandingModules.jsx:1 · indirect or unmapped |
| LandingNavbar | pages/public/landing/LandingNavbar.jsx:1 · indirect or unmapped |
| LandingPricing | pages/public/landing/LandingPricing.jsx:1 · indirect or unmapped |
| LandingRoiCalculator | pages/public/landing/LandingRoiCalculator.jsx:1 · indirect or unmapped |
| LandingSecurity | pages/public/landing/LandingSecurity.jsx:1 · indirect or unmapped |
| LandingSignInModal | pages/public/landing/LandingSignInModal.jsx:1 · indirect or unmapped |
| LandingWorkflows | pages/public/landing/LandingWorkflows.jsx:1 · indirect or unmapped |
| RevealOnScroll | pages/public/landing/RevealOnScroll.jsx:1 · indirect or unmapped |
| AppearanceSettings | pages/settings/AppearanceSettings.jsx:1 |
| AuditLogsSettings | pages/settings/AuditLogsSettings.jsx:1 |
| CrmSettingsPage | pages/settings/CrmSettingsPage.jsx:1 |
| GeneralSettings | pages/settings/GeneralSettings.jsx:1 |
| IntegrationsSettings | pages/settings/IntegrationsSettings.jsx:1 |
| InventorySettingsPage | pages/settings/InventorySettingsPage.jsx:1 |
| NotificationsSettings | pages/settings/NotificationsSettings.jsx:1 |
| PreferencesSettings | pages/settings/PreferencesSettings.jsx:1 |
| RolePermissionsSettings | pages/settings/RolePermissionsSettings.jsx:1 |
| SecuritySettings | pages/settings/SecuritySettings.jsx:1 |
| SubscriptionPlansSettings | pages/settings/SubscriptionPlansSettings.jsx:1 |
| UserPermissionsSettings | pages/settings/UserPermissionsSettings.jsx:1 · indirect or unmapped |
| WorkflowSettingsPage | pages/settings/WorkflowSettingsPage.jsx:1 |
| SubscriptionPage | pages/subscription/SubscriptionPage.jsx:1 |
| AccountRedirectHandler | routes/AccountRedirectHandler.jsx:1 |
| WorkspaceLandingRedirect | routes/WorkspaceLandingRedirect.jsx:1 |

## API usage and controller comparison

| ID | Method and path | Client call or declaration | Spring mapping or review result |
| --- | --- | --- | --- |
| A0001 | GET `/` | layouts/AccountantLayout.jsx:236 · layouts/CompanyLayout.jsx:301 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:84 |
| A0002 | GET `/actuator/health` | services/apiService.js:32 | Unverified |
| A0003 | ? `/api/account` | api/common/baseApi.js:56 · api/common/interceptors.js:229 | Unverified |
| A0004 | ? `/api/account/` | api/common/interceptors.js:440 | Unverified |
| A0005 | GET `/api/account/account-categories` | api/account/accountCategories.js:10 · api/account/accounting.api.js:234 · api/account/accounting.api.js:240 | account-main/src/main/java/com/erp/account/modules/accountcategory/controller/AccountCategoryController.java:77 |
| A0006 | POST `/api/account/account-categories` | api/account/accountCategories.js:34 · api/account/accounting.api.js:260 | account-main/src/main/java/com/erp/account/modules/accountcategory/controller/AccountCategoryController.java:42 |
| A0007 | ? `/api/account/account-categories/{var}` | constants/filters/miscFilters.js:158 | Check method · DELETE, GET, PATCH, PUT |
| A0008 | DELETE `/api/account/account-categories/{var}` | api/account/accountCategories.js:58 · api/account/accounting.api.js:278 | account-main/src/main/java/com/erp/account/modules/accountcategory/controller/AccountCategoryController.java:66 |
| A0009 | GET `/api/account/account-categories/{var}` | api/account/accountCategories.js:18 · api/account/accounting.api.js:252 | account-main/src/main/java/com/erp/account/modules/accountcategory/controller/AccountCategoryController.java:107 |
| A0010 | PATCH `/api/account/account-categories/{var}` | api/account/accountCategories.js:67 · api/account/accounting.api.js:286 | account-main/src/main/java/com/erp/account/modules/accountcategory/controller/AccountCategoryController.java:96 |
| A0011 | PUT `/api/account/account-categories/{var}` | api/account/accountCategories.js:49 · api/account/accounting.api.js:269 | account-main/src/main/java/com/erp/account/modules/accountcategory/controller/AccountCategoryController.java:54 |
| A0012 | GET `/api/account/account-groups` | api/account/accountGroups.js:10 · api/account/accounting.api.js:298 · api/account/accounting.api.js:304 | account-main/src/main/java/com/erp/account/modules/accountgroup/controller/AccountGroupController.java:116 |
| A0013 | POST `/api/account/account-groups` | api/account/accountGroups.js:30 · api/account/accounting.api.js:324 | account-main/src/main/java/com/erp/account/modules/accountgroup/controller/AccountGroupController.java:47 |
| A0014 | ? `/api/account/account-groups/{var}` | constants/filters/miscFilters.js:197 | Check method · DELETE, GET, PUT |
| A0015 | DELETE `/api/account/account-groups/{var}` | api/account/accountGroups.js:51 · api/account/accounting.api.js:342 | account-main/src/main/java/com/erp/account/modules/accountgroup/controller/AccountGroupController.java:77 |
| A0016 | GET `/api/account/account-groups/{var}` | api/account/accountGroups.js:19 · api/account/accounting.api.js:316 | account-main/src/main/java/com/erp/account/modules/accountgroup/controller/AccountGroupController.java:103 |
| A0017 | PUT `/api/account/account-groups/{var}` | api/account/accountGroups.js:42 · api/account/accounting.api.js:333 | account-main/src/main/java/com/erp/account/modules/accountgroup/controller/AccountGroupController.java:62 |
| A0018 | PATCH `/api/account/account-groups/{var}/restore` | api/account/accountGroups.js:60 · api/account/accounting.api.js:350 | account-main/src/main/java/com/erp/account/modules/accountgroup/controller/AccountGroupController.java:90 |
| A0019 | GET `/api/account/accounting-periods` | api/account/accountingPeriods.js:9 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:98 |
| A0020 | GET `/api/account/accounting-periods/fiscal-years/{var}` | api/account/periods.api.js:68 · api/account/periods.api.js:74 | Unverified |
| A0021 | POST `/api/account/accounting-periods/preset` | api/account/accountingPeriods.js:33 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:50 |
| A0022 | ? `/api/account/accounting-periods/{var}` | constants/filters/miscFilters.js:242 | Check method · DELETE, GET, POST, PUT |
| A0023 | DELETE `/api/account/accounting-periods/{var}` | api/account/accountingPeriods.js:49 · api/account/periods.api.js:112 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:117 |
| A0024 | GET `/api/account/accounting-periods/{var}` | api/account/accountingPeriods.js:17 · api/account/periods.api.js:86 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:84 |
| A0025 | POST `/api/account/accounting-periods/{var}` | api/account/accountingPeriods.js:25 · api/account/periods.api.js:94 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:57 |
| A0026 | PUT `/api/account/accounting-periods/{var}` | api/account/accountingPeriods.js:41 · api/account/periods.api.js:103 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:72 |
| A0027 | PATCH `/api/account/accounting-periods/{var}/toggle-status` | api/account/accountingPeriods.js:57 · api/account/periods.api.js:120 | account-main/src/main/java/com/erp/account/modules/accountingperiod/controller/AccountingPeriodController.java:126 |
| A0028 | POST `/api/account/ap-payments` | api/account/apPayments.js:25 | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:35 |
| A0029 | GET `/api/account/ap-payments/ledger/{var}` | api/account/apPayments.js:65 | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:100 |
| A0030 | ? `/api/account/ap-payments/{var}` | constants/filters/financeFilters.js:311 | Check method · DELETE, GET, PUT |
| A0031 | DELETE `/api/account/ap-payments/{var}` | api/account/apPayments.js:41 | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:53 |
| A0032 | PUT `/api/account/ap-payments/{var}` | api/account/apPayments.js:33 | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:44 |
| A0033 | PUT `/api/account/ap-payments/{var}/post` | api/account/apPayments.js:49 | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:86 |
| A0034 | PUT `/api/account/ap-payments/{var}/reverse` | api/account/apPayments.js:57 | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:93 |
| A0035 | POST `/api/account/ap/invoices/{var}/approve` | features/workflows/services/workflowService.js:1007 | Unverified |
| A0036 | POST `/api/account/ap/invoices/{var}/cancel` | features/workflows/services/workflowService.js:1011 | Unverified |
| A0037 | POST `/api/account/ap/invoices/{var}/partial-payment` | features/workflows/services/workflowService.js:1010 | Unverified |
| A0038 | POST `/api/account/ap/invoices/{var}/post` | features/workflows/services/workflowService.js:1009 | Unverified |
| A0039 | POST `/api/account/ap/invoices/{var}/reject` | features/workflows/services/workflowService.js:1008 | Unverified |
| A0040 | POST `/api/account/ap/invoices/{var}/submit` | features/workflows/services/workflowService.js:1006 | Unverified |
| A0041 | GET `/api/account/audit-logs` | api/account/auditLogs.js:5 · features/workflows/services/workflowService.js:983 | account-main/src/main/java/com/erp/account/modules/auditlog/controller/AuditLogController.java:27 |
| A0042 | GET `/api/account/auth/callback` | features/auth/services/authApi.js:161 | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:86 |
| A0043 | ? `/api/account/auth/login` | api/sso/auth.js:80 | Check method · GET |
| A0044 | GET `/api/account/auth/login` | features/auth/services/authApi.js:152 | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:62 |
| A0045 | POST `/api/account/auth/logout` | services/apiService.js:161 · api/sso/auth.js:69 · features/auth/services/authApi.js:143 | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:191 |
| A0046 | ? `/api/account/auth/me` | api/common/baseApi.js:328 | Check method · GET |
| A0047 | GET `/api/account/auth/me` | api/account/expenses.js:54 · api/sso/auth.js:57 · features/auth/services/authApi.js:125 · features/finance/services/employeeDriverService.js:150 · features/finance/services/employeeDriverService.js:181 | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:222 |
| A0048 | GET `/api/account/auth/verify` | api/sso/auth.js:63 · features/auth/services/authApi.js:134 | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:159 |
| A0049 | ? `/api/account/bank-accounts` | metadata/resourceRegistry.js:244 | Check method · GET, POST |
| A0050 | GET `/api/account/bank-accounts` | api/account/bankAccounts.js:6 · api/account/banking.api.js:14 · features/finance/pages/BankReconciliation.jsx:65 · features/finance/pages/BankTransactionDetails.jsx:35 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:65 |
| A0051 | POST `/api/account/bank-accounts` | api/account/bankAccounts.js:24 · api/account/banking.api.js:32 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:35 |
| A0052 | ? `/api/account/bank-accounts/:id` | metadata/resourceRegistry.js:245 | Unverified |
| A0053 | ? `/api/account/bank-accounts/export` | features/account/pages/BankAccountsManagement.jsx:406 | Unverified |
| A0054 | GET `/api/account/bank-accounts/number/{var}` | api/account/bankAccounts.js:18 · api/account/banking.api.js:81 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:73 |
| A0055 | DELETE `/api/account/bank-accounts/{var}` | api/account/bankAccounts.js:37 · api/account/banking.api.js:54 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:53 |
| A0056 | GET `/api/account/bank-accounts/{var}` | api/account/bankAccounts.js:12 · api/account/banking.api.js:23 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:59 |
| A0057 | PUT `/api/account/bank-accounts/{var}` | api/account/bankAccounts.js:31 · api/account/banking.api.js:44 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:44 |
| A0058 | PUT `/api/account/bank-accounts/{var}/activate` | api/account/bankAccounts.js:43 · api/account/banking.api.js:70 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:80 |
| A0059 | PUT `/api/account/bank-accounts/{var}/deactivate` | api/account/bankAccounts.js:49 · api/account/banking.api.js:62 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:86 |
| A0060 | GET `/api/account/bank-accounts/{var}/ledger` | api/account/bankAccounts.js:67 · api/account/banking.api.js:89 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:98 |
| A0061 | DELETE `/api/account/bank-accounts/{var}/primary` | api/account/bankAccounts.js:61 | Check method · PATCH |
| A0062 | PATCH `/api/account/bank-accounts/{var}/primary` | api/account/bankAccounts.js:55 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:92 |
| A0063 | GET `/api/account/bank-accounts/{var}/reconciliation` | api/account/bankAccounts.js:73 · api/account/banking.api.js:97 | account-main/src/main/java/com/erp/account/modules/bankaccount/controller/BankAccountController.java:115 |
| A0064 | GET `/api/account/bank-transactions` | api/account/banking.api.js:112 · api/account/bankTransactions.js:6 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:145 |
| A0065 | POST `/api/account/bank-transactions` | api/account/banking.api.js:128 · api/account/bankTransactions.js:18 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:63 |
| A0066 | GET `/api/account/bank-transactions/bank-account/{var}` | api/account/banking.api.js:179 · api/account/bankTransactions.js:54 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:175 |
| A0067 | ? `/api/account/bank-transactions/export` | features/account/pages/BankTransactionsManagement.jsx:404 | Unverified |
| A0068 | GET `/api/account/bank-transactions/ledger` | api/account/banking.api.js:230 · api/account/bankTransactions.js:78 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:300 |
| A0069 | GET `/api/account/bank-transactions/ledger/date-range` | api/account/banking.api.js:243 · api/account/bankTransactions.js:84 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:322 |
| A0070 | GET `/api/account/bank-transactions/ledger/pdf` | features/finance/pages/BankAccounts.jsx:220 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:347 |
| A0071 | GET `/api/account/bank-transactions/reconciled` | api/account/banking.api.js:204 · api/account/bankTransactions.js:60 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:196 |
| A0072 | GET `/api/account/bank-transactions/reconciliation-summary` | api/account/banking.api.js:217 · api/account/bankTransactions.js:72 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:380 |
| A0073 | GET `/api/account/bank-transactions/unreconciled` | api/account/banking.api.js:191 · api/account/bankTransactions.js:66 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:217 |
| A0074 | DELETE `/api/account/bank-transactions/{var}` | api/account/banking.api.js:146 · api/account/bankTransactions.js:30 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:103 |
| A0075 | GET `/api/account/bank-transactions/{var}` | api/account/banking.api.js:121 · api/account/bankTransactions.js:12 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:120 |
| A0076 | PUT `/api/account/bank-transactions/{var}` | api/account/banking.api.js:137 · api/account/bankTransactions.js:24 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:83 |
| A0077 | PUT `/api/account/bank-transactions/{var}/reconcile` | api/account/banking.api.js:154 · api/account/bankTransactions.js:36 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:239 |
| A0078 | PUT `/api/account/bank-transactions/{var}/reverse` | api/account/banking.api.js:170 · api/account/bankTransactions.js:48 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:278 |
| A0079 | PUT `/api/account/bank-transactions/{var}/unreconcile` | api/account/banking.api.js:162 · api/account/bankTransactions.js:42 | account-main/src/main/java/com/erp/account/modules/banktransaction/controller/BankTransactionController.java:257 |
| A0080 | ? `/api/account/budget-headers` | metadata/resourceRegistry.js:922 | Unverified |
| A0081 | GET `/api/account/budget-headers` | api/account/budgetHeaders.js:5 · api/account/budgeting.api.js:13 · features/finance/components/BudgetLineFormModal.jsx:12 · features/finance/pages/BudgetLines.jsx:25 · features/finance/pages/BudgetVarianceReport.jsx:54 | Unverified |
| A0082 | POST `/api/account/budget-headers` | api/account/budgetHeaders.js:14 · api/account/budgeting.api.js:29 | Unverified |
| A0083 | ? `/api/account/budget-headers/:id` | metadata/resourceRegistry.js:923 | Unverified |
| A0084 | DELETE `/api/account/budget-headers/lines/{var}` | api/account/budgetHeaders.js:38 · api/account/budgeting.api.js:80 | Unverified |
| A0085 | PUT `/api/account/budget-headers/lines/{var}` | api/account/budgetHeaders.js:34 · api/account/budgeting.api.js:71 | Unverified |
| A0086 | DELETE `/api/account/budget-headers/{var}` | api/account/budgetHeaders.js:22 · api/account/budgeting.api.js:47 | Unverified |
| A0087 | GET `/api/account/budget-headers/{var}` | api/account/budgetHeaders.js:9 · api/account/budgeting.api.js:22 | Unverified |
| A0088 | PUT `/api/account/budget-headers/{var}` | api/account/budgetHeaders.js:18 · api/account/budgeting.api.js:38 | Unverified |
| A0089 | GET `/api/account/budget-headers/{var}/lines` | api/account/budgetHeaders.js:26 · api/account/budgeting.api.js:55 · api/account/budgeting.api.js:164 | Unverified |
| A0090 | POST `/api/account/budget-headers/{var}/lines` | api/account/budgetHeaders.js:30 · api/account/budgeting.api.js:62 | Unverified |
| A0091 | GET `/api/account/budget-lines` | api/account/budgeting.api.js:94 · api/account/budgetLines.js:5 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:86 |
| A0092 | POST `/api/account/budget-lines` | api/account/budgeting.api.js:110 · api/account/budgetLines.js:14 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:45 |
| A0093 | GET `/api/account/budget-lines/account/{var}` | api/account/budgeting.api.js:172 · api/account/budgetLines.js:34 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:115 |
| A0094 | GET `/api/account/budget-lines/header/{var}` | api/account/budgetLines.js:30 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:105 |
| A0095 | GET `/api/account/budget-lines/summary` | api/account/budgeting.api.js:144 · api/account/budgetLines.js:38 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:125 |
| A0096 | GET `/api/account/budget-lines/variance-report` | api/account/budgeting.api.js:155 · api/account/budgetLines.js:42 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:132 |
| A0097 | DELETE `/api/account/budget-lines/{var}` | api/account/budgeting.api.js:128 · api/account/budgetLines.js:22 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:64 |
| A0098 | GET `/api/account/budget-lines/{var}` | api/account/budgeting.api.js:103 · api/account/budgetLines.js:9 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:79 |
| A0099 | PUT `/api/account/budget-lines/{var}` | api/account/budgeting.api.js:119 · api/account/budgetLines.js:18 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:54 |
| A0100 | PUT `/api/account/budget-lines/{var}/utilization` | api/account/budgeting.api.js:136 · api/account/budgetLines.js:26 | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetLineController.java:71 |
| A0101 | ? `/api/account/chart-of-accounts` | features/finance/pages/JournalLineDetails.jsx:730 · features/hr/pages/PayrollPage.jsx:544 · metadata/resourceRegistry.js:353 | Check method · GET, POST |
| A0102 | GET `/api/account/chart-of-accounts` | api/account/accounting.api.js:454 · api/account/chartOfAccounts.js:13 | account-main/src/main/java/com/erp/account/modules/ledger/controller/ChartOfAccountController.java:87 |
| A0103 | POST `/api/account/chart-of-accounts` | api/account/accounting.api.js:470 · api/account/chartOfAccounts.js:31 | account-main/src/main/java/com/erp/account/modules/ledger/controller/ChartOfAccountController.java:54 |
| A0104 | ? `/api/account/chart-of-accounts/:id` | metadata/resourceRegistry.js:354 | Unverified |
| A0105 | ? `/api/account/chart-of-accounts/{var}` | constants/filters/miscFilters.js:118 | Check method · DELETE, GET, PUT |
| A0106 | DELETE `/api/account/chart-of-accounts/{var}` | api/account/accounting.api.js:490 · api/account/chartOfAccounts.js:50 | account-main/src/main/java/com/erp/account/modules/ledger/controller/ChartOfAccountController.java:137 |
| A0107 | GET `/api/account/chart-of-accounts/{var}` | api/account/accounting.api.js:463 · api/account/chartOfAccounts.js:22 | account-main/src/main/java/com/erp/account/modules/ledger/controller/ChartOfAccountController.java:72 |
| A0108 | PUT `/api/account/chart-of-accounts/{var}` | api/account/accounting.api.js:480 · api/account/chartOfAccounts.js:41 | account-main/src/main/java/com/erp/account/modules/ledger/controller/ChartOfAccountController.java:120 |
| A0109 | ? `/api/account/companies` | api/common/interceptors.js:181 | Check method · GET, POST |
| A0110 | GET `/api/account/companies` | api/sso/company.api.js:266 · features/account/store/accountCompanySlice.js:8 | account-main/src/main/java/com/erp/account/modules/company/controller/CompanyController.java:83 |
| A0111 | POST `/api/account/companies` | api/sso/company.api.js:273 | account-main/src/main/java/com/erp/account/modules/company/controller/CompanyController.java:47 |
| A0112 | ? `/api/account/companies/` | api/common/interceptors.js:182 | Check method · GET, POST |
| A0113 | ? `/api/account/companies/{var}` | constants/filters/adminFilters.js:183 | Check method · DELETE, GET, PUT |
| A0114 | DELETE `/api/account/companies/{var}` | api/sso/company.api.js:303 | account-main/src/main/java/com/erp/account/modules/company/controller/CompanyController.java:102 |
| A0115 | GET `/api/account/companies/{var}` | api/sso/company.api.js:284 | account-main/src/main/java/com/erp/account/modules/company/controller/CompanyController.java:73 |
| A0116 | PUT `/api/account/companies/{var}` | api/sso/company.api.js:294 | account-main/src/main/java/com/erp/account/modules/company/controller/CompanyController.java:60 |
| A0117 | ? `/api/account/credit-notes` | metadata/resourceRegistry.js:720 | Check method · GET, POST |
| A0118 | GET `/api/account/credit-notes` | api/account/creditNotes.js:9 · api/account/notes.api.js:13 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:105 |
| A0119 | POST `/api/account/credit-notes` | api/account/creditNotes.js:29 · api/account/notes.api.js:33 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:38 |
| A0120 | ? `/api/account/credit-notes/:id` | metadata/resourceRegistry.js:721 | Unverified |
| A0121 | DELETE `/api/account/credit-notes/{var}` | api/account/creditNotes.js:52 · api/account/notes.api.js:51 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:63 |
| A0122 | GET `/api/account/credit-notes/{var}` | api/account/creditNotes.js:18 · api/account/notes.api.js:25 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:47 |
| A0123 | PUT `/api/account/credit-notes/{var}` | api/account/creditNotes.js:43 · api/account/notes.api.js:42 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:55 |
| A0124 | POST `/api/account/credit-notes/{var}/approve` | api/account/creditNotes.js:70 · api/account/notes.api.js:58 · features/workflows/services/workflowService.js:1031 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:75 |
| A0125 | POST `/api/account/credit-notes/{var}/cancel` | api/account/creditNotes.js:106 · api/account/notes.api.js:65 · features/workflows/services/workflowService.js:1035 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:99 |
| A0126 | POST `/api/account/credit-notes/{var}/post` | api/account/creditNotes.js:88 · api/account/notes.api.js:72 · features/workflows/services/workflowService.js:1033 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:87 |
| A0127 | POST `/api/account/credit-notes/{var}/reject` | api/account/creditNotes.js:79 · features/workflows/services/workflowService.js:1032 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:81 |
| A0128 | POST `/api/account/credit-notes/{var}/reverse` | api/account/creditNotes.js:97 · api/account/notes.api.js:79 · features/workflows/services/workflowService.js:1034 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:93 |
| A0129 | POST `/api/account/credit-notes/{var}/submit` | api/account/creditNotes.js:61 · features/workflows/services/workflowService.js:1030 | account-main/src/main/java/com/erp/account/modules/creditnote/controller/CreditNoteController.java:69 |
| A0130 | ? `/api/account/customers` | metadata/resourceRegistry.js:17 | Check method · GET, POST |
| A0131 | GET `/api/account/customers` | api/account/customers.js:14 · api/sales-crm/customer.api.js:13 · api/sales-crm/customer.api.js:88 · api/sales-crm/customer.api.js:99 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:86 |
| A0132 | POST `/api/account/customers` | api/account/customers.js:35 · api/sales-crm/customer.api.js:25 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:35 |
| A0133 | ? `/api/account/customers/:id` | metadata/resourceRegistry.js:18 | Unverified |
| A0134 | GET `/api/account/customers/city/{var}` | api/sales-crm/customer.api.js:108 | Unverified |
| A0135 | GET `/api/account/customers/code/{var}` | api/sales-crm/customer.api.js:132 | Unverified |
| A0136 | GET `/api/account/customers/country/{var}` | api/sales-crm/customer.api.js:124 | Unverified |
| A0137 | GET `/api/account/customers/gstin/{var}` | api/sales-crm/customer.api.js:148 | Unverified |
| A0138 | GET `/api/account/customers/pan/{var}` | api/sales-crm/customer.api.js:140 | Unverified |
| A0139 | GET `/api/account/customers/state/{var}` | api/sales-crm/customer.api.js:116 | Unverified |
| A0140 | ? `/api/account/customers/{var}` | constants/filters/salesFilters.js:88 | Check method · DELETE, GET, PUT |
| A0141 | DELETE `/api/account/customers/{var}` | api/account/customers.js:69 · api/sales-crm/customer.api.js:59 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:57 |
| A0142 | GET `/api/account/customers/{var}` | api/account/customers.js:23 · api/sales-crm/customer.api.js:39 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:65 |
| A0143 | PUT `/api/account/customers/{var}` | api/account/customers.js:60 · api/sales-crm/customer.api.js:49 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:47 |
| A0144 | PATCH `/api/account/customers/{var}/activate` | api/account/customers.js:78 · api/sales-crm/customer.api.js:75 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:101 |
| A0145 | PATCH `/api/account/customers/{var}/deactivate` | api/account/customers.js:87 · api/sales-crm/customer.api.js:67 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:109 |
| A0146 | GET `/api/account/customers/{var}/ledger` | api/account/customers.js:107 · api/sales-crm/customer.api.js:156 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:117 |
| A0147 | GET `/api/account/customers/{var}/transactions` | api/account/customers.js:96 · api/sales-crm/customer.api.js:164 | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:128 |
| A0148 | GET `/api/account/dashboard` | api/account/dashboard/finance.js:10 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:26 |
| A0149 | GET `/api/account/dashboard/activities` | api/account/dashboard/finance.js:52 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:59 |
| A0150 | GET `/api/account/dashboard/alerts` | api/account/dashboard/finance.js:46 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:67 |
| A0151 | GET `/api/account/dashboard/approvals` | api/account/dashboard/finance.js:40 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:75 |
| A0152 | GET `/api/account/dashboard/cards` | api/account/dashboard/finance.js:16 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:35 |
| A0153 | GET `/api/account/dashboard/charts` | api/account/dashboard/finance.js:22 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:43 |
| A0154 | GET `/api/account/dashboard/finance` | api/account/finance.api.js:24 · api/account/dashboard/finance.js:65 | Unverified |
| A0155 | GET `/api/account/dashboard/navigation` | api/account/dashboard/finance.js:34 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:51 |
| A0156 | GET `/api/account/dashboard/quick-actions` | api/account/dashboard/finance.js:28 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:83 |
| A0157 | ? `/api/account/dashboard/summary` | components/dynamic/DynamicDashboard.jsx:163 | Unverified |
| A0158 | GET `/api/account/dashboard/{var}` | api/account/dashboard/finance.js:58 | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DashboardController.java:26 |
| A0159 | ? `/api/account/debit-notes` | metadata/resourceRegistry.js:782 | Check method · GET, POST |
| A0160 | GET `/api/account/debit-notes` | api/account/debitNotes.js:5 · api/account/notes.api.js:91 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:93 |
| A0161 | POST `/api/account/debit-notes` | api/account/debitNotes.js:15 · api/account/debitNotes.js:56 · api/account/notes.api.js:111 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:39 |
| A0162 | ? `/api/account/debit-notes/:id` | metadata/resourceRegistry.js:783 | Unverified |
| A0163 | ? `/api/account/debit-notes/{var}` | constants/filters/purchaseFilters.js:179 | Check method · DELETE, GET, PUT |
| A0164 | DELETE `/api/account/debit-notes/{var}` | api/account/debitNotes.js:23 · api/account/debitNotes.js:62 · api/account/notes.api.js:129 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:63 |
| A0165 | GET `/api/account/debit-notes/{var}` | api/account/debitNotes.js:10 · api/account/debitNotes.js:52 · api/account/notes.api.js:103 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:48 |
| A0166 | PUT `/api/account/debit-notes/{var}` | api/account/debitNotes.js:19 · api/account/debitNotes.js:59 · api/account/notes.api.js:120 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:55 |
| A0167 | POST `/api/account/debit-notes/{var}/approve` | api/account/debitNotes.js:31 · api/account/notes.api.js:136 · features/workflows/services/workflowService.js:1039 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:69 |
| A0168 | POST `/api/account/debit-notes/{var}/cancel` | api/account/debitNotes.js:47 · api/account/notes.api.js:143 · features/workflows/services/workflowService.js:1043 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:87 |
| A0169 | POST `/api/account/debit-notes/{var}/post` | api/account/debitNotes.js:39 · api/account/notes.api.js:150 · features/workflows/services/workflowService.js:1041 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:75 |
| A0170 | POST `/api/account/debit-notes/{var}/reject` | api/account/debitNotes.js:35 · features/workflows/services/workflowService.js:1040 | Unverified |
| A0171 | POST `/api/account/debit-notes/{var}/reverse` | api/account/debitNotes.js:43 · api/account/notes.api.js:157 · features/workflows/services/workflowService.js:1042 | account-main/src/main/java/com/erp/account/modules/debitnote/controller/DebitNoteController.java:81 |
| A0172 | POST `/api/account/debit-notes/{var}/submit` | api/account/debitNotes.js:27 · features/workflows/services/workflowService.js:1038 | Unverified |
| A0173 | POST `/api/account/delivery-challans/from-sales-order` | features/workflows/components/WorkflowActionButtons.jsx:191 | Unverified |
| A0174 | GET `/api/account/expense-categories` | api/account/expenseCategories.js:13 | account-main/src/main/java/com/erp/account/modules/expensecategory/controller/ExpenseCategoryController.java:62 |
| A0175 | POST `/api/account/expense-categories` | api/account/expenseCategories.js:32 | account-main/src/main/java/com/erp/account/modules/expensecategory/controller/ExpenseCategoryController.java:30 |
| A0176 | DELETE `/api/account/expense-categories/{var}` | api/account/expenseCategories.js:51 | account-main/src/main/java/com/erp/account/modules/expensecategory/controller/ExpenseCategoryController.java:48 |
| A0177 | GET `/api/account/expense-categories/{var}` | api/account/expenseCategories.js:22 | account-main/src/main/java/com/erp/account/modules/expensecategory/controller/ExpenseCategoryController.java:55 |
| A0178 | PUT `/api/account/expense-categories/{var}` | api/account/expenseCategories.js:42 | account-main/src/main/java/com/erp/account/modules/expensecategory/controller/ExpenseCategoryController.java:39 |
| A0179 | PATCH `/api/account/expense-categories/{var}/activate` | api/account/expenseCategories.js:60 | Unverified |
| A0180 | PATCH `/api/account/expense-categories/{var}/deactivate` | api/account/expenseCategories.js:69 | Unverified |
| A0181 | POST `/api/account/expense-requests/{var}/approve` | features/workflows/services/workflowService.js:1051 | Unverified |
| A0182 | POST `/api/account/expense-requests/{var}/cancel` | features/workflows/services/workflowService.js:1053 | Unverified |
| A0183 | POST `/api/account/expense-requests/{var}/reject` | features/workflows/services/workflowService.js:1052 | Unverified |
| A0184 | POST `/api/account/expense-requests/{var}/submit` | features/workflows/services/workflowService.js:1050 | Unverified |
| A0185 | GET `/api/account/fiscal-years` | api/account/fiscalYears.js:5 · api/account/periods.api.js:13 | account-main/src/main/java/com/erp/account/modules/fiscalyear/controller/FiscalYearController.java:99 |
| A0186 | POST `/api/account/fiscal-years` | api/account/fiscalYears.js:16 · api/account/periods.api.js:29 | account-main/src/main/java/com/erp/account/modules/fiscalyear/controller/FiscalYearController.java:44 |
| A0187 | DELETE `/api/account/fiscal-years/{var}` | api/account/fiscalYears.js:24 · api/account/periods.api.js:47 | account-main/src/main/java/com/erp/account/modules/fiscalyear/controller/FiscalYearController.java:75 |
| A0188 | GET `/api/account/fiscal-years/{var}` | api/account/fiscalYears.js:9 · api/account/periods.api.js:22 | account-main/src/main/java/com/erp/account/modules/fiscalyear/controller/FiscalYearController.java:87 |
| A0189 | PUT `/api/account/fiscal-years/{var}` | api/account/fiscalYears.js:20 · api/account/periods.api.js:38 | account-main/src/main/java/com/erp/account/modules/fiscalyear/controller/FiscalYearController.java:59 |
| A0190 | PATCH `/api/account/fiscal-years/{var}/status` | api/account/fiscalYears.js:28 · api/account/periods.api.js:55 | account-main/src/main/java/com/erp/account/modules/fiscalyear/controller/FiscalYearController.java:119 |
| A0191 | ? `/api/account/gl-journals` | metadata/resourceRegistry.js:844 | Unverified |
| A0192 | ? `/api/account/gl-journals/:id` | metadata/resourceRegistry.js:845 | Unverified |
| A0193 | GET `/api/account/gl/journal-lines` | api/account/accounting.api.js:164 · api/account/glJournalLines.js:5 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:49 |
| A0194 | POST `/api/account/gl/journal-lines` | api/account/accounting.api.js:179 | Check method · GET |
| A0195 | GET `/api/account/gl/journal-lines/account/{var}` | api/account/accounting.api.js:206 · api/account/glJournalLines.js:29 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:68 |
| A0196 | GET `/api/account/gl/journal-lines/journal/{var}` | api/account/accounting.api.js:214 · api/account/glJournalLines.js:25 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:63 |
| A0197 | POST `/api/account/gl/journal-lines/journal/{var}` | api/account/glJournalLines.js:13 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:26 |
| A0198 | GET `/api/account/gl/journal-lines/ledger/{var}` | api/account/accounting.api.js:222 · api/account/glJournalLines.js:33 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:73 |
| A0199 | DELETE `/api/account/gl/journal-lines/{var}` | api/account/accounting.api.js:198 · api/account/glJournalLines.js:21 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:38 |
| A0200 | GET `/api/account/gl/journal-lines/{var}` | api/account/accounting.api.js:172 · api/account/glJournalLines.js:9 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:44 |
| A0201 | PUT `/api/account/gl/journal-lines/{var}` | api/account/accounting.api.js:189 · api/account/glJournalLines.js:17 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalLineController.java:32 |
| A0202 | GET `/api/account/gl/journals` | api/account/accounting.api.js:44 · api/account/glJournalEntries.js:5 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:80 |
| A0203 | POST `/api/account/gl/journals` | api/account/accounting.api.js:60 · api/account/glJournalEntries.js:15 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:43 |
| A0204 | GET `/api/account/gl/journals/balance-sheet` | api/account/accounting.api.js:153 · api/account/glJournalEntries.js:91 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:149 |
| A0205 | GET `/api/account/gl/journals/balance-sheet/pdf` | api/account/glJournalEntries.js:96 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:252 |
| A0206 | GET `/api/account/gl/journals/general-ledger` | api/account/accounting.api.js:140 · api/account/glJournalEntries.js:65 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:131 |
| A0207 | GET `/api/account/gl/journals/general-ledger/pdf` | api/account/glJournalEntries.js:70 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:224 |
| A0208 | GET `/api/account/gl/journals/profit-loss` | api/account/accounting.api.js:127 · api/account/glJournalEntries.js:78 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:161 |
| A0209 | GET `/api/account/gl/journals/profit-loss/pdf` | api/account/glJournalEntries.js:83 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:276 |
| A0210 | GET `/api/account/gl/journals/trial-balance` | api/account/accounting.api.js:114 · api/account/glJournalEntries.js:52 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:113 |
| A0211 | GET `/api/account/gl/journals/trial-balance/pdf` | api/account/glJournalEntries.js:57 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:198 |
| A0212 | DELETE `/api/account/gl/journals/{var}` | api/account/accounting.api.js:78 · api/account/glJournalEntries.js:25 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:63 |
| A0213 | GET `/api/account/gl/journals/{var}` | api/account/accounting.api.js:53 · api/account/glJournalEntries.js:10 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:71 |
| A0214 | PUT `/api/account/gl/journals/{var}` | api/account/accounting.api.js:69 · api/account/glJournalEntries.js:20 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:53 |
| A0215 | POST `/api/account/gl/journals/{var}/cancel` | api/account/accounting.api.js:102 · api/account/glJournalEntries.js:40 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:105 |
| A0216 | GET `/api/account/gl/journals/{var}/pdf` | api/account/glJournalEntries.js:45 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:177 |
| A0217 | POST `/api/account/gl/journals/{var}/post` | api/account/accounting.api.js:94 · api/account/glJournalEntries.js:30 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:91 |
| A0218 | POST `/api/account/gl/journals/{var}/reverse` | api/account/accounting.api.js:86 · api/account/glJournalEntries.js:35 | account-main/src/main/java/com/erp/account/modules/gljournal/controller/GlJournalEntryController.java:98 |
| A0219 | GET `/api/account/goods-receipts` | api/purchase/purchase.api.js:124 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:53 |
| A0220 | GET `/api/account/goods-receipts/by-purchase-order/{var}` | api/purchase/purchase.api.js:144 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:156 |
| A0221 | POST `/api/account/goods-receipts/from-po/{var}` | api/purchase/purchase.api.js:153 · features/workflows/components/WorkflowActionButtons.jsx:198 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:41 |
| A0222 | GET `/api/account/goods-receipts/{var}` | api/purchase/purchase.api.js:136 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:76 |
| A0223 | POST `/api/account/goods-receipts/{var}/cancel` | api/purchase/purchase.api.js:172 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:134 |
| A0224 | POST `/api/account/goods-receipts/{var}/confirm` | api/purchase/purchase.api.js:164 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:115 |
| A0225 | POST `/api/account/goods-receipts/{var}/reverse` | api/purchase/purchase.api.js:181 | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:145 |
| A0226 | GET `/api/account/gst-slabs` | api/account/accounting.api.js:362 · api/account/gstSlabs.js:5 · features/account/store/gstSlabSlice.js:18 | account-main/src/main/java/com/erp/account/modules/gstslab/controller/GstSlabController.java:74 |
| A0227 | POST `/api/account/gst-slabs` | api/account/accounting.api.js:378 · api/account/gstSlabs.js:15 | account-main/src/main/java/com/erp/account/modules/gstslab/controller/GstSlabController.java:44 |
| A0228 | ? `/api/account/gst-slabs/{var}` | constants/filters/financeFilters.js:155 | Check method · DELETE, GET, PUT |
| A0229 | DELETE `/api/account/gst-slabs/{var}` | api/account/accounting.api.js:396 · api/account/gstSlabs.js:25 | account-main/src/main/java/com/erp/account/modules/gstslab/controller/GstSlabController.java:92 |
| A0230 | GET `/api/account/gst-slabs/{var}` | api/account/accounting.api.js:371 · api/account/gstSlabs.js:10 | account-main/src/main/java/com/erp/account/modules/gstslab/controller/GstSlabController.java:63 |
| A0231 | PUT `/api/account/gst-slabs/{var}` | api/account/accounting.api.js:387 · api/account/gstSlabs.js:20 | account-main/src/main/java/com/erp/account/modules/gstslab/controller/GstSlabController.java:52 |
| A0232 | POST `/api/account/gst/master/registrations` | api/account/accounting.api.js:587 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:69 |
| A0233 | GET `/api/account/gst/master/registrations/company` | api/account/accounting.api.js:562 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:95 |
| A0234 | DELETE `/api/account/gst/master/registrations/{var}` | api/account/accounting.api.js:628 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:103 |
| A0235 | GET `/api/account/gst/master/registrations/{var}` | api/account/accounting.api.js:571 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:88 |
| A0236 | PUT `/api/account/gst/master/registrations/{var}` | api/account/accounting.api.js:608 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:79 |
| A0237 | GET `/api/account/gst/master/states` | api/account/accounting.api.js:502 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:51 |
| A0238 | POST `/api/account/gst/master/states` | api/account/accounting.api.js:520 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:32 |
| A0239 | DELETE `/api/account/gst/master/states/{var}` | api/account/accounting.api.js:542 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:60 |
| A0240 | GET `/api/account/gst/master/states/{var}` | api/account/accounting.api.js:511 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstStateProfileController.java:23 |
| A0241 | PUT `/api/account/gst/master/states/{var}` | api/account/accounting.api.js:532 | account-main/src/main/java/com/erp/account/modules/gst/controller/GstMasterController.java:40 |
| A0242 | GET `/api/account/hsn-sac` | api/account/accounting.api.js:408 · api/account/hsnSacMaster.js:5 · features/account/store/hsnSacSlice.js:24 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:92 |
| A0243 | POST `/api/account/hsn-sac` | api/account/accounting.api.js:424 · api/account/hsnSacMaster.js:15 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:47 |
| A0244 | GET `/api/account/hsn-sac/code/{var}` | api/account/hsnSacMaster.js:40 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:84 |
| A0245 | GET `/api/account/hsn-sac/reports/hsn` | api/account/hsnSacMaster.js:30 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:109 |
| A0246 | GET `/api/account/hsn-sac/reports/sac` | api/account/hsnSacMaster.js:35 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:116 |
| A0247 | DELETE `/api/account/hsn-sac/{var}` | api/account/accounting.api.js:442 · api/account/hsnSacMaster.js:25 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:68 |
| A0248 | GET `/api/account/hsn-sac/{var}` | api/account/accounting.api.js:417 · api/account/hsnSacMaster.js:10 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:76 |
| A0249 | PUT `/api/account/hsn-sac/{var}` | api/account/accounting.api.js:433 · api/account/hsnSacMaster.js:20 | account-main/src/main/java/com/erp/account/modules/hsnsacmaster/controller/HsnSacMasterController.java:57 |
| A0250 | ? `/api/account/invoices` | metadata/resourceRegistry.js:539 | Check method · GET, POST |
| A0251 | GET `/api/account/invoices` | api/account/apInvoices.js:52 · api/purchase/vendor.api.js:152 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:210 |
| A0252 | POST `/api/account/invoices` | api/account/apInvoices.js:63 · api/purchase/vendor.api.js:168 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:77 |
| A0253 | ? `/api/account/invoices/:id` | metadata/resourceRegistry.js:540 | Unverified |
| A0254 | GET `/api/account/invoices/aging` | api/account/apInvoices.js:177 · api/purchase/vendor.api.js:269 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:401 |
| A0255 | POST `/api/account/invoices/from-grn/{var}` | api/purchase/purchase.api.js:190 · features/purchase/pages/GoodsReceipts.jsx:363 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:96 |
| A0256 | GET `/api/account/invoices/number/{var}` | api/account/apInvoices.js:172 · api/purchase/vendor.api.js:243 | Unverified |
| A0257 | GET `/api/account/invoices/outstanding` | api/account/apInvoices.js:167 · api/purchase/vendor.api.js:280 | Unverified |
| A0258 | GET `/api/account/invoices/overdue` | api/account/apInvoices.js:161 | Unverified |
| A0259 | GET `/api/account/invoices/paid` | api/account/apInvoices.js:155 | Unverified |
| A0260 | GET `/api/account/invoices/partially-paid` | api/account/apInvoices.js:149 | Unverified |
| A0261 | GET `/api/account/invoices/search` | api/account/apInvoices.js:143 · api/purchase/vendor.api.js:289 | Unverified |
| A0262 | GET `/api/account/invoices/status/PENDING` | api/purchase/vendor.api.js:494 | Unverified |
| A0263 | GET `/api/account/invoices/status/{var}` | api/purchase/vendor.api.js:259 | Unverified |
| A0264 | GET `/api/account/invoices/summary` | api/account/apInvoices.js:137 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:417 |
| A0265 | GET `/api/account/invoices/vendor/{var}` | api/account/apInvoices.js:127 · api/purchase/vendor.api.js:251 | Unverified |
| A0266 | GET `/api/account/invoices/vendor/{var}/outstanding` | api/account/apInvoices.js:132 | Unverified |
| A0267 | ? `/api/account/invoices/{var}` | constants/filters/purchaseFilters.js:138 | Check method · DELETE, GET, PUT |
| A0268 | DELETE `/api/account/invoices/{var}` | api/account/apInvoices.js:76 · api/purchase/vendor.api.js:186 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:254 |
| A0269 | GET `/api/account/invoices/{var}` | api/account/apInvoices.js:57 · api/purchase/vendor.api.js:161 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:111 |
| A0270 | PUT `/api/account/invoices/{var}` | api/account/apInvoices.js:71 · api/purchase/vendor.api.js:177 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:231 |
| A0271 | POST `/api/account/invoices/{var}/approve` | api/account/apInvoices.js:86 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:322 |
| A0272 | PUT `/api/account/invoices/{var}/approve` | api/purchase/vendor.api.js:194 | Check method · POST |
| A0273 | POST `/api/account/invoices/{var}/cancel` | api/account/apInvoices.js:96 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:336 |
| A0274 | PUT `/api/account/invoices/{var}/cancel` | api/purchase/vendor.api.js:218 | Check method · POST |
| A0275 | PUT `/api/account/invoices/{var}/mark-paid` | api/purchase/vendor.api.js:235 | Unverified |
| A0276 | POST `/api/account/invoices/{var}/partial-payment` | api/account/apInvoices.js:121 · api/purchase/vendor.api.js:226 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:384 |
| A0277 | GET `/api/account/invoices/{var}/pdf` | api/account/apInvoices.js:186 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:127 |
| A0278 | POST `/api/account/invoices/{var}/post` | api/account/apInvoices.js:101 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:343 |
| A0279 | PUT `/api/account/invoices/{var}/post` | api/purchase/vendor.api.js:210 | Check method · POST |
| A0280 | POST `/api/account/invoices/{var}/reject` | api/account/apInvoices.js:91 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:329 |
| A0281 | PUT `/api/account/invoices/{var}/reject` | api/purchase/vendor.api.js:202 | Check method · POST |
| A0282 | POST `/api/account/invoices/{var}/reverse` | api/account/apInvoices.js:106 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:350 |
| A0283 | POST `/api/account/invoices/{var}/send-email` | api/account/apInvoices.js:198 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:169 |
| A0284 | POST `/api/account/invoices/{var}/submit-for-approval` | api/account/apInvoices.js:81 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:303 |
| A0285 | POST `/api/account/invoices/{var}/void` | api/account/apInvoices.js:116 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:357 |
| A0286 | POST `/api/account/invoices/{var}/write-off` | api/account/apInvoices.js:111 | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:364 |
| A0287 | ? `/api/account/payment-vouchers` | metadata/resourceRegistry.js:637 | Check method · GET, POST |
| A0288 | GET `/api/account/payment-vouchers` | api/account/apPayments.js:9 · api/account/paymentVouchers.js:45 · api/purchase/vendor.api.js:301 · api/purchase/vendor.api.js:400 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:74 |
| A0289 | POST `/api/account/payment-vouchers` | api/account/paymentVouchers.js:55 · api/purchase/vendor.api.js:350 · api/purchase/vendor.api.js:416 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:44 |
| A0290 | ? `/api/account/payment-vouchers/:id` | metadata/resourceRegistry.js:638 | Unverified |
| A0291 | GET `/api/account/payment-vouchers/status/{var}` | api/purchase/vendor.api.js:482 | Unverified |
| A0292 | GET `/api/account/payment-vouchers/vendor/{var}` | api/purchase/vendor.api.js:474 | Unverified |
| A0293 | ? `/api/account/payment-vouchers/{var}` | constants/filters/financeFilters.js:250 | Check method · DELETE, GET, PUT |
| A0294 | DELETE `/api/account/payment-vouchers/{var}` | api/account/paymentVouchers.js:65 · api/purchase/vendor.api.js:372 · api/purchase/vendor.api.js:434 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:61 |
| A0295 | GET `/api/account/payment-vouchers/{var}` | api/account/apPayments.js:17 · api/account/paymentVouchers.js:50 · api/purchase/vendor.api.js:327 · api/purchase/vendor.api.js:409 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:67 |
| A0296 | PUT `/api/account/payment-vouchers/{var}` | api/account/paymentVouchers.js:60 · api/purchase/vendor.api.js:362 · api/purchase/vendor.api.js:425 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:52 |
| A0297 | POST `/api/account/payment-vouchers/{var}/approve` | api/account/paymentVouchers.js:75 · api/purchase/vendor.api.js:442 · features/workflows/services/workflowService.js:1023 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:82 |
| A0298 | POST `/api/account/payment-vouchers/{var}/cancel` | api/account/paymentVouchers.js:95 · api/purchase/vendor.api.js:450 · features/workflows/services/workflowService.js:1027 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:112 |
| A0299 | POST `/api/account/payment-vouchers/{var}/post` | api/account/paymentVouchers.js:85 · api/purchase/vendor.api.js:388 · api/purchase/vendor.api.js:458 · features/workflows/services/workflowService.js:1025 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:100 |
| A0300 | POST `/api/account/payment-vouchers/{var}/reject` | api/account/paymentVouchers.js:80 · features/workflows/services/workflowService.js:1024 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:94 |
| A0301 | POST `/api/account/payment-vouchers/{var}/reverse` | api/account/paymentVouchers.js:90 · api/purchase/vendor.api.js:380 · api/purchase/vendor.api.js:466 · features/workflows/services/workflowService.js:1026 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:106 |
| A0302 | POST `/api/account/payment-vouchers/{var}/submit` | api/account/paymentVouchers.js:70 · features/workflows/services/workflowService.js:1022 | account-main/src/main/java/com/erp/account/modules/paymentvoucher/controller/PaymentVoucherController.java:88 |
| A0303 | GET `/api/account/purchase-orders` | api/purchase/purchase.api.js:13 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:62 |
| A0304 | POST `/api/account/purchase-orders` | api/purchase/purchase.api.js:33 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:41 |
| A0305 | POST `/api/account/purchase-orders/from-supplier-quotation/{var}` | api/account/supplierQuotations.js:70 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:52 |
| A0306 | GET `/api/account/purchase-orders/{var}` | api/purchase/purchase.api.js:25 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:83 |
| A0307 | PUT `/api/account/purchase-orders/{var}` | api/purchase/purchase.api.js:42 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:92 |
| A0308 | POST `/api/account/purchase-orders/{var}/advance-payment` | api/purchase/purchase.api.js:109 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:184 |
| A0309 | PATCH `/api/account/purchase-orders/{var}/advance-requirement` | api/purchase/purchase.api.js:100 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:144 |
| A0310 | POST `/api/account/purchase-orders/{var}/approve` | api/purchase/purchase.api.js:58 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:114 |
| A0311 | POST `/api/account/purchase-orders/{var}/cancel` | api/purchase/purchase.api.js:83 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:164 |
| A0312 | POST `/api/account/purchase-orders/{var}/close` | api/purchase/purchase.api.js:92 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:175 |
| A0313 | POST `/api/account/purchase-orders/{var}/reject` | api/purchase/purchase.api.js:66 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:123 |
| A0314 | POST `/api/account/purchase-orders/{var}/send` | api/purchase/purchase.api.js:75 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:155 |
| A0315 | POST `/api/account/purchase-orders/{var}/submit` | api/purchase/purchase.api.js:50 | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:103 |
| A0316 | GET `/api/account/purchase-requisitions` | api/account/purchaseRequisitions.js:83 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:30 |
| A0317 | POST `/api/account/purchase-requisitions` | api/account/purchaseRequisitions.js:95 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:22 |
| A0318 | GET `/api/account/purchase-requisitions/{var}` | api/account/purchaseRequisitions.js:88 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:38 |
| A0319 | PUT `/api/account/purchase-requisitions/{var}` | api/account/purchaseRequisitions.js:102 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:45 |
| A0320 | POST `/api/account/purchase-requisitions/{var}/approve` | api/account/purchaseRequisitions.js:114 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:59 |
| A0321 | POST `/api/account/purchase-requisitions/{var}/cancel` | api/account/purchaseRequisitions.js:126 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:73 |
| A0322 | POST `/api/account/purchase-requisitions/{var}/reject` | api/account/purchaseRequisitions.js:120 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:65 |
| A0323 | POST `/api/account/purchase-requisitions/{var}/submit` | api/account/purchaseRequisitions.js:108 | account-main/src/main/java/com/erp/account/modules/purchaserequisition/controller/PurchaseRequisitionController.java:53 |
| A0324 | POST `/api/account/purchase/orders/from-quotation/{var}` | features/workflows/components/WorkflowActionButtons.jsx:200 | Unverified |
| A0325 | GET `/api/account/receipts` | api/account/finance.api.js:58 · api/account/receiptVouchers.js:45 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:51 |
| A0326 | POST `/api/account/receipts` | api/account/finance.api.js:76 · api/account/receiptVouchers.js:55 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:26 |
| A0327 | DELETE `/api/account/receipts/{var}` | api/account/finance.api.js:86 · api/account/receiptVouchers.js:65 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:57 |
| A0328 | GET `/api/account/receipts/{var}` | api/account/finance.api.js:67 · api/account/receiptVouchers.js:50 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:45 |
| A0329 | PUT `/api/account/receipts/{var}` | api/account/receiptVouchers.js:60 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:38 |
| A0330 | POST `/api/account/receipts/{var}/approve` | api/account/receiptVouchers.js:75 · features/workflows/services/workflowService.js:1015 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:74 |
| A0331 | POST `/api/account/receipts/{var}/cancel` | api/account/receiptVouchers.js:95 · features/workflows/services/workflowService.js:1019 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:98 |
| A0332 | POST `/api/account/receipts/{var}/post` | api/account/receiptVouchers.js:85 · features/workflows/services/workflowService.js:1017 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:86 |
| A0333 | POST `/api/account/receipts/{var}/reject` | api/account/receiptVouchers.js:80 · features/workflows/services/workflowService.js:1016 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:80 |
| A0334 | POST `/api/account/receipts/{var}/reverse` | api/account/receiptVouchers.js:90 · features/workflows/services/workflowService.js:1018 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:92 |
| A0335 | POST `/api/account/receipts/{var}/submit` | api/account/receiptVouchers.js:70 · features/workflows/services/workflowService.js:1014 | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| A0336 | POST `/api/account/reimbursements/{var}/approve` | features/workflows/services/workflowService.js:1057 | Unverified |
| A0337 | POST `/api/account/reimbursements/{var}/cancel` | features/workflows/services/workflowService.js:1060 | Unverified |
| A0338 | POST `/api/account/reimbursements/{var}/pay` | features/workflows/services/workflowService.js:1059 | Unverified |
| A0339 | POST `/api/account/reimbursements/{var}/reject` | features/workflows/services/workflowService.js:1058 | Unverified |
| A0340 | POST `/api/account/reimbursements/{var}/submit` | features/workflows/services/workflowService.js:1056 | Unverified |
| A0341 | ? `/api/account/reports/balance-sheet` | metadata/reportRegistry.js:48 | Unverified |
| A0342 | GET `/api/account/reports/balance-sheet/excel` | api/account/reports/balanceSheet.js:18 | Unverified |
| A0343 | ? `/api/account/reports/balance-sheet/export` | metadata/reportRegistry.js:49 | Unverified |
| A0344 | GET `/api/account/reports/balance-sheet/pdf` | api/account/reports/balanceSheet.js:10 | Unverified |
| A0345 | ? `/api/account/reports/cash-flow` | metadata/reportRegistry.js:66 | Check method · GET |
| A0346 | GET `/api/account/reports/cash-flow` | api/account/reports/cashFlow.js:5 | account-main/src/main/java/com/erp/account/modules/reporting/controller/CashFlowReportController.java:32 |
| A0347 | GET `/api/account/reports/cash-flow/excel` | api/account/reports/cashFlow.js:18 | Unverified |
| A0348 | ? `/api/account/reports/cash-flow/export` | metadata/reportRegistry.js:67 | Unverified |
| A0349 | GET `/api/account/reports/cash-flow/pdf` | api/account/reports/cashFlow.js:10 | Unverified |
| A0350 | ? `/api/account/reports/export/{var}` | components/common/ExportModal.jsx:91 | Check method · POST |
| A0351 | ? `/api/account/reports/general-ledger` | metadata/reportRegistry.js:84 | Unverified |
| A0352 | ? `/api/account/reports/general-ledger/export` | metadata/reportRegistry.js:85 | Unverified |
| A0353 | ? `/api/account/reports/gst` | api/account/reports/gst.js:3 | Unverified |
| A0354 | ? `/api/account/reports/gst/export/{var}` | components/common/ExportModal.jsx:101 | Check method · POST |
| A0355 | ? `/api/account/reports/profit-loss` | metadata/reportRegistry.js:30 | Unverified |
| A0356 | GET `/api/account/reports/profit-loss/excel` | api/account/reports/profitLoss.js:18 | Unverified |
| A0357 | ? `/api/account/reports/profit-loss/export` | metadata/reportRegistry.js:31 | Unverified |
| A0358 | GET `/api/account/reports/profit-loss/pdf` | api/account/reports/profitLoss.js:10 | Unverified |
| A0359 | ? `/api/account/reports/trial-balance` | metadata/reportRegistry.js:10 | Check method · GET |
| A0360 | GET `/api/account/reports/trial-balance/excel` | api/account/reports/trialBalance.js:20 | account-main/src/main/java/com/erp/account/modules/reporting/controller/ReportController.java:93 |
| A0361 | ? `/api/account/reports/trial-balance/export` | metadata/reportRegistry.js:11 | Unverified |
| A0362 | GET `/api/account/reports/trial-balance/pdf` | api/account/reports/trialBalance.js:12 | account-main/src/main/java/com/erp/account/modules/reporting/controller/ReportController.java:79 |
| A0363 | GET `/api/account/rfqs` | api/account/rfqs.js:36 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:46 |
| A0364 | POST `/api/account/rfqs` | api/account/rfqs.js:48 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:37 |
| A0365 | GET `/api/account/rfqs/{var}` | api/account/rfqs.js:41 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:54 |
| A0366 | PUT `/api/account/rfqs/{var}` | api/account/rfqs.js:55 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:62 |
| A0367 | POST `/api/account/rfqs/{var}/cancel` | api/account/rfqs.js:79 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:118 |
| A0368 | POST `/api/account/rfqs/{var}/close` | api/account/rfqs.js:73 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:110 |
| A0369 | POST `/api/account/rfqs/{var}/send` | api/account/rfqs.js:61 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:83 |
| A0370 | POST `/api/account/rfqs/{var}/send-email` | api/account/rfqs.js:67 | account-main/src/main/java/com/erp/account/modules/rfq/controller/RfqController.java:100 |
| A0371 | POST `/api/account/sales/delivery-challans/{var}/approve` | api/sales-crm/sales.api.js:371 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:126 |
| A0372 | POST `/api/account/sales/delivery-challans/{var}/submit-approval` | api/sales-crm/sales.api.js:362 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:114 |
| A0373 | ? `/api/account/sales/invoices` | metadata/resourceRegistry.js:438 | Check method · GET, POST |
| A0374 | GET `/api/account/sales/invoices` | api/account/salesInvoices.js:23 · api/sales-crm/sales.api.js:485 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:187 |
| A0375 | POST `/api/account/sales/invoices` | api/account/salesInvoices.js:42 · api/sales-crm/sales.api.js:513 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:47 |
| A0376 | ? `/api/account/sales/invoices/:id` | metadata/resourceRegistry.js:439 | Unverified |
| A0377 | GET `/api/account/sales/invoices/aging` | api/account/salesInvoices.js:207 · api/sales-crm/sales.api.js:648 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:286 |
| A0378 | GET `/api/account/sales/invoices/customer/{var}` | api/account/salesInvoices.js:189 · api/sales-crm/sales.api.js:610 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:223 |
| A0379 | GET `/api/account/sales/invoices/customer/{var}/outstanding-balance` | api/account/salesInvoices.js:198 · api/sales-crm/sales.api.js:670 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:276 |
| A0380 | GET `/api/account/sales/invoices/number/{var}` | api/account/salesInvoices.js:179 · api/sales-crm/sales.api.js:602 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:91 |
| A0381 | GET `/api/account/sales/invoices/outstanding` | api/account/salesInvoices.js:170 · api/sales-crm/sales.api.js:622 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:250 |
| A0382 | GET `/api/account/sales/invoices/overdue` | api/account/salesInvoices.js:160 · api/sales-crm/sales.api.js:635 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:262 |
| A0383 | GET `/api/account/sales/invoices/reports/customer/{var}/summary` | api/account/salesInvoices.js:150 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:359 |
| A0384 | GET `/api/account/sales/invoices/reports/summary` | api/account/salesInvoices.js:141 · api/sales-crm/sales.api.js:661 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:350 |
| A0385 | GET `/api/account/sales/invoices/status/{var}` | api/account/salesInvoices.js:132 · api/sales-crm/sales.api.js:594 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:236 |
| A0386 | ? `/api/account/sales/invoices/{var}` | constants/filters/salesFilters.js:225 | Check method · DELETE, GET, PUT |
| A0387 | DELETE `/api/account/sales/invoices/{var}` | api/account/salesInvoices.js:61 · api/sales-crm/sales.api.js:536 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:71 |
| A0388 | GET `/api/account/sales/invoices/{var}` | api/account/salesInvoices.js:32 · api/sales-crm/sales.api.js:494 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:81 |
| A0389 | PUT `/api/account/sales/invoices/{var}` | api/account/salesInvoices.js:52 · api/sales-crm/sales.api.js:526 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:60 |
| A0390 | POST `/api/account/sales/invoices/{var}/approve` | api/account/salesInvoices.js:70 · features/workflows/services/workflowService.js:998 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:310 |
| A0391 | PUT `/api/account/sales/invoices/{var}/approve` | api/sales-crm/sales.api.js:544 | Check method · POST |
| A0392 | POST `/api/account/sales/invoices/{var}/cancel` | api/account/salesInvoices.js:97 · features/workflows/services/workflowService.js:1003 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:340 |
| A0393 | PUT `/api/account/sales/invoices/{var}/cancel` | api/sales-crm/sales.api.js:568 | Check method · POST |
| A0394 | POST `/api/account/sales/invoices/{var}/mark-paid` | api/account/salesInvoices.js:117 · features/workflows/services/workflowService.js:1002 | Unverified |
| A0395 | PUT `/api/account/sales/invoices/{var}/mark-paid` | api/sales-crm/sales.api.js:576 | Unverified |
| A0396 | POST `/api/account/sales/invoices/{var}/partial-payment` | api/account/salesInvoices.js:106 · features/workflows/services/workflowService.js:1001 | Unverified |
| A0397 | PUT `/api/account/sales/invoices/{var}/partial-payment` | api/sales-crm/sales.api.js:585 | Unverified |
| A0398 | GET `/api/account/sales/invoices/{var}/pdf` | api/account/salesInvoices.js:216 · api/sales-crm/sales.api.js:503 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:101 |
| A0399 | POST `/api/account/sales/invoices/{var}/post` | api/account/salesInvoices.js:88 · features/workflows/services/workflowService.js:1000 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:330 |
| A0400 | PUT `/api/account/sales/invoices/{var}/post` | api/sales-crm/sales.api.js:560 | Check method · POST |
| A0401 | POST `/api/account/sales/invoices/{var}/reject` | api/account/salesInvoices.js:79 · features/workflows/services/workflowService.js:999 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:320 |
| A0402 | PUT `/api/account/sales/invoices/{var}/reject` | api/sales-crm/sales.api.js:552 | Check method · POST |
| A0403 | POST `/api/account/sales/invoices/{var}/send-email` | api/account/salesInvoices.js:228 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:144 |
| A0404 | GET `/api/account/sales/invoices/{var}/taxes` | api/account/salesInvoiceTaxes.js:27 · api/sales-crm/sales.api.js:680 | account-main/src/main/java/com/erp/account/modules/invoicetax/controller/InvoiceTaxController.java:94 |
| A0405 | POST `/api/account/sales/invoices/{var}/taxes` | api/account/salesInvoiceTaxes.js:37 · api/sales-crm/sales.api.js:696 | account-main/src/main/java/com/erp/account/modules/invoicetax/controller/InvoiceTaxController.java:43 |
| A0406 | DELETE `/api/account/sales/invoices/{var}/taxes/{var}` | api/account/salesInvoiceTaxes.js:48 · api/sales-crm/sales.api.js:717 | account-main/src/main/java/com/erp/account/modules/invoicetax/controller/InvoiceTaxController.java:118 |
| A0407 | GET `/api/account/sales/invoices/{var}/taxes/{var}` | api/account/salesInvoiceTaxes.js:32 · api/sales-crm/sales.api.js:688 | account-main/src/main/java/com/erp/account/modules/invoicetax/controller/InvoiceTaxController.java:78 |
| A0408 | PUT `/api/account/sales/invoices/{var}/taxes/{var}` | api/account/salesInvoiceTaxes.js:43 · api/sales-crm/sales.api.js:707 | account-main/src/main/java/com/erp/account/modules/invoicetax/controller/InvoiceTaxController.java:60 |
| A0409 | POST `/api/account/sales/orders/from-proforma-invoice/{var}` | features/workflows/components/WorkflowActionButtons.jsx:186 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:43 |
| A0410 | POST `/api/account/sales/orders/from-quotation/{var}` | features/workflows/components/WorkflowActionButtons.jsx:182 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:57 |
| A0411 | POST `/api/account/sales/orders/{var}/generate-invoice` | features/workflows/components/WorkflowActionButtons.jsx:196 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:153 |
| A0412 | POST `/api/account/sales/proforma-invoices/{var}/approve` | api/sales-crm/sales.api.js:272 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:149 |
| A0413 | POST `/api/account/sales/proforma-invoices/{var}/submit-approval` | api/sales-crm/sales.api.js:263 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:139 |
| A0414 | POST `/api/account/sales/quotations/{var}/accept` | features/workflows/components/WorkflowActionButtons.jsx:145 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:118 |
| A0415 | POST `/api/account/sales/quotations/{var}/customer-accept` | features/workflows/components/WorkflowActionButtons.jsx:148 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:118 |
| A0416 | GET `/api/account/sales/quotations/{var}/pdf` | api/sales-crm/sales.api.js:94 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:142 |
| A0417 | POST `/api/account/sales/quotations/{var}/submit-approval` | features/workflows/components/WorkflowActionButtons.jsx:92 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:93 |
| A0418 | GET `/api/account/supplier-quotations` | api/account/supplierQuotations.js:35 | account-main/src/main/java/com/erp/account/modules/supplierquotation/controller/SupplierQuotationController.java:5 |
| A0419 | POST `/api/account/supplier-quotations` | api/account/supplierQuotations.js:52 | account-main/src/main/java/com/erp/account/modules/supplierquotation/controller/SupplierQuotationController.java:4 |
| A0420 | GET `/api/account/supplier-quotations/by-rfq/{var}` | api/account/supplierQuotations.js:45 | account-main/src/main/java/com/erp/account/modules/supplierquotation/controller/SupplierQuotationController.java:6 |
| A0421 | GET `/api/account/supplier-quotations/{var}` | api/account/supplierQuotations.js:40 | account-main/src/main/java/com/erp/account/modules/supplierquotation/controller/SupplierQuotationController.java:7 |
| A0422 | PUT `/api/account/supplier-quotations/{var}` | api/account/supplierQuotations.js:58 | Check method · GET |
| A0423 | POST `/api/account/supplier-quotations/{var}/award` | api/account/supplierQuotations.js:64 | account-main/src/main/java/com/erp/account/modules/supplierquotation/controller/SupplierQuotationController.java:8 |
| A0424 | GET `/api/account/v1/admin/einvoice/iris/platform-config/{var}` | api/account/accounting.api.js:711 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:28 |
| A0425 | PUT `/api/account/v1/admin/einvoice/iris/platform-config/{var}` | api/account/accounting.api.js:717 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:35 |
| A0426 | POST `/api/account/v1/admin/einvoice/iris/platform-config/{var}/approval` | api/account/accounting.api.js:733 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:53 |
| A0427 | POST `/api/account/v1/admin/einvoice/iris/platform-config/{var}/rotate` | api/account/accounting.api.js:725 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:44 |
| A0428 | POST `/api/account/v1/ap-invoices/from-grn/{var}` | features/workflows/components/WorkflowActionButtons.jsx:202 | Unverified |
| A0429 | GET `/api/account/v1/delivery-challans` | api/sales-crm/sales.api.js:317 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:40 |
| A0430 | POST `/api/account/v1/delivery-challans/from-receipt/{var}` | api/account/receiptVouchers.js:102 · api/sales-crm/sales.api.js:343 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:86 |
| A0431 | POST `/api/account/v1/delivery-challans/from-sales-order` | api/sales-crm/sales.api.js:332 · features/workflows/components/WorkflowActionButtons.jsx:188 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:67 |
| A0432 | GET `/api/account/v1/delivery-challans/{var}` | api/sales-crm/sales.api.js:325 · features/sales/components/DeliveryInvoiceActionsModal.jsx:140 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:56 |
| A0433 | PUT `/api/account/v1/delivery-challans/{var}` | api/sales-crm/sales.api.js:353 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:102 |
| A0434 | POST `/api/account/v1/delivery-challans/{var}/cancel` | api/sales-crm/sales.api.js:387 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:146 |
| A0435 | POST `/api/account/v1/delivery-challans/{var}/confirm` | api/sales-crm/sales.api.js:379 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:136 |
| A0436 | POST `/api/account/v1/delivery-challans/{var}/generate-invoice` | api/sales-crm/sales.api.js:395 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:159 |
| A0437 | POST `/api/account/v1/delivery-challans/{var}/submit-approval` | features/workflows/components/WorkflowActionButtons.jsx:107 | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:114 |
| A0438 | GET `/api/account/v1/einvoice/config` | api/account/accounting.api.js:653 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:90 |
| A0439 | PUT `/api/account/v1/einvoice/config` | api/account/accounting.api.js:661 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:101 |
| A0440 | POST `/api/account/v1/einvoice/invoices/{var}/cancel` | api/account/accounting.api.js:686 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:67 |
| A0441 | POST `/api/account/v1/einvoice/invoices/{var}/generate` | api/account/accounting.api.js:670 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:33 |
| A0442 | POST `/api/account/v1/einvoice/invoices/{var}/reconcile` | api/account/accounting.api.js:695 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:79 |
| A0443 | GET `/api/account/v1/einvoice/invoices/{var}/status` | api/account/accounting.api.js:679 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:47 |
| A0444 | GET `/api/account/v1/einvoice/iris/readiness` | api/account/accounting.api.js:703 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:136 |
| A0445 | GET `/api/account/v1/einvoice/organization-setting` | api/account/accounting.api.js:637 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:111 |
| A0446 | PUT `/api/account/v1/einvoice/organization-setting` | api/account/accounting.api.js:644 | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:120 |
| A0447 | ? `/api/account/v1/expense-reports` | api/account/expenseReports.js:3 | Unverified |
| A0448 | GET `/api/account/v1/expense-reports/category` | api/account/expenseReports.js:31 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseReportController.java:47 |
| A0449 | GET `/api/account/v1/expense-reports/sales-order-dc` | api/account/expenseReports.js:37 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseReportController.java:69 |
| A0450 | GET `/api/account/v1/expense-reports/staff-driver` | api/account/expenseReports.js:28 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseReportController.java:36 |
| A0451 | GET `/api/account/v1/expense-reports/summary` | api/account/expenseReports.js:25 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseReportController.java:25 |
| A0452 | GET `/api/account/v1/expense-reports/vehicles` | api/account/expenseReports.js:34 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseReportController.java:58 |
| A0453 | GET `/api/account/v1/expense-requests` | api/account/expenseRequests.js:35 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:66 |
| A0454 | POST `/api/account/v1/expense-requests` | api/account/expenseRequests.js:57 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:32 |
| A0455 | GET `/api/account/v1/expense-requests/employee-balances` | api/account/expenseRequests.js:128 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:46 |
| A0456 | GET `/api/account/v1/expense-requests/{var}` | api/account/expenseRequests.js:45 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:84 |
| A0457 | PUT `/api/account/v1/expense-requests/{var}` | api/account/expenseRequests.js:68 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:95 |
| A0458 | POST `/api/account/v1/expense-requests/{var}/approve` | api/account/expenseRequests.js:91 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:121 |
| A0459 | POST `/api/account/v1/expense-requests/{var}/cancel` | api/account/expenseRequests.js:113 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:149 |
| A0460 | POST `/api/account/v1/expense-requests/{var}/reject` | api/account/expenseRequests.js:103 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:135 |
| A0461 | POST `/api/account/v1/expense-requests/{var}/submit` | api/account/expenseRequests.js:79 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:109 |
| A0462 | ? `/api/account/v1/expenses` | metadata/resourceRegistry.js:990 | Check method · GET, POST |
| A0463 | GET `/api/account/v1/expenses` | api/account/expenses.js:35 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:56 |
| A0464 | ? `/api/account/v1/expenses/:id` | metadata/resourceRegistry.js:991 | Unverified |
| A0465 | POST `/api/account/v1/expenses/attachments` | api/account/expenses.js:145 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseAttachmentController.java:29 |
| A0466 | DELETE `/api/account/v1/expenses/{var}` | api/account/expenses.js:133 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:90 |
| A0467 | GET `/api/account/v1/expenses/{var}` | api/account/expenses.js:45 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:45 |
| A0468 | POST `/api/account/v1/expenses/{var}/approve` | api/account/expenses.js:101 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:112 |
| A0469 | POST `/api/account/v1/expenses/{var}/cancel` | api/account/expenses.js:123 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:140 |
| A0470 | POST `/api/account/v1/expenses/{var}/reject` | api/account/expenses.js:113 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:126 |
| A0471 | POST `/api/account/v1/expenses/{var}/submit` | api/account/expenses.js:89 | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:101 |
| A0472 | PUT `/api/account/v1/expenses/{var}{var}` | api/account/expenses.js:79 | Unverified |
| A0473 | POST `/api/account/v1/expenses{var}` | api/account/expenses.js:66 | Unverified |
| A0474 | GET `/api/account/v1/gst-slabs` | features/sales/components/InvoiceTaxesModal.jsx:48 | Unverified |
| A0475 | GET `/api/account/v1/proforma-invoices` | api/sales-crm/sales.api.js:187 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:66 |
| A0476 | POST `/api/account/v1/proforma-invoices/direct` | api/sales-crm/sales.api.js:225 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:52 |
| A0477 | POST `/api/account/v1/proforma-invoices/from-quotation/{var}` | api/sales-crm/sales.api.js:213 · features/workflows/components/WorkflowActionButtons.jsx:184 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:37 |
| A0478 | GET `/api/account/v1/proforma-invoices/number/{var}` | api/sales-crm/sales.api.js:204 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:119 |
| A0479 | DELETE `/api/account/v1/proforma-invoices/{var}` | api/sales-crm/sales.api.js:247 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:185 |
| A0480 | GET `/api/account/v1/proforma-invoices/{var}` | api/sales-crm/sales.api.js:195 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:110 |
| A0481 | PUT `/api/account/v1/proforma-invoices/{var}` | api/sales-crm/sales.api.js:237 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:128 |
| A0482 | POST `/api/account/v1/proforma-invoices/{var}/cancel` | api/sales-crm/sales.api.js:288 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:176 |
| A0483 | POST `/api/account/v1/proforma-invoices/{var}/confirm` | api/sales-crm/sales.api.js:280 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:167 |
| A0484 | POST `/api/account/v1/proforma-invoices/{var}/send` | api/sales-crm/sales.api.js:255 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:158 |
| A0485 | POST `/api/account/v1/proforma-invoices/{var}/submit-approval` | features/workflows/components/WorkflowActionButtons.jsx:97 | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:139 |
| A0486 | GET `/api/account/v1/quotations` | api/sales-crm/sales.api.js:13 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:57 |
| A0487 | POST `/api/account/v1/quotations` | api/sales-crm/sales.api.js:39 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:33 |
| A0488 | GET `/api/account/v1/quotations/number/{var}` | api/sales-crm/sales.api.js:30 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:49 |
| A0489 | POST `/api/account/v1/quotations/public/accept/{var}` | api/sales-crm/sales.api.js:133 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationAcceptanceController.java:39 |
| A0490 | POST `/api/account/v1/quotations/public/reject/{var}` | api/sales-crm/sales.api.js:140 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationAcceptanceController.java:46 |
| A0491 | GET `/api/account/v1/quotations/public/{var}` | api/sales-crm/sales.api.js:128 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationAcceptanceController.java:25 |
| A0492 | DELETE `/api/account/v1/quotations/{var}` | api/sales-crm/sales.api.js:69 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:75 |
| A0493 | GET `/api/account/v1/quotations/{var}` | api/sales-crm/sales.api.js:21 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:41 |
| A0494 | PUT `/api/account/v1/quotations/{var}` | api/sales-crm/sales.api.js:51 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:66 |
| A0495 | POST `/api/account/v1/quotations/{var}/accept` | api/sales-crm/sales.api.js:121 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:118 |
| A0496 | POST `/api/account/v1/quotations/{var}/approve` | api/sales-crm/sales.api.js:86 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:102 |
| A0497 | POST `/api/account/v1/quotations/{var}/cancel` | api/sales-crm/sales.api.js:156 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:134 |
| A0498 | POST `/api/account/v1/quotations/{var}/convert-to-proforma-invoice` | api/sales-crm/sales.api.js:164 | Unverified |
| A0499 | POST `/api/account/v1/quotations/{var}/reject` | api/sales-crm/sales.api.js:148 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:126 |
| A0500 | POST `/api/account/v1/quotations/{var}/send` | api/sales-crm/sales.api.js:104 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:110 |
| A0501 | POST `/api/account/v1/quotations/{var}/send-email` | api/sales-crm/sales.api.js:112 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:161 |
| A0502 | POST `/api/account/v1/quotations/{var}/status` | api/sales-crm/sales.api.js:61 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:84 |
| A0503 | POST `/api/account/v1/quotations/{var}/submit-approval` | api/sales-crm/sales.api.js:77 | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:93 |
| A0504 | GET `/api/account/v1/reimbursements` | api/account/reimbursements.js:35 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:56 |
| A0505 | POST `/api/account/v1/reimbursements` | api/account/reimbursements.js:55 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:32 |
| A0506 | DELETE `/api/account/v1/reimbursements/{var}` | api/account/reimbursements.js:132 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:90 |
| A0507 | GET `/api/account/v1/reimbursements/{var}` | api/account/reimbursements.js:45 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:45 |
| A0508 | PUT `/api/account/v1/reimbursements/{var}` | api/account/reimbursements.js:66 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:76 |
| A0509 | POST `/api/account/v1/reimbursements/{var}/approve` | api/account/reimbursements.js:88 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:112 |
| A0510 | POST `/api/account/v1/reimbursements/{var}/cancel` | api/account/reimbursements.js:122 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:154 |
| A0511 | POST `/api/account/v1/reimbursements/{var}/pay` | api/account/reimbursements.js:112 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:140 |
| A0512 | POST `/api/account/v1/reimbursements/{var}/reject` | api/account/reimbursements.js:100 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:126 |
| A0513 | POST `/api/account/v1/reimbursements/{var}/submit` | api/account/reimbursements.js:76 | account-main/src/main/java/com/erp/account/modules/expense/controller/ReimbursementController.java:101 |
| A0514 | GET `/api/account/v1/reports/balance-sheet` | api/account/reports/balanceSheet.js:5 | account-main/src/main/java/com/erp/account/modules/reporting/controller/BalanceSheetController.java:30 |
| A0515 | GET `/api/account/v1/reports/general-ledger` | api/account/reports/generalLedger.js:4 | account-main/src/main/java/com/erp/account/modules/reporting/controller/GeneralLedgerController.java:36 |
| A0516 | GET `/api/account/v1/reports/profit-loss` | api/account/reports/profitLoss.js:5 | account-main/src/main/java/com/erp/account/modules/reporting/controller/ProfitLossController.java:31 |
| A0517 | GET `/api/account/v1/reports/trial-balance` | api/account/reports/trialBalance.js:7 | account-main/src/main/java/com/erp/account/modules/reporting/controller/TrialBalanceController.java:37 |
| A0518 | POST `/api/account/v1/sales-invoices/{var}/submit-approval` | features/workflows/components/WorkflowActionButtons.jsx:112 | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:297 |
| A0519 | GET `/api/account/v1/sales-orders` | api/sales-crm/sales.api.js:416 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:123 |
| A0520 | POST `/api/account/v1/sales-orders/from-proforma-invoice/{var}` | api/sales-crm/sales.api.js:296 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:43 |
| A0521 | POST `/api/account/v1/sales-orders/from-quotation/{var}` | api/sales-crm/sales.api.js:305 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:57 |
| A0522 | POST `/api/account/v1/sales-orders/{var}/approve` | api/sales-crm/sales.api.js:455 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:93 |
| A0523 | POST `/api/account/v1/sales-orders/{var}/cancel` | api/sales-crm/sales.api.js:471 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:113 |
| A0524 | POST `/api/account/v1/sales-orders/{var}/confirm` | api/sales-crm/sales.api.js:463 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:103 |
| A0525 | POST `/api/account/v1/sales-orders/{var}/generate-invoice` | api/sales-crm/sales.api.js:403 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:153 |
| A0526 | POST `/api/account/v1/sales-orders/{var}/submit-approval` | api/sales-crm/sales.api.js:446 · features/workflows/components/WorkflowActionButtons.jsx:102 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| A0527 | GET `/api/account/v1/settings/delivery-terms` | api/sales-crm/salesSettings.api.js:136 | account-main/src/main/java/com/erp/account/modules/settings/controller/DeliveryTermController.java:30 |
| A0528 | POST `/api/account/v1/settings/delivery-terms` | api/sales-crm/salesSettings.api.js:150 | account-main/src/main/java/com/erp/account/modules/settings/controller/DeliveryTermController.java:57 |
| A0529 | DELETE `/api/account/v1/settings/delivery-terms/{var}` | api/sales-crm/salesSettings.api.js:180 | account-main/src/main/java/com/erp/account/modules/settings/controller/DeliveryTermController.java:87 |
| A0530 | PUT `/api/account/v1/settings/delivery-terms/{var}` | api/sales-crm/salesSettings.api.js:166 | account-main/src/main/java/com/erp/account/modules/settings/controller/DeliveryTermController.java:73 |
| A0531 | GET `/api/account/v1/settings/payment-terms` | api/sales-crm/salesSettings.api.js:14 | account-main/src/main/java/com/erp/account/modules/settings/controller/PaymentTermController.java:31 |
| A0532 | POST `/api/account/v1/settings/payment-terms` | api/sales-crm/salesSettings.api.js:28 | account-main/src/main/java/com/erp/account/modules/settings/controller/PaymentTermController.java:58 |
| A0533 | DELETE `/api/account/v1/settings/payment-terms/{var}` | api/sales-crm/salesSettings.api.js:58 | account-main/src/main/java/com/erp/account/modules/settings/controller/PaymentTermController.java:88 |
| A0534 | PUT `/api/account/v1/settings/payment-terms/{var}` | api/sales-crm/salesSettings.api.js:44 | account-main/src/main/java/com/erp/account/modules/settings/controller/PaymentTermController.java:74 |
| A0535 | GET `/api/account/v1/settings/terms-conditions` | api/sales-crm/salesSettings.api.js:75 | account-main/src/main/java/com/erp/account/modules/settings/controller/TermsConditionController.java:31 |
| A0536 | POST `/api/account/v1/settings/terms-conditions` | api/sales-crm/salesSettings.api.js:89 | account-main/src/main/java/com/erp/account/modules/settings/controller/TermsConditionController.java:60 |
| A0537 | DELETE `/api/account/v1/settings/terms-conditions/{var}` | api/sales-crm/salesSettings.api.js:119 | account-main/src/main/java/com/erp/account/modules/settings/controller/TermsConditionController.java:93 |
| A0538 | PUT `/api/account/v1/settings/terms-conditions/{var}` | api/sales-crm/salesSettings.api.js:105 | account-main/src/main/java/com/erp/account/modules/settings/controller/TermsConditionController.java:77 |
| A0539 | GET `/api/account/v1/settings/warranty-terms` | api/sales-crm/salesSettings.api.js:197 | account-main/src/main/java/com/erp/account/modules/settings/controller/WarrantyTermController.java:30 |
| A0540 | POST `/api/account/v1/settings/warranty-terms` | api/sales-crm/salesSettings.api.js:211 | account-main/src/main/java/com/erp/account/modules/settings/controller/WarrantyTermController.java:57 |
| A0541 | DELETE `/api/account/v1/settings/warranty-terms/{var}` | api/sales-crm/salesSettings.api.js:241 | account-main/src/main/java/com/erp/account/modules/settings/controller/WarrantyTermController.java:87 |
| A0542 | PUT `/api/account/v1/settings/warranty-terms/{var}` | api/sales-crm/salesSettings.api.js:227 | account-main/src/main/java/com/erp/account/modules/settings/controller/WarrantyTermController.java:73 |
| A0543 | ? `/api/account/v1/vendors` | metadata/resourceRegistry.js:141 | Check method · GET, POST |
| A0544 | GET `/api/account/v1/vendors` | api/account/vendors.js:41 · api/purchase/vendor.api.js:14 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:71 |
| A0545 | POST `/api/account/v1/vendors` | api/account/vendors.js:51 · api/purchase/vendor.api.js:32 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:35 |
| A0546 | ? `/api/account/v1/vendors/:id` | metadata/resourceRegistry.js:142 | Unverified |
| A0547 | GET `/api/account/v1/vendors/active` | api/account/vendors.js:109 · api/purchase/vendor.api.js:126 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:97 |
| A0548 | GET `/api/account/v1/vendors/city/{var}` | api/account/vendors.js:139 · api/purchase/vendor.api.js:86 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:154 |
| A0549 | GET `/api/account/v1/vendors/code/{var}` | api/account/vendors.js:114 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:80 |
| A0550 | GET `/api/account/v1/vendors/country/{var}` | api/account/vendors.js:169 · api/purchase/vendor.api.js:102 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:172 |
| A0551 | GET `/api/account/v1/vendors/gstin/{var}` | api/account/vendors.js:119 · api/purchase/vendor.api.js:118 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:138 |
| A0552 | GET `/api/account/v1/vendors/pan/{var}` | api/account/vendors.js:124 · api/purchase/vendor.api.js:110 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:146 |
| A0553 | GET `/api/account/v1/vendors/search` | api/account/vendors.js:104 · api/purchase/vendor.api.js:78 · features/purchase/components/APInvoiceFormModal.jsx:234 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:88 |
| A0554 | GET `/api/account/v1/vendors/state/{var}` | api/account/vendors.js:154 · api/purchase/vendor.api.js:94 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:163 |
| A0555 | ? `/api/account/v1/vendors/{var}` | constants/filters/purchaseFilters.js:89 | Check method · DELETE, GET, PUT |
| A0556 | DELETE `/api/account/v1/vendors/{var}` | api/account/vendors.js:62 · api/purchase/vendor.api.js:54 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:55 |
| A0557 | GET `/api/account/v1/vendors/{var}` | api/account/vendors.js:46 · api/purchase/vendor.api.js:23 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:62 |
| A0558 | PUT `/api/account/v1/vendors/{var}` | api/account/vendors.js:57 · api/purchase/vendor.api.js:44 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:46 |
| A0559 | PUT `/api/account/v1/vendors/{var}/activate` | api/account/vendors.js:67 · api/purchase/vendor.api.js:70 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:104 |
| A0560 | GET `/api/account/v1/vendors/{var}/addresses` | features/purchase/components/APInvoiceFormModal.jsx:379 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:181 |
| A0561 | PUT `/api/account/v1/vendors/{var}/deactivate` | api/account/vendors.js:72 · api/purchase/vendor.api.js:62 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:111 |
| A0562 | GET `/api/account/v1/vendors/{var}/ledger` | api/account/vendors.js:88 · api/purchase/vendor.api.js:133 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:118 |
| A0563 | GET `/api/account/v1/vendors/{var}/transactions` | api/account/vendors.js:80 · api/purchase/vendor.api.js:140 | account-main/src/main/java/com/erp/account/modules/vendor/controller/VendorController.java:128 |
| A0564 | GET `/api/account/v2/sales-orders/{var}` | api/sales-crm/sales.api.js:424 · api/sales-crm/sales.api.js:431 | account-main/src/main/java/com/erp/account/modules/salesorder/controller/v2/SalesOrderV2Controller.java:27 |
| A0565 | ? `/api/admin/integrations` | api/common/interceptors.js:195 | Unverified |
| A0566 | ? `/api/admin/integrations/providers` | api/common/interceptors.js:194 | Check method · GET, POST |
| A0567 | ? `/api/admin/providers` | api/common/interceptors.js:196 | Unverified |
| A0568 | ? `/api/auth/` | api/common/interceptors.js:136 | Unverified |
| A0569 | ? `/api/billing` | api/common/interceptors.js:159 | Unverified |
| A0570 | ? `/api/boms` | api/common/interceptors.js:246 | Check method · GET, POST |
| A0571 | ? `/api/communication` | api/common/baseApi.js:80 · api/common/interceptors.js:250 | Unverified |
| A0572 | GET `/api/communication/v1/chat/channels` | features/chat/services/chatApiService.js:24 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:46 |
| A0573 | POST `/api/communication/v1/chat/channels` | features/chat/services/chatApiService.js:42 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:32 |
| A0574 | DELETE `/api/communication/v1/chat/channels/{var}` | features/chat/services/chatApiService.js:122 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:90 |
| A0575 | GET `/api/communication/v1/chat/channels/{var}` | features/chat/services/chatApiService.js:33 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:59 |
| A0576 | PUT `/api/communication/v1/chat/channels/{var}` | features/chat/services/chatApiService.js:109 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:73 |
| A0577 | POST `/api/communication/v1/chat/channels/{var}/leave` | features/chat/services/chatApiService.js:186 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:172 |
| A0578 | GET `/api/communication/v1/chat/channels/{var}/members` | features/chat/services/chatApiService.js:134 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:106 |
| A0579 | POST `/api/communication/v1/chat/channels/{var}/members` | features/chat/services/chatApiService.js:147 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:120 |
| A0580 | DELETE `/api/communication/v1/chat/channels/{var}/members/{var}` | features/chat/services/chatApiService.js:160 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:137 |
| A0581 | PUT `/api/communication/v1/chat/channels/{var}/members/{var}/role` | features/chat/services/chatApiService.js:173 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:154 |
| A0582 | GET `/api/communication/v1/chat/channels/{var}/messages` | features/chat/services/chatApiService.js:55 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:188 |
| A0583 | POST `/api/communication/v1/chat/channels/{var}/messages` | features/chat/services/chatApiService.js:64 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:205 |
| A0584 | PUT `/api/communication/v1/chat/channels/{var}/messages/{var}/status` | features/chat/services/chatApiService.js:82 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:236 |
| A0585 | POST `/api/communication/v1/chat/channels/{var}/read` | features/chat/services/chatApiService.js:73 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:222 |
| A0586 | POST `/api/communication/v1/chat/quotations/event` | features/chat/services/chatApiService.js:100 | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:254 |
| A0587 | GET `/api/communication/v1/notifications` | features/chat/services/chatApiService.js:203 | communication-service/src/main/java/com/erp/communication/notification/controller/NotificationRestController.java:33 |
| A0588 | PATCH `/api/communication/v1/notifications/read-all` | features/chat/services/chatApiService.js:234 | Check method · PUT} |
| A0589 | GET `/api/communication/v1/notifications/unread-count` | features/chat/services/chatApiService.js:212 | communication-service/src/main/java/com/erp/communication/notification/controller/NotificationRestController.java:50 |
| A0590 | PATCH `/api/communication/v1/notifications/{var}/read` | features/chat/services/chatApiService.js:221 | Check method · PUT} |
| A0591 | ? `/api/companies` | api/common/interceptors.js:179 | Check method · GET, POST |
| A0592 | ? `/api/companies/` | api/common/interceptors.js:180 | Check method · GET, POST |
| A0593 | ? `/api/crm` | api/common/interceptors.js:235 | Unverified |
| A0594 | GET `/api/crm/accounts` | api/sales-crm/crm.api.js:139 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmAccountController.java:48 |
| A0595 | POST `/api/crm/accounts` | api/sales-crm/crm.api.js:148 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmAccountController.java:29 |
| A0596 | DELETE `/api/crm/accounts/{var}` | api/sales-crm/crm.api.js:183 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmAccountController.java:71 |
| A0597 | GET `/api/crm/accounts/{var}` | api/sales-crm/crm.api.js:161 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmAccountController.java:39 |
| A0598 | POST `/api/crm/accounts/{var}/onboard-erp` | api/sales-crm/crm.api.js:174 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmAccountController.java:62 |
| A0599 | GET `/api/crm/activities` | api/sales-crm/crm.api.js:440 | sales-crm/src/main/java/com/erp/crm/modules/activity/controller/CrmActivityController.java:37 |
| A0600 | POST `/api/crm/activities` | api/sales-crm/crm.api.js:454 | sales-crm/src/main/java/com/erp/crm/modules/activity/controller/CrmActivityController.java:27 |
| A0601 | GET `/api/crm/admin/defaults` | api/sales-crm/crm.api.js:961 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/AdminCrmDefaultsController.java:27 |
| A0602 | PUT `/api/crm/admin/defaults` | api/sales-crm/crm.api.js:968 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/AdminCrmDefaultsController.java:33 |
| A0603 | POST `/api/crm/admin/defaults/sync-all` | api/sales-crm/crm.api.js:977 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/AdminCrmDefaultsController.java:44 |
| A0604 | GET `/api/crm/automation/logs` | api/sales-crm/crm.api.js:573 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:146 |
| A0605 | POST `/api/crm/automation/restore-defaults` | api/sales-crm/crm.api.js:582 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:38 |
| A0606 | GET `/api/crm/automation/round-robin-pools` | api/sales-crm/crm.api.js:554 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:98 |
| A0607 | POST `/api/crm/automation/round-robin-pools` | api/sales-crm/crm.api.js:563 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:106 |
| A0608 | GET `/api/crm/automation/rules` | api/sales-crm/crm.api.js:517 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:50 |
| A0609 | POST `/api/crm/automation/rules` | api/sales-crm/crm.api.js:525 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:58 |
| A0610 | DELETE `/api/crm/automation/rules/{var}` | api/sales-crm/crm.api.js:545 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:87 |
| A0611 | PUT `/api/crm/automation/rules/{var}` | api/sales-crm/crm.api.js:535 | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:77 |
| A0612 | GET `/api/crm/campaigns` | api/sales-crm/crm.api.js:595 | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:28 |
| A0613 | POST `/api/crm/campaigns` | api/sales-crm/crm.api.js:604 | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:37 |
| A0614 | GET `/api/crm/campaigns/attribution/overview` | api/sales-crm/crm.api.js:632 | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:93 |
| A0615 | GET `/api/crm/campaigns/{var}/attribution` | api/sales-crm/crm.api.js:622 | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:84 |
| A0616 | GET `/api/crm/campaigns/{var}/performance` | api/sales-crm/crm.api.js:614 | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:75 |
| A0617 | GET `/api/crm/communication/calls` | api/sales-crm/crm.api.js:501 | sales-crm/src/main/java/com/erp/crm/modules/communication/controller/CrmCommunicationController.java:60 |
| A0618 | GET `/api/crm/communication/messages` | api/sales-crm/crm.api.js:477 | sales-crm/src/main/java/com/erp/crm/modules/communication/controller/CrmCommunicationController.java:39 |
| A0619 | POST `/api/crm/communication/send` | api/sales-crm/crm.api.js:467 | sales-crm/src/main/java/com/erp/crm/modules/communication/controller/CrmCommunicationController.java:29 |
| A0620 | POST `/api/crm/communication/telephony/cdr` | api/sales-crm/crm.api.js:491 | sales-crm/src/main/java/com/erp/crm/modules/communication/controller/CrmCommunicationController.java:50 |
| A0621 | GET `/api/crm/contacts` | api/sales-crm/crm.api.js:192 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmContactController.java:67 |
| A0622 | POST `/api/crm/contacts` | api/sales-crm/crm.api.js:201 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmContactController.java:29 |
| A0623 | DELETE `/api/crm/contacts/{var}` | api/sales-crm/crm.api.js:221 | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmContactController.java:49 |
| A0624 | PUT `/api/crm/contacts/{var}` | api/sales-crm/crm.api.js:211 | Check method · DELETE, GET, POST} |
| A0625 | GET `/api/crm/dashboard` | api/sales-crm/crm.api.js:797 · api/sales-crm/crm.api.js:805 | sales-crm/src/main/java/com/erp/crm/modules/dashboard/controller/CrmDashboardController.java:25 |
| A0626 | GET `/api/crm/integrations` | api/sales-crm/crm.api.js:662 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:228 |
| A0627 | POST `/api/crm/integrations` | api/sales-crm/crm.api.js:680 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:254 |
| A0628 | GET `/api/crm/integrations/available` | api/sales-crm/crm.api.js:648 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:89 |
| A0629 | POST `/api/crm/integrations/batch-delete` | api/sales-crm/crm.api.js:710 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:209 |
| A0630 | GET `/api/crm/integrations/channels` | api/sales-crm/crm.api.js:655 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:427 |
| A0631 | POST `/api/crm/integrations/connect` | api/sales-crm/crm.api.js:670 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:179 |
| A0632 | GET `/api/crm/integrations/oauth/FACEBOOK/authorize` | api/sales-crm/crm.api.js:732 | Unverified |
| A0633 | POST `/api/crm/integrations/oauth/FACEBOOK/callback` | api/sales-crm/crm.api.js:745 | Unverified |
| A0634 | ? `/api/crm/integrations/providers` | api/common/interceptors.js:193 | Check method · GET, POST |
| A0635 | GET `/api/crm/integrations/providers` | api/sales-crm/crm.api.js:769 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:43 |
| A0636 | POST `/api/crm/integrations/providers` | api/sales-crm/crm.api.js:776 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:60 |
| A0637 | PUT `/api/crm/integrations/providers/{var}` | api/sales-crm/crm.api.js:785 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:72 |
| A0638 | POST `/api/crm/integrations/test-connection` | api/sales-crm/crm.api.js:721 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:168 |
| A0639 | DELETE `/api/crm/integrations/{var}` | api/sales-crm/crm.api.js:690 · api/sales-crm/crm.api.js:700 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:191 |
| A0640 | POST `/api/crm/integrations/{var}/sync` | api/sales-crm/crm.api.js:758 | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:434 |
| A0641 | GET `/api/crm/leads` | api/sales-crm/crm.api.js:14 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:57 |
| A0642 | POST `/api/crm/leads` | api/sales-crm/crm.api.js:40 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:38 |
| A0643 | POST `/api/crm/leads/import` | api/sales-crm/crm.api.js:115 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:125 |
| A0644 | GET `/api/crm/leads/import/batches` | api/sales-crm/crm.api.js:128 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:134 |
| A0645 | POST `/api/crm/leads/merge` | api/sales-crm/crm.api.js:86 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:97 |
| A0646 | DELETE `/api/crm/leads/{var}` | api/sales-crm/crm.api.js:106 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:116 |
| A0647 | GET `/api/crm/leads/{var}` | api/sales-crm/crm.api.js:27 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:48 |
| A0648 | PUT `/api/crm/leads/{var}` | api/sales-crm/crm.api.js:50 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:67 |
| A0649 | POST `/api/crm/leads/{var}/assign` | api/sales-crm/crm.api.js:70 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:87 |
| A0650 | POST `/api/crm/leads/{var}/convert` | api/sales-crm/crm.api.js:96 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:106 |
| A0651 | PATCH `/api/crm/leads/{var}/status` | api/sales-crm/crm.api.js:60 | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:77 |
| A0652 | GET `/api/crm/opportunities` | api/sales-crm/crm.api.js:242 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:54 |
| A0653 | POST `/api/crm/opportunities` | api/sales-crm/crm.api.js:251 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:35 |
| A0654 | GET `/api/crm/opportunities/kanban` | api/sales-crm/crm.api.js:233 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:63 |
| A0655 | POST `/api/crm/opportunities/{var}/close` | api/sales-crm/crm.api.js:277 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:82 |
| A0656 | PATCH `/api/crm/opportunities/{var}/stage` | api/sales-crm/crm.api.js:266 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:72 |
| A0657 | GET `/api/crm/opportunities/{var}/tasks` | api/sales-crm/crm.api.js:287 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:92 |
| A0658 | GET `/api/crm/pipelines` | api/sales-crm/crm.api.js:297 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmPipelineController.java:56 |
| A0659 | POST `/api/crm/pipelines` | api/sales-crm/crm.api.js:314 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmPipelineController.java:27 |
| A0660 | GET `/api/crm/pipelines/{var}` | api/sales-crm/crm.api.js:306 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmPipelineController.java:47 |
| A0661 | PUT `/api/crm/pipelines/{var}` | api/sales-crm/crm.api.js:324 | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmPipelineController.java:37 |
| A0662 | GET `/api/crm/quotations` | api/sales-crm/crm.api.js:337 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:49 |
| A0663 | POST `/api/crm/quotations` | api/sales-crm/crm.api.js:362 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:30 |
| A0664 | GET `/api/crm/quotations/{var}` | api/sales-crm/crm.api.js:349 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:40 |
| A0665 | POST `/api/crm/quotations/{var}/approve` | api/sales-crm/crm.api.js:381 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:67 |
| A0666 | POST `/api/crm/quotations/{var}/convert-to-sales-order` | api/sales-crm/crm.api.js:400 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:86 |
| A0667 | POST `/api/crm/quotations/{var}/reject` | api/sales-crm/crm.api.js:390 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:76 |
| A0668 | POST `/api/crm/quotations/{var}/submit-approval` | api/sales-crm/crm.api.js:372 | sales-crm/src/main/java/com/erp/crm/modules/quotation/controller/CrmQuotationController.java:58 |
| A0669 | GET `/api/crm/settings/company` | api/sales-crm/crm.api.js:813 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:23 |
| A0670 | PUT `/api/crm/settings/company` | api/sales-crm/crm.api.js:822 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:31 |
| A0671 | GET `/api/crm/settings/lead-sources` | api/sales-crm/crm.api.js:877 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:77 |
| A0672 | POST `/api/crm/settings/lead-sources` | api/sales-crm/crm.api.js:890 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:86 |
| A0673 | DELETE `/api/crm/settings/lead-sources/{var}` | api/sales-crm/crm.api.js:912 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:105 |
| A0674 | PUT `/api/crm/settings/lead-sources/{var}` | api/sales-crm/crm.api.js:901 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:95 |
| A0675 | GET `/api/crm/settings/lead-statuses` | api/sales-crm/crm.api.js:833 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:41 |
| A0676 | POST `/api/crm/settings/lead-statuses` | api/sales-crm/crm.api.js:842 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:49 |
| A0677 | DELETE `/api/crm/settings/lead-statuses/{var}` | api/sales-crm/crm.api.js:864 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:68 |
| A0678 | PUT `/api/crm/settings/lead-statuses/{var}` | api/sales-crm/crm.api.js:853 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:58 |
| A0679 | GET `/api/crm/settings/lost-reasons` | api/sales-crm/crm.api.js:922 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:114 |
| A0680 | GET `/api/crm/settings/tags` | api/sales-crm/crm.api.js:931 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:122 |
| A0681 | POST `/api/crm/settings/tags` | api/sales-crm/crm.api.js:940 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:130 |
| A0682 | DELETE `/api/crm/settings/tags/{var}` | api/sales-crm/crm.api.js:950 | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:140 |
| A0683 | GET `/api/crm/tasks` | api/sales-crm/crm.api.js:412 | sales-crm/src/main/java/com/erp/crm/modules/activity/controller/CrmTaskController.java:48 |
| A0684 | POST `/api/crm/tasks` | api/sales-crm/crm.api.js:421 | sales-crm/src/main/java/com/erp/crm/modules/activity/controller/CrmTaskController.java:29 |
| A0685 | PATCH `/api/crm/tasks/{var}/complete` | api/sales-crm/crm.api.js:431 | sales-crm/src/main/java/com/erp/crm/modules/activity/controller/CrmTaskController.java:72 |
| A0686 | ? `/api/dashboard` | api/common/interceptors.js:242 | Unverified |
| A0687 | GET `/api/dashboard/finance` | services/api.js:36 | Unverified |
| A0688 | ? `/api/expenses` | api/common/interceptors.js:247 | Unverified |
| A0689 | POST `/api/expenses` | api/account/finance.api.js:43 | Unverified |
| A0690 | GET `/api/expenses/company/` | api/account/finance.api.js:36 | Unverified |
| A0691 | ? `/api/finance` | api/common/interceptors.js:230 | Unverified |
| A0692 | ? `/api/fleet` | api/common/interceptors.js:244 | Unverified |
| A0693 | GET `/api/fleet/v1/vehicles` | api/fleet/vehicles.js:4 | Unverified |
| A0694 | ? `/api/gst` | api/common/interceptors.js:248 | Unverified |
| A0695 | ? `/api/health` | api/common/interceptors.js:146 | Unverified |
| A0696 | ? `/api/health/` | api/common/interceptors.js:147 | Unverified |
| A0697 | ? `/api/hr` | api/common/baseApi.js:88 · api/common/interceptors.js:237 | Unverified |
| A0698 | ? `/api/hr/accounting-postings` | features/hr/pages/PayrollPage.jsx:396 | Check method · GET, POST |
| A0699 | POST `/api/hr/accounting-postings/post-run/{var}` | api/hr/hr.api.js:373 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:51 |
| A0700 | POST `/api/hr/accounting-postings/{var}/reverse` | api/hr/hr.api.js:382 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:60 |
| A0701 | POST `/api/hr/attendance-corrections/{var}/submit` | api/hr/hr.api.js:177 | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceCorrectionController.java:52 |
| A0702 | ? `/api/hr/attendance-records` | features/hr/pages/AttendancePage.jsx:349 | Check method · GET, POST |
| A0703 | GET `/api/hr/attendance-records` | api/hr/hr.api.js:396 | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceRecordController.java:34 |
| A0704 | POST `/api/hr/attendance-records/rollup` | api/hr/hr.api.js:267 | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceRecordController.java:60 |
| A0705 | POST `/api/hr/attendance/auto-checkin` | api/hr/hr.api.js:528 | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceAutoCheckInController.java:24 |
| A0706 | POST `/api/hr/attendance/auto-checkout` | api/hr/hr.api.js:538 | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceAutoCheckInController.java:36 |
| A0707 | GET `/api/hr/audit-logs` | api/hr/hr.api.js:348 | hrms-service/src/main/java/com/mark2/hrms/integration/controller/HrmsAuditLogController.java:21 |
| A0708 | GET `/api/hr/audit-logs/{var}` | api/hr/hr.api.js:366 | hrms-service/src/main/java/com/mark2/hrms/integration/controller/HrmsAuditLogController.java:41 |
| A0709 | ? `/api/hr/biometric-devices` | features/hr/pages/AttendancePage.jsx:520 · features/hr/pages/AttendancePage.jsx:546 · features/hr/pages/AttendancePage.jsx:574 | Check method · GET, POST |
| A0710 | ? `/api/hr/branches` | features/hr/pages/AttendancePage.jsx:236 · features/hr/pages/AttendancePage.jsx:285 · features/hr/pages/AttendancePage.jsx:379 · features/hr/pages/AttendancePage.jsx:448 · features/hr/pages/AttendancePage.jsx:482 · features/hr/pages/EmployeeProfile.jsx:187 · features/hr/pages/EmployeeProfile.jsx:188 · features/hr/pages/HrEssPage.jsx:111 · features/hr/pages/HrOrganizationPage.jsx:302 · features/hr/pages/LeaveManagement.jsx:293 · features/hr/pages/WorkforceAllocationPage.jsx:62 | Check method · GET, POST |
| A0711 | GET `/api/hr/codes/preview` | api/hr/hr.api.js:421 | hrms-service/src/main/java/com/mark2/hrms/common/code/CodePreviewController.java:22 |
| A0712 | ? `/api/hr/company-settings` | api/common/baseApi.js:359 | Check method · GET, PUT |
| A0713 | GET `/api/hr/company-settings` | api/hr/hr.api.js:120 | hrms-service/src/main/java/com/mark2/hrms/org/controller/HrCompanySettingsController.java:22 |
| A0714 | PUT `/api/hr/company-settings` | api/hr/hr.api.js:128 | hrms-service/src/main/java/com/mark2/hrms/org/controller/HrCompanySettingsController.java:27 |
| A0715 | PATCH `/api/hr/company-settings/default-shift/{var}` | api/hr/hr.api.js:137 | hrms-service/src/main/java/com/mark2/hrms/org/controller/HrCompanySettingsController.java:33 |
| A0716 | ? `/api/hr/cost-centers` | features/hr/pages/HrOrganizationPage.jsx:310 | Check method · GET, POST |
| A0717 | ? `/api/hr/departments` | features/hr/pages/EmployeeProfile.jsx:189 · features/hr/pages/EmployeeProfile.jsx:190 · features/hr/pages/HrEssPage.jsx:112 · features/hr/pages/HrOrganizationPage.jsx:303 · features/hr/pages/HrOrganizationPage.jsx:344 · features/hr/pages/HrReportsPage.jsx:101 | Check method · GET, POST |
| A0718 | ? `/api/hr/designations` | features/hr/pages/EmployeeProfile.jsx:191 · features/hr/pages/EmployeeProfile.jsx:192 | Check method · GET, POST |
| A0719 | ? `/api/hr/employee-loans` | features/hr/pages/HrLoansFnfPage.jsx:220 | Check method · GET, POST |
| A0720 | ? `/api/hr/employee-salaries` | features/hr/pages/HrLoansFnfPage.jsx:250 | Check method · GET, POST |
| A0721 | ? `/api/hr/employees` | features/hr/pages/AttendancePage.jsx:234 · features/hr/pages/AttendancePage.jsx:284 · features/hr/pages/AttendancePage.jsx:348 · features/hr/pages/AttendancePage.jsx:420 · features/hr/pages/AttendancePage.jsx:449 · features/hr/pages/AttendancePage.jsx:519 · features/hr/pages/AttendancePage.jsx:592 · features/hr/pages/EmployeeList.jsx:164 · features/hr/pages/EmployeeProfile.jsx:90 · features/hr/pages/EmployeeProfile.jsx:122 · features/hr/pages/EmployeeProfile.jsx:153 · features/hr/pages/EmployeeProfile.jsx:184 · features/hr/pages/HrEssPage.jsx:151 · features/hr/pages/HrLoansFnfPage.jsx:110 · features/hr/pages/HrLoansFnfPage.jsx:154 · features/hr/pages/HrLoansFnfPage.jsx:186 · features/hr/pages/HrLoansFnfPage.jsx:249 · features/hr/pages/HrLoansFnfPage.jsx:281 · features/hr/pages/HrOrganizationPage.jsx:304 · features/hr/pages/HrReportsPage.jsx:125 · features/hr/pages/LeaveManagement.jsx:127 · features/hr/pages/LeaveManagement.jsx:162 · features/hr/pages/PayrollPage.jsx:317 · features/hr/pages/PayrollPage.jsx:455 · features/hr/pages/PayrollPage.jsx:658 · features/hr/pages/WorkforceAllocationPage.jsx:61 | Check method · GET, POST |
| A0722 | ? `/api/hr/face-cameras` | features/hr/pages/AttendancePage.jsx:447 | Check method · GET, POST |
| A0723 | POST `/api/hr/face-profiles/{var}/withdraw-consent` | api/hr/hr.api.js:186 | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeFaceProfileController.java:43 |
| A0724 | ? `/api/hr/leave-applications` | features/hr/pages/LeaveManagement.jsx:193 | Check method · GET, POST |
| A0725 | GET `/api/hr/leave-applications` | api/hr/hr.api.js:404 | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveApplicationController.java:27 |
| A0726 | POST `/api/hr/leave-applications/{var}/submit` | api/hr/hr.api.js:204 | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveApplicationController.java:52 |
| A0727 | ? `/api/hr/leave-balances` | features/hr/pages/LeaveManagement.jsx:192 | Check method · GET, POST |
| A0728 | ? `/api/hr/leave-policies` | features/hr/pages/LeaveManagement.jsx:226 | Check method · GET, POST |
| A0729 | ? `/api/hr/leave-types` | features/hr/pages/LeaveManagement.jsx:128 · features/hr/pages/LeaveManagement.jsx:163 | Check method · GET, POST |
| A0730 | ? `/api/hr/payroll-items` | features/hr/pages/HrLoansFnfPage.jsx:221 · features/hr/pages/HrLoansFnfPage.jsx:251 · features/hr/pages/PayrollPage.jsx:352 · features/hr/pages/PayrollPage.jsx:454 | Check method · GET, POST |
| A0731 | ? `/api/hr/payroll-runs` | features/hr/pages/HrLoansFnfPage.jsx:282 · features/hr/pages/HrReportsPage.jsx:110 · features/hr/pages/PayrollPage.jsx:316 · features/hr/pages/PayrollPage.jsx:394 | Check method · GET, POST |
| A0732 | GET `/api/hr/payroll-runs` | api/hr/hr.api.js:412 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:32 |
| A0733 | POST `/api/hr/payroll-runs/{var}/calculate` | api/hr/hr.api.js:251 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:64 |
| A0734 | POST `/api/hr/payroll-runs/{var}/finalize` | api/hr/hr.api.js:259 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:69 |
| A0735 | POST `/api/hr/payroll-runs/{var}/submit` | api/hr/hr.api.js:242 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:74 |
| A0736 | GET `/api/hr/payslips/{var}/pdf` | api/hr/hr.api.js:505 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:64 |
| A0737 | POST `/api/hr/payslips/{var}/send-email` | api/hr/hr.api.js:276 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:77 |
| A0738 | GET `/api/hr/reports/attendance-summary` | api/hr/hr.api.js:286 | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:20 |
| A0739 | GET `/api/hr/reports/leave-register` | api/hr/hr.api.js:299 | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:31 |
| A0740 | GET `/api/hr/reports/payroll-register` | api/hr/hr.api.js:311 | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:41 |
| A0741 | GET `/api/hr/reports/{var}` | api/hr/hr.api.js:333 | Unverified |
| A0742 | POST `/api/hr/requests/{var}/submit` | api/hr/hr.api.js:155 | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrRequestController.java:52 |
| A0743 | POST `/api/hr/salary-advances/{var}/submit` | api/hr/hr.api.js:233 | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryAdvanceController.java:52 |
| A0744 | ? `/api/hr/salary-components` | features/hr/pages/PayrollPage.jsx:353 · features/hr/pages/PayrollPage.jsx:606 | Check method · GET, POST |
| A0745 | ? `/api/hr/salary-structures` | features/hr/pages/PayrollPage.jsx:605 · features/hr/pages/PayrollPage.jsx:659 | Check method · GET, POST |
| A0746 | ? `/api/hr/settings` | api/common/baseApi.js:360 | Unverified |
| A0747 | ? `/api/hr/shifts` | features/hr/pages/AttendancePage.jsx:237 · features/hr/pages/HrOrganizationPage.jsx:443 · features/hr/pages/WorkforceAllocationPage.jsx:63 | Check method · GET, POST |
| A0748 | GET `/api/hr/{var}` | api/hr/hr.api.js:33 | Unverified |
| A0749 | POST `/api/hr/{var}` | api/hr/hr.api.js:67 | Unverified |
| A0750 | DELETE `/api/hr/{var}/{var}` | api/hr/hr.api.js:92 | Unverified |
| A0751 | GET `/api/hr/{var}/{var}` | api/hr/hr.api.js:46 | Unverified |
| A0752 | PUT `/api/hr/{var}/{var}` | api/hr/hr.api.js:79 | Unverified |
| A0753 | ? `/api/inventory` | api/common/baseApi.js:64 · api/common/interceptors.js:231 | Unverified |
| A0754 | GET `/api/inventory/dashboard` | api/inventory/inventory.api.js:87 | inventory/src/main/java/com/erp/inventory/modules/dashboard/controller/InventoryDashboardController.java:21 |
| A0755 | GET `/api/inventory/integration/stock/products` | api/inventory/inventory.api.js:140 · api/inventory/products.js:56 | inventory/src/main/java/com/erp/inventory/modules/integration/stock/controller/StockIntegrationController.java:25 |
| A0756 | ? `/api/inventory/inventory-cost-layers` | routes/SharedCompanyRoutes.jsx:141 · routes/SharedInventoryRoutes.jsx:48 | Check method · GET |
| A0757 | GET `/api/inventory/inventory-cost-layers` | api/inventory/inventoryCostLayers.js:44 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryCostLayerController.java:33 |
| A0758 | POST `/api/inventory/inventory-cost-layers` | api/inventory/inventoryCostLayers.js:68 | Check method · GET |
| A0759 | DELETE `/api/inventory/inventory-cost-layers/{var}` | api/inventory/inventoryCostLayers.js:92 | Check method · GET |
| A0760 | GET `/api/inventory/inventory-cost-layers/{var}` | api/inventory/inventoryCostLayers.js:53 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryCostLayerController.java:25 |
| A0761 | PUT `/api/inventory/inventory-cost-layers/{var}` | api/inventory/inventoryCostLayers.js:83 | Check method · GET |
| A0762 | ? `/api/inventory/inventory-periods` | routes/SharedCompanyRoutes.jsx:143 · routes/SharedInventoryRoutes.jsx:50 | Check method · GET, POST |
| A0763 | GET `/api/inventory/inventory-periods` | api/inventory/inventoryPeriods.js:46 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventoryPeriodController.java:37 |
| A0764 | POST `/api/inventory/inventory-periods` | api/inventory/inventoryPeriods.js:71 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventoryPeriodController.java:25 |
| A0765 | DELETE `/api/inventory/inventory-periods/{var}` | api/inventory/inventoryPeriods.js:96 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventoryPeriodController.java:49 |
| A0766 | GET `/api/inventory/inventory-periods/{var}` | api/inventory/inventoryPeriods.js:55 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventoryPeriodController.java:31 |
| A0767 | PUT `/api/inventory/inventory-periods/{var}` | api/inventory/inventoryPeriods.js:87 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventoryPeriodController.java:43 |
| A0768 | ? `/api/inventory/inventory-snapshots` | routes/SharedCompanyRoutes.jsx:145 · routes/SharedInventoryRoutes.jsx:52 | Check method · GET, POST |
| A0769 | GET `/api/inventory/inventory-snapshots` | api/inventory/inventorySnapshots.js:48 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventorySnapshotController.java:38 |
| A0770 | POST `/api/inventory/inventory-snapshots` | api/inventory/inventorySnapshots.js:71 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventorySnapshotController.java:25 |
| A0771 | DELETE `/api/inventory/inventory-snapshots/{var}` | api/inventory/inventorySnapshots.js:94 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventorySnapshotController.java:50 |
| A0772 | GET `/api/inventory/inventory-snapshots/{var}` | api/inventory/inventorySnapshots.js:57 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventorySnapshotController.java:32 |
| A0773 | PUT `/api/inventory/inventory-snapshots/{var}` | api/inventory/inventorySnapshots.js:85 | inventory/src/main/java/com/erp/inventory/modules/period/controller/InventorySnapshotController.java:44 |
| A0774 | GET `/api/inventory/inventory-stocks` | api/inventory/inventory.api.js:23 · api/inventory/inventory.api.js:110 · api/inventory/inventoryStocks.js:43 | inventory/src/main/java/com/erp/inventory/modules/stock/controller/InventoryStockController.java:31 |
| A0775 | POST `/api/inventory/inventory-stocks` | api/inventory/inventory.api.js:31 · api/inventory/inventoryStocks.js:67 | Check method · GET |
| A0776 | DELETE `/api/inventory/inventory-stocks/{var}` | api/inventory/inventoryStocks.js:91 | Check method · GET |
| A0777 | GET `/api/inventory/inventory-stocks/{var}` | api/inventory/inventoryStocks.js:52 | inventory/src/main/java/com/erp/inventory/modules/stock/controller/InventoryStockController.java:25 |
| A0778 | PUT `/api/inventory/inventory-stocks/{var}` | api/inventory/inventoryStocks.js:82 | Check method · GET |
| A0779 | ? `/api/inventory/inventory-valuations` | routes/SharedCompanyRoutes.jsx:147 · routes/SharedInventoryRoutes.jsx:54 | Check method · GET, POST |
| A0780 | GET `/api/inventory/inventory-valuations` | api/inventory/inventoryValuations.js:47 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryValuationController.java:42 |
| A0781 | POST `/api/inventory/inventory-valuations` | api/inventory/inventoryValuations.js:75 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryValuationController.java:25 |
| A0782 | DELETE `/api/inventory/inventory-valuations/{var}` | api/inventory/inventoryValuations.js:103 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryValuationController.java:62 |
| A0783 | GET `/api/inventory/inventory-valuations/{var}` | api/inventory/inventoryValuations.js:56 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryValuationController.java:34 |
| A0784 | PUT `/api/inventory/inventory-valuations/{var}` | api/inventory/inventoryValuations.js:94 | inventory/src/main/java/com/erp/inventory/modules/valuation/controller/InventoryValuationController.java:52 |
| A0785 | GET `/api/inventory/opening-stocks` | api/inventory/openingStocks.js:45 | inventory/src/main/java/com/erp/inventory/modules/openingstock/controller/OpeningStockController.java:40 |
| A0786 | POST `/api/inventory/opening-stocks` | api/inventory/openingStocks.js:72 | inventory/src/main/java/com/erp/inventory/modules/openingstock/controller/OpeningStockController.java:25 |
| A0787 | DELETE `/api/inventory/opening-stocks/{var}` | api/inventory/openingStocks.js:98 | Check method · GET |
| A0788 | GET `/api/inventory/opening-stocks/{var}` | api/inventory/openingStocks.js:54 | inventory/src/main/java/com/erp/inventory/modules/openingstock/controller/OpeningStockController.java:33 |
| A0789 | PUT `/api/inventory/opening-stocks/{var}` | api/inventory/openingStocks.js:89 | Check method · GET |
| A0790 | ? `/api/inventory/product-batches` | routes/SharedCompanyRoutes.jsx:165 · routes/SharedInventoryRoutes.jsx:72 | Check method · GET, POST |
| A0791 | GET `/api/inventory/product-batches` | api/inventory/manufacturing.api.js:195 · api/inventory/productBatches.js:43 | inventory/src/main/java/com/erp/inventory/modules/batch/controller/ProductBatchController.java:40 |
| A0792 | POST `/api/inventory/product-batches` | api/inventory/productBatches.js:69 | inventory/src/main/java/com/erp/inventory/modules/batch/controller/ProductBatchController.java:25 |
| A0793 | DELETE `/api/inventory/product-batches/{var}` | api/inventory/productBatches.js:95 | inventory/src/main/java/com/erp/inventory/modules/batch/controller/ProductBatchController.java:56 |
| A0794 | GET `/api/inventory/product-batches/{var}` | api/inventory/productBatches.js:52 | inventory/src/main/java/com/erp/inventory/modules/batch/controller/ProductBatchController.java:33 |
| A0795 | PUT `/api/inventory/product-batches/{var}` | api/inventory/productBatches.js:86 | inventory/src/main/java/com/erp/inventory/modules/batch/controller/ProductBatchController.java:48 |
| A0796 | ? `/api/inventory/product-categories` | routes/SharedCompanyRoutes.jsx:169 · routes/SharedInventoryRoutes.jsx:76 | Check method · GET, POST |
| A0797 | GET `/api/inventory/product-categories` | api/inventory/productCategories.js:46 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductCategoryController.java:40 |
| A0798 | POST `/api/inventory/product-categories` | api/inventory/productCategories.js:70 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductCategoryController.java:25 |
| A0799 | DELETE `/api/inventory/product-categories/{var}` | api/inventory/productCategories.js:94 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductCategoryController.java:56 |
| A0800 | GET `/api/inventory/product-categories/{var}` | api/inventory/productCategories.js:55 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductCategoryController.java:33 |
| A0801 | PUT `/api/inventory/product-categories/{var}` | api/inventory/productCategories.js:85 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductCategoryController.java:48 |
| A0802 | ? `/api/inventory/product-prices` | routes/SharedCompanyRoutes.jsx:171 · routes/SharedInventoryRoutes.jsx:78 | Check method · GET, POST |
| A0803 | GET `/api/inventory/product-prices` | api/inventory/productPrices.js:50 | inventory/src/main/java/com/erp/inventory/modules/pricing/controller/ProductPriceController.java:39 |
| A0804 | POST `/api/inventory/product-prices` | api/inventory/productPrices.js:82 | inventory/src/main/java/com/erp/inventory/modules/pricing/controller/ProductPriceController.java:25 |
| A0805 | DELETE `/api/inventory/product-prices/{var}` | api/inventory/productPrices.js:114 | inventory/src/main/java/com/erp/inventory/modules/pricing/controller/ProductPriceController.java:55 |
| A0806 | GET `/api/inventory/product-prices/{var}` | api/inventory/productPrices.js:59 | inventory/src/main/java/com/erp/inventory/modules/pricing/controller/ProductPriceController.java:32 |
| A0807 | PUT `/api/inventory/product-prices/{var}` | api/inventory/productPrices.js:105 | inventory/src/main/java/com/erp/inventory/modules/pricing/controller/ProductPriceController.java:47 |
| A0808 | ? `/api/inventory/product-serials` | routes/SharedCompanyRoutes.jsx:173 · routes/SharedInventoryRoutes.jsx:80 | Check method · GET, POST |
| A0809 | GET `/api/inventory/product-serials` | api/inventory/productSerials.js:39 | inventory/src/main/java/com/erp/inventory/modules/serial/controller/ProductSerialController.java:40 |
| A0810 | POST `/api/inventory/product-serials` | api/inventory/productSerials.js:66 | inventory/src/main/java/com/erp/inventory/modules/serial/controller/ProductSerialController.java:25 |
| A0811 | DELETE `/api/inventory/product-serials/{var}` | api/inventory/productSerials.js:93 | inventory/src/main/java/com/erp/inventory/modules/serial/controller/ProductSerialController.java:56 |
| A0812 | GET `/api/inventory/product-serials/{var}` | api/inventory/productSerials.js:48 | inventory/src/main/java/com/erp/inventory/modules/serial/controller/ProductSerialController.java:33 |
| A0813 | PUT `/api/inventory/product-serials/{var}` | api/inventory/productSerials.js:84 | inventory/src/main/java/com/erp/inventory/modules/serial/controller/ProductSerialController.java:48 |
| A0814 | ? `/api/inventory/product-uoms` | routes/SharedCompanyRoutes.jsx:175 · routes/SharedInventoryRoutes.jsx:82 | Check method · GET, POST |
| A0815 | GET `/api/inventory/product-uoms` | api/inventory/productUoms.js:37 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductUomController.java:39 |
| A0816 | POST `/api/inventory/product-uoms` | api/inventory/productUoms.js:63 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductUomController.java:25 |
| A0817 | DELETE `/api/inventory/product-uoms/{var}` | api/inventory/productUoms.js:89 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductUomController.java:55 |
| A0818 | GET `/api/inventory/product-uoms/{var}` | api/inventory/productUoms.js:46 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductUomController.java:32 |
| A0819 | PUT `/api/inventory/product-uoms/{var}` | api/inventory/productUoms.js:80 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductUomController.java:47 |
| A0820 | ? `/api/inventory/products` | routes/SharedCompanyRoutes.jsx:167 · routes/SharedInventoryRoutes.jsx:74 · metadata/resourceRegistry.js:1060 | Check method · GET, POST |
| A0821 | GET `/api/inventory/products` | api/inventory/inventory.api.js:99 · api/inventory/products.js:41 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductController.java:43 |
| A0822 | POST `/api/inventory/products` | api/inventory/products.js:96 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductController.java:27 |
| A0823 | ? `/api/inventory/products/:id` | metadata/resourceRegistry.js:1061 | Unverified |
| A0824 | DELETE `/api/inventory/products/{var}` | api/inventory/products.js:136 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductController.java:58 |
| A0825 | GET `/api/inventory/products/{var}` | api/inventory/products.js:65 · features/inventory/pages/GenericEntityDetails.jsx:156 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductController.java:35 |
| A0826 | PUT `/api/inventory/products/{var}` | api/inventory/products.js:127 | inventory/src/main/java/com/erp/inventory/modules/product/controller/ProductController.java:50 |
| A0827 | GET `/api/inventory/stock-adjustments` | api/inventory/stockAdjustments.js:38 | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:40 |
| A0828 | POST `/api/inventory/stock-adjustments` | api/inventory/stockAdjustments.js:78 | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:25 |
| A0829 | DELETE `/api/inventory/stock-adjustments/{var}` | api/inventory/stockAdjustments.js:118 | Check method · GET |
| A0830 | GET `/api/inventory/stock-adjustments/{var}` | api/inventory/stockAdjustments.js:47 | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:33 |
| A0831 | PUT `/api/inventory/stock-adjustments/{var}` | api/inventory/stockAdjustments.js:109 | Check method · GET |
| A0832 | ? `/api/inventory/stock-movement-lines` | routes/SharedCompanyRoutes.jsx:157 · routes/SharedInventoryRoutes.jsx:64 | Check method · GET |
| A0833 | GET `/api/inventory/stock-movement-lines` | api/inventory/stockMovementLines.js:38 | inventory/src/main/java/com/erp/inventory/modules/stock/controller/StockMovementLineController.java:32 |
| A0834 | POST `/api/inventory/stock-movement-lines` | api/inventory/stockMovementLines.js:73 | Check method · GET |
| A0835 | DELETE `/api/inventory/stock-movement-lines/{var}` | api/inventory/stockMovementLines.js:108 | Check method · GET |
| A0836 | GET `/api/inventory/stock-movement-lines/{var}` | api/inventory/stockMovementLines.js:47 | inventory/src/main/java/com/erp/inventory/modules/stock/controller/StockMovementLineController.java:25 |
| A0837 | PUT `/api/inventory/stock-movement-lines/{var}` | api/inventory/stockMovementLines.js:99 | Check method · GET |
| A0838 | ? `/api/inventory/stock-movements` | routes/SharedCompanyRoutes.jsx:155 · routes/SharedInventoryRoutes.jsx:62 | Check method · GET |
| A0839 | GET `/api/inventory/stock-movements` | api/inventory/stockMovements.js:38 | inventory/src/main/java/com/erp/inventory/modules/stock/controller/StockMovementController.java:36 |
| A0840 | POST `/api/inventory/stock-movements` | api/inventory/stockMovements.js:71 | Check method · GET |
| A0841 | DELETE `/api/inventory/stock-movements/{var}` | api/inventory/stockMovements.js:104 | Check method · GET |
| A0842 | GET `/api/inventory/stock-movements/{var}` | api/inventory/stockMovements.js:47 | inventory/src/main/java/com/erp/inventory/modules/stock/controller/StockMovementController.java:29 |
| A0843 | PUT `/api/inventory/stock-movements/{var}` | api/inventory/stockMovements.js:95 | Check method · GET |
| A0844 | ? `/api/inventory/stock-reservations` | routes/SharedCompanyRoutes.jsx:159 · routes/SharedInventoryRoutes.jsx:66 | Check method · GET, POST |
| A0845 | GET `/api/inventory/stock-reservations` | api/inventory/stockReservations.js:39 | inventory/src/main/java/com/erp/inventory/modules/reservation/controller/StockReservationController.java:87 |
| A0846 | POST `/api/inventory/stock-reservations` | api/inventory/stockReservations.js:71 | inventory/src/main/java/com/erp/inventory/modules/reservation/controller/StockReservationController.java:31 |
| A0847 | DELETE `/api/inventory/stock-reservations/{var}` | api/inventory/stockReservations.js:103 | Check method · GET |
| A0848 | GET `/api/inventory/stock-reservations/{var}` | api/inventory/stockReservations.js:48 | inventory/src/main/java/com/erp/inventory/modules/reservation/controller/StockReservationController.java:79 |
| A0849 | PUT `/api/inventory/stock-reservations/{var}` | api/inventory/stockReservations.js:94 | Check method · GET |
| A0850 | POST `/api/inventory/stock-reservations/{var}/consume` | api/inventory/stockReservations.js:125 | inventory/src/main/java/com/erp/inventory/modules/reservation/controller/StockReservationController.java:70 |
| A0851 | POST `/api/inventory/stock-reservations/{var}/release` | api/inventory/stockReservations.js:112 | inventory/src/main/java/com/erp/inventory/modules/reservation/controller/StockReservationController.java:62 |
| A0852 | GET `/api/inventory/stock-transfer-lines` | api/inventory/stockTransferLines.js:44 | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferLineController.java:33 |
| A0853 | GET `/api/inventory/stock-transfer-lines/{var}` | api/inventory/stockTransferLines.js:54 | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferLineController.java:25 |
| A0854 | GET `/api/inventory/stock-transfers` | api/inventory/inventory.api.js:68 · api/inventory/stockTransfers.js:39 | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:41 |
| A0855 | POST `/api/inventory/stock-transfers` | api/inventory/inventory.api.js:76 · api/inventory/stockTransfers.js:72 | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:25 |
| A0856 | DELETE `/api/inventory/stock-transfers/{var}` | api/inventory/stockTransfers.js:105 | Check method · GET |
| A0857 | GET `/api/inventory/stock-transfers/{var}` | api/inventory/stockTransfers.js:48 | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:33 |
| A0858 | PUT `/api/inventory/stock-transfers/{var}` | api/inventory/stockTransfers.js:96 | Check method · GET |
| A0859 | POST `/api/inventory/stock-transfers/{var}/reverse` | api/inventory/stockTransfers.js:114 | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:50 |
| A0860 | ? `/api/inventory/unit-of-measures` | routes/SharedCompanyRoutes.jsx:136 · routes/SharedInventoryRoutes.jsx:42 | Check method · GET, POST |
| A0861 | GET `/api/inventory/unit-of-measures` | api/inventory/unitOfMeasures.js:51 | inventory/src/main/java/com/erp/inventory/modules/product/controller/UnitOfMeasureController.java:39 |
| A0862 | POST `/api/inventory/unit-of-measures` | api/inventory/unitOfMeasures.js:79 | inventory/src/main/java/com/erp/inventory/modules/product/controller/UnitOfMeasureController.java:25 |
| A0863 | DELETE `/api/inventory/unit-of-measures/{var}` | api/inventory/unitOfMeasures.js:104 | inventory/src/main/java/com/erp/inventory/modules/product/controller/UnitOfMeasureController.java:55 |
| A0864 | GET `/api/inventory/unit-of-measures/{var}` | api/inventory/unitOfMeasures.js:61 | inventory/src/main/java/com/erp/inventory/modules/product/controller/UnitOfMeasureController.java:32 |
| A0865 | PUT `/api/inventory/unit-of-measures/{var}` | api/inventory/unitOfMeasures.js:95 | inventory/src/main/java/com/erp/inventory/modules/product/controller/UnitOfMeasureController.java:47 |
| A0866 | GET `/api/inventory/warehouse-locations` | api/inventory/inventory.api.js:125 · api/inventory/warehouseLocations.js:60 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseLocationController.java:40 |
| A0867 | POST `/api/inventory/warehouse-locations` | api/inventory/warehouseLocations.js:88 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseLocationController.java:25 |
| A0868 | DELETE `/api/inventory/warehouse-locations/{var}` | api/inventory/warehouseLocations.js:114 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseLocationController.java:56 |
| A0869 | GET `/api/inventory/warehouse-locations/{var}` | api/inventory/warehouseLocations.js:70 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseLocationController.java:33 |
| A0870 | PUT `/api/inventory/warehouse-locations/{var}` | api/inventory/warehouseLocations.js:105 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseLocationController.java:48 |
| A0871 | ? `/api/inventory/warehouses` | metadata/resourceRegistry.js:1137 | Check method · GET, POST |
| A0872 | GET `/api/inventory/warehouses` | api/inventory/inventory.api.js:48 · api/inventory/warehouses.js:66 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseController.java:43 |
| A0873 | POST `/api/inventory/warehouses` | api/inventory/inventory.api.js:57 · api/inventory/warehouses.js:95 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseController.java:29 |
| A0874 | ? `/api/inventory/warehouses/:id` | metadata/resourceRegistry.js:1138 | Unverified |
| A0875 | DELETE `/api/inventory/warehouses/{var}` | api/inventory/warehouses.js:122 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseController.java:59 |
| A0876 | GET `/api/inventory/warehouses/{var}` | api/inventory/warehouses.js:77 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseController.java:36 |
| A0877 | PUT `/api/inventory/warehouses/{var}` | api/inventory/warehouses.js:112 | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseController.java:51 |
| A0878 | ? `/api/leads` | api/common/interceptors.js:236 | Unverified |
| A0879 | ? `/api/legacy/token/` | api/common/interceptors.js:138 | Unverified |
| A0880 | ? `/api/manufacturing` | api/common/interceptors.js:245 | Unverified |
| A0881 | GET `/api/manufacturing/boms` | api/inventory/manufacturing.api.js:151 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:43 |
| A0882 | POST `/api/manufacturing/boms` | api/inventory/manufacturing.api.js:173 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:27 |
| A0883 | DELETE `/api/manufacturing/boms/{var}` | api/inventory/manufacturing.api.js:278 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:62 |
| A0884 | GET `/api/manufacturing/boms/{var}` | api/inventory/manufacturing.api.js:166 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:37 |
| A0885 | PUT `/api/manufacturing/boms/{var}` | api/inventory/manufacturing.api.js:269 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:32 |
| A0886 | GET `/api/manufacturing/boms/{var}/items` | api/inventory/manufacturing.api.js:286 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:73 |
| A0887 | POST `/api/manufacturing/boms/{var}/items` | api/inventory/manufacturing.api.js:299 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:78 |
| A0888 | DELETE `/api/manufacturing/boms/{var}/items/{var}` | api/inventory/manufacturing.api.js:308 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:85 |
| A0889 | GET `/api/manufacturing/boms/{var}/revisions` | api/inventory/manufacturing.api.js:316 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:68 |
| A0890 | POST `/api/manufacturing/boms/{var}/submit` | api/inventory/manufacturing.api.js:183 | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:48 |
| A0891 | ? `/api/manufacturing/production-orders` | features/hr/pages/WorkforceAllocationPage.jsx:65 | Check method · GET, POST |
| A0892 | POST `/api/manufacturing/production-orders` | api/inventory/manufacturing.api.js:59 · api/inventory/manufacturing.api.js:69 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:54 |
| A0893 | ? `/api/manufacturing/production-orders/company/{var}` | api/inventory/manufacturing.api.js:19 | Check method · GET |
| A0894 | GET `/api/manufacturing/production-orders/{var}` | api/inventory/manufacturing.api.js:52 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:23 |
| A0895 | POST `/api/manufacturing/production-orders/{var}/approve` | api/inventory/manufacturing.api.js:88 · api/inventory/manufacturing.api.js:128 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:81 |
| A0896 | POST `/api/manufacturing/production-orders/{var}/complete` | api/inventory/manufacturing.api.js:234 | manufacturing/src/main/java/com/erp/manufacturing/completion/controller/ProductionCompletionController.java:26 |
| A0897 | POST `/api/manufacturing/production-orders/{var}/consume-material` | api/inventory/manufacturing.api.js:225 | manufacturing/src/main/java/com/erp/manufacturing/consumption/controller/MaterialConsumptionController.java:23 |
| A0898 | GET `/api/manufacturing/production-orders/{var}/material-availability` | api/inventory/manufacturing.api.js:210 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderInventoryController.java:26 |
| A0899 | GET `/api/manufacturing/production-orders/{var}/materials` | api/inventory/manufacturing.api.js:243 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:42 |
| A0900 | GET `/api/manufacturing/production-orders/{var}/outputs` | api/inventory/manufacturing.api.js:256 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:48 |
| A0901 | POST `/api/manufacturing/production-orders/{var}/reject` | api/inventory/manufacturing.api.js:104 · api/inventory/manufacturing.api.js:134 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:87 |
| A0902 | POST `/api/manufacturing/production-orders/{var}/release` | api/inventory/manufacturing.api.js:96 · api/inventory/manufacturing.api.js:116 · api/inventory/manufacturing.api.js:140 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:94 |
| A0903 | POST `/api/manufacturing/production-orders/{var}/reserve` | api/inventory/manufacturing.api.js:217 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderInventoryController.java:32 |
| A0904 | POST `/api/manufacturing/production-orders/{var}/submit` | api/inventory/manufacturing.api.js:79 · api/inventory/manufacturing.api.js:122 | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:69 |
| A0905 | ? `/api/organization` | api/common/interceptors.js:186 · api/sso/organizationSettings.api.js:16 · api/sso/roleTemplate.api.js:13 | Unverified |
| A0906 | GET `/api/organization/companies` | api/sso/organizationSettings.api.js:108 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:99 |
| A0907 | POST `/api/organization/companies` | api/sso/organizationSettings.api.js:112 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:106 |
| A0908 | DELETE `/api/organization/companies/{var}` | api/sso/organizationSettings.api.js:130 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:130 |
| A0909 | GET `/api/organization/companies/{var}` | api/sso/organizationSettings.api.js:119 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:114 |
| A0910 | PUT `/api/organization/companies/{var}` | api/sso/organizationSettings.api.js:123 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:121 |
| A0911 | GET `/api/organization/companies/{var}/modules` | api/sso/organizationSettings.api.js:163 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:174 |
| A0912 | PUT `/api/organization/companies/{var}/modules` | api/sso/organizationSettings.api.js:167 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:181 |
| A0913 | GET `/api/organization/login-portal` | api/sso/organizationSettings.api.js:70 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:50 |
| A0914 | GET `/api/organization/modules` | api/sso/organizationSettings.api.js:152 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:159 |
| A0915 | PUT `/api/organization/modules` | api/sso/organizationSettings.api.js:156 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:166 |
| A0916 | GET `/api/organization/permissions/catalog` | api/sso/roleTemplate.api.js:170 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationPermissionController.java:33 |
| A0917 | GET `/api/organization/permissions/matrix` | api/sso/roleTemplate.api.js:177 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationPermissionController.java:42 |
| A0918 | GET `/api/organization/profile` | api/sso/organizationSettings.api.js:55 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:31 |
| A0919 | PUT `/api/organization/profile` | api/sso/organizationSettings.api.js:59 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:38 |
| A0920 | GET `/api/organization/regional-settings` | api/sso/organizationSettings.api.js:78 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:61 |
| A0921 | PUT `/api/organization/regional-settings` | api/sso/organizationSettings.api.js:82 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:68 |
| A0922 | GET `/api/organization/role-templates` | api/sso/roleTemplate.api.js:61 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:36 |
| A0923 | POST `/api/organization/role-templates` | api/sso/roleTemplate.api.js:75 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:55 |
| A0924 | GET `/api/organization/role-templates/compare` | api/sso/roleTemplate.api.js:149 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:130 |
| A0925 | POST `/api/organization/role-templates/import` | api/sso/roleTemplate.api.js:159 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:140 |
| A0926 | DELETE `/api/organization/role-templates/{var}` | api/sso/roleTemplate.api.js:117 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:98 |
| A0927 | GET `/api/organization/role-templates/{var}` | api/sso/roleTemplate.api.js:68 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:45 |
| A0928 | PUT `/api/organization/role-templates/{var}` | api/sso/roleTemplate.api.js:86 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:65 |
| A0929 | POST `/api/organization/role-templates/{var}/apply` | api/sso/roleTemplate.api.js:138 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:119 |
| A0930 | POST `/api/organization/role-templates/{var}/duplicate` | api/sso/roleTemplate.api.js:97 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:76 |
| A0931 | POST `/api/organization/role-templates/{var}/preview` | api/sso/roleTemplate.api.js:127 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:108 |
| A0932 | PATCH `/api/organization/role-templates/{var}/status` | api/sso/roleTemplate.api.js:107 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:87 |
| A0933 | GET `/api/organization/security` | api/sso/organizationSettings.api.js:93 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:80 |
| A0934 | PUT `/api/organization/security` | api/sso/organizationSettings.api.js:97 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:87 |
| A0935 | GET `/api/organization/subscription` | api/sso/organizationSettings.api.js:140 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:141 |
| A0936 | GET `/api/organization/subscription/usage` | api/sso/organizationSettings.api.js:144 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:148 |
| A0937 | ? `/api/payroll` | api/common/interceptors.js:238 | Unverified |
| A0938 | ? `/api/purchase` | api/common/interceptors.js:232 | Unverified |
| A0939 | ? `/api/reports` | api/common/interceptors.js:243 | Unverified |
| A0940 | ? `/api/sales` | api/common/interceptors.js:233 | Unverified |
| A0941 | ? `/api/sales-crm` | api/common/interceptors.js:234 | Unverified |
| A0942 | POST `/api/sales/sales-orders` | api/sales-crm/sales.api.js:438 | Check method · GET |
| A0943 | ? `/api/settings` | api/common/interceptors.js:249 | Check method · GET, PUT |
| A0944 | ? `/api/settings/` | api/common/interceptors.js:439 | Check method · GET, PUT |
| A0945 | ? `/api/settings/general` | api/common/interceptors.js:443 | Check method · GET, PUT |
| A0946 | GET `/api/settings/general` | api/sso/settings.api.js:15 · features/settings/services/generalSettingsApi.js:13 | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:79 |
| A0947 | PUT `/api/settings/general` | api/sso/settings.api.js:20 · features/settings/services/generalSettingsApi.js:26 | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:86 |
| A0948 | ? `/api/settings/localization` | api/common/interceptors.js:442 | Check method · GET, PUT |
| A0949 | GET `/api/settings/localization` | api/sso/settings.api.js:35 · features/settings/services/generalSettingsApi.js:67 | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:56 |
| A0950 | PUT `/api/settings/localization` | api/sso/settings.api.js:40 · features/settings/services/generalSettingsApi.js:80 | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:63 |
| A0951 | ? `/api/settings/organization` | api/common/interceptors.js:441 | Check method · GET, PUT |
| A0952 | GET `/api/settings/organization` | api/sso/settings.api.js:25 · features/settings/services/generalSettingsApi.js:40 | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:33 |
| A0953 | PUT `/api/settings/organization` | api/sso/settings.api.js:30 · features/settings/services/generalSettingsApi.js:53 | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:40 |
| A0954 | ? `/api/settings/{var}` | api/common/interceptors.js:445 | Unverified |
| A0955 | GET `/api/settings/{var}` | api/sso/settings.api.js:5 | Unverified |
| A0956 | PUT `/api/settings/{var}` | api/sso/settings.api.js:10 | Unverified |
| A0957 | ? `/api/sso` | api/common/baseApi.js:48 · api/common/interceptors.js:135 | Check method · GET |
| A0958 | ? `/api/sso/` | api/common/interceptors.js:134 | Check method · GET |
| A0959 | ? `/api/sso/admin` | api/common/baseApi.js:16 | Unverified |
| A0960 | GET `/api/sso/admin/audit-logs` | api/sso/organization.api.js:377 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAuditLogController.java:22 |
| A0961 | GET `/api/sso/admin/dashboard` | api/sso/organization.api.js:338 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformDashboardController.java:19 |
| A0962 | GET `/api/sso/admin/organizations` | api/sso/organization.api.js:78 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:27 |
| A0963 | DELETE `/api/sso/admin/organizations/{var}` | api/sso/organization.api.js:151 | Check method · GET |
| A0964 | GET `/api/sso/admin/organizations/{var}` | api/sso/organization.api.js:103 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:40 |
| A0965 | PUT `/api/sso/admin/organizations/{var}` | api/sso/organization.api.js:141 | Check method · GET |
| A0966 | GET `/api/sso/admin/organizations/{var}/audit-logs` | api/sso/organization.api.js:303 | Unverified |
| A0967 | GET `/api/sso/admin/organizations/{var}/companies` | api/sso/organization.api.js:196 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:56 |
| A0968 | ? `/api/sso/admin/organizations/{var}/invoices` | constants/subscriptionConstants.js:47 | Check method · GET |
| A0969 | GET `/api/sso/admin/organizations/{var}/invoices` | api/sso/organization.api.js:244 · api/sso/subscriptionPlan.api.js:118 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:80 |
| A0970 | GET `/api/sso/admin/organizations/{var}/members` | api/sso/organization.api.js:170 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:48 |
| A0971 | POST `/api/sso/admin/organizations/{var}/members` | api/sso/organization.api.js:471 | Check method · GET |
| A0972 | GET `/api/sso/admin/organizations/{var}/modules` | api/sso/organization.api.js:254 | Unverified |
| A0973 | POST `/api/sso/admin/organizations/{var}/modules` | api/sso/organization.api.js:484 | Unverified |
| A0974 | ? `/api/sso/admin/organizations/{var}/payments` | constants/subscriptionConstants.js:46 | Check method · GET |
| A0975 | GET `/api/sso/admin/organizations/{var}/payments` | api/sso/organization.api.js:234 · api/sso/subscriptionPlan.api.js:113 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:72 |
| A0976 | GET `/api/sso/admin/organizations/{var}/roles` | api/sso/organization.api.js:279 | Unverified |
| A0977 | PATCH `/api/sso/admin/organizations/{var}/status` | api/sso/organization.api.js:160 | Unverified |
| A0978 | ? `/api/sso/admin/organizations/{var}/subscription` | constants/subscriptionConstants.js:45 | Check method · GET |
| A0979 | GET `/api/sso/admin/organizations/{var}/subscription` | api/sso/organization.api.js:224 · api/sso/subscriptionPlan.api.js:108 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformOrganizationController.java:64 |
| A0980 | ? `/api/sso/admin/role-templates` | features/super-admin/api/roleTemplatesApi.js:3 | Check method · GET, POST |
| A0981 | GET `/api/sso/admin/role-templates/permissions` | features/super-admin/api/roleTemplatesApi.js:9 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:31 |
| A0982 | POST `/api/sso/admin/role-templates/permissions` | features/super-admin/api/roleTemplatesApi.js:10 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:36 |
| A0983 | POST `/api/sso/admin/role-templates/sync-all` | features/super-admin/api/roleTemplatesApi.js:15 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:70 |
| A0984 | DELETE `/api/sso/admin/role-templates/{var}` | features/super-admin/api/roleTemplatesApi.js:14 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:64 |
| A0985 | PUT `/api/sso/admin/role-templates/{var}` | features/super-admin/api/roleTemplatesApi.js:12 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:52 |
| A0986 | PATCH `/api/sso/admin/role-templates/{var}/toggle-active` | features/super-admin/api/roleTemplatesApi.js:13 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:59 |
| A0987 | GET `/api/sso/admin/support-sessions` | api/sso/organization.api.js:431 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformSupportController.java:37 |
| A0988 | POST `/api/sso/admin/support-sessions` | api/sso/organization.api.js:441 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformSupportController.java:24 |
| A0989 | POST `/api/sso/admin/support-sessions/{var}/mutate` | api/sso/organization.api.js:461 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformSupportController.java:69 |
| A0990 | POST `/api/sso/admin/support-sessions/{var}/revoke` | api/sso/organization.api.js:451 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformSupportController.java:48 |
| A0991 | ? `/api/sso/admin/token/refresh` | api/common/interceptors.js:699 · api/common/moduleRegistry.js:149 | Check method · POST |
| A0992 | POST `/api/sso/admin/token/refresh` | api/sso/token.js:21 · features/auth/services/authApi.js:186 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:462 |
| A0993 | ? `/api/sso/admin/user-manual` | features/super-admin/api/userManualApi.js:3 | Unverified |
| A0994 | POST `/api/sso/admin/user-manual/files` | features/super-admin/api/userManualApi.js:15 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:64 |
| A0995 | DELETE `/api/sso/admin/user-manual/files/{var}` | features/super-admin/api/userManualApi.js:17 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:80 |
| A0996 | PUT `/api/sso/admin/user-manual/files/{var}` | features/super-admin/api/userManualApi.js:16 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:72 |
| A0997 | POST `/api/sso/admin/user-manual/folders` | features/super-admin/api/userManualApi.js:11 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:39 |
| A0998 | DELETE `/api/sso/admin/user-manual/folders/{var}` | features/super-admin/api/userManualApi.js:14 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:55 |
| A0999 | PUT `/api/sso/admin/user-manual/folders/{var}` | features/super-admin/api/userManualApi.js:12 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:47 |
| A1000 | POST `/api/sso/admin/user-manual/sync-all` | features/super-admin/api/userManualApi.js:19 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:87 |
| A1001 | GET `/api/sso/admin/user-manual/tree` | features/super-admin/api/userManualApi.js:10 | ERP_System/src/main/java/com/erp/auth_service/controller/PlatformUserManualController.java:33 |
| A1002 | POST `/api/sso/auth/admin-login` | api/sso/auth.js:15 · features/auth/services/authApi.js:22 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:150 |
| A1003 | POST `/api/sso/auth/forgot-password` | api/sso/auth.js:98 | Unverified |
| A1004 | POST `/api/sso/auth/login` | api/sso/auth.js:9 · features/auth/services/authApi.js:12 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:71 |
| A1005 | POST `/api/sso/auth/logout` | api/sso/auth.js:21 · features/auth/services/authApi.js:32 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:212 |
| A1006 | ? `/api/sso/auth/me` | constants/subscriptionConstants.js:48 · api/common/baseApi.js:328 | Check method · GET |
| A1007 | GET `/api/sso/auth/me` | api/sso/auth.js:47 · features/auth/services/authApi.js:109 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:299 |
| A1008 | POST `/api/sso/auth/register` | api/sso/auth.js:27 · features/auth/services/authApi.js:41 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:63 |
| A1009 | POST `/api/sso/auth/reset-password` | api/sso/auth.js:103 | Unverified |
| A1010 | POST `/api/sso/auth/select-company` | features/auth/services/authApi.js:69 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:90 |
| A1011 | POST `/api/sso/auth/switch-company` | features/auth/services/authApi.js:79 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:110 |
| A1012 | GET `/api/sso/auth/verify-email` | api/sso/auth.js:108 | Unverified |
| A1013 | GET `/api/sso/authorize` | api/sso/authorization.js:14 · features/auth/services/authApi.js:237 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:602 |
| A1014 | ? `/api/sso/billing` | api/common/interceptors.js:160 | Unverified |
| A1015 | POST `/api/sso/billing/v1/checkout/create-order` | api/billing/billingApi.js:17 | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:95 |
| A1016 | POST `/api/sso/billing/v1/checkout/verify` | api/billing/billingApi.js:23 | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:187 |
| A1017 | POST `/api/sso/billing/v1/enterprise/inquiry` | api/billing/billingApi.js:29 | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:263 |
| A1018 | GET `/api/sso/billing/v1/plans` | api/billing/billingApi.js:5 | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:53 |
| A1019 | POST `/api/sso/billing/v1/trial/start` | api/billing/billingApi.js:11 | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:88 |
| A1020 | ? `/api/sso/company` | api/common/baseApi.js:40 · api/common/interceptors.js:183 | Check method · GET, POST |
| A1021 | GET `/api/sso/company` | services/api.js:14 · api/sso/company.api.js:15 · api/sso/company.js:12 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:65 |
| A1022 | POST `/api/sso/company` | api/sso/company.api.js:198 · api/sso/company.js:32 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:29 |
| A1023 | ? `/api/sso/company-modules` | api/common/interceptors.js:170 | Check method · GET, POST |
| A1024 | GET `/api/sso/company-modules` | api/sso/companyModule.api.js:15 · api/sso/companyModules.js:11 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:67 |
| A1025 | POST `/api/sso/company-modules` | api/sso/companyModule.api.js:98 · api/sso/companyModules.js:31 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:31 |
| A1026 | GET `/api/sso/company-modules/company/{var}` | api/sso/companyModule.api.js:54 · api/sso/companyModule.api.js:72 · features/users/components/UserCreateEditModal.jsx:110 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:49 |
| A1027 | GET `/api/sso/company-modules/company/{var}{var}` | api/sso/companyModules.js:26 | Unverified |
| A1028 | DELETE `/api/sso/company-modules/{var}` | api/sso/companyModule.api.js:149 · api/sso/companyModules.js:46 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:89 |
| A1029 | GET `/api/sso/company-modules/{var}` | api/sso/companyModule.api.js:90 · api/sso/companyModules.js:16 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:60 |
| A1030 | PUT `/api/sso/company-modules/{var}` | api/sso/companyModule.api.js:114 · api/sso/companyModules.js:36 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:40 |
| A1031 | PATCH `/api/sso/company-modules/{var}/status` | api/sso/companyModule.api.js:133 · api/sso/companyModules.js:41 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyModuleController.java:80 |
| A1032 | ? `/api/sso/company-subscriptions` | api/common/interceptors.js:156 | Unverified |
| A1033 | ? `/api/sso/company-subscriptions/company/{var}` | constants/subscriptionConstants.js:44 | Check method · GET |
| A1034 | GET `/api/sso/company-subscriptions/company/{var}` | api/sso/subscriptionPlan.api.js:67 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanySubscriptionController.java:45 |
| A1035 | ? `/api/sso/company-subscriptions/current` | constants/subscriptionConstants.js:43 | Check method · GET |
| A1036 | GET `/api/sso/company-subscriptions/current` | api/sso/subscriptionPlan.api.js:62 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanySubscriptionController.java:35 |
| A1037 | ? `/api/sso/company/` | api/common/interceptors.js:184 | Check method · GET, POST |
| A1038 | GET `/api/sso/company/code/{var}` | api/sso/company.api.js:130 · api/sso/company.js:22 · features/users/components/UserCreateEditModal.jsx:26 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:58 |
| A1039 | GET `/api/sso/company/open` | api/sso/company.api.js:68 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:101 |
| A1040 | DELETE `/api/sso/company/{var}` | api/sso/company.api.js:258 · api/sso/company.js:47 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:84 |
| A1041 | GET `/api/sso/company/{var}` | services/api.js:22 · api/sso/company.api.js:93 · api/sso/company.js:17 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:51 |
| A1042 | PUT `/api/sso/company/{var}` | api/sso/company.api.js:245 · api/sso/company.js:42 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:41 |
| A1043 | PATCH `/api/sso/company/{var}/status` | api/sso/company.api.js:310 | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:93 |
| A1044 | GET `/api/sso/dashboard/{var}` | api/sso/dashboard.js:10 | ERP_System/src/main/java/com/erp/auth_service/controller/DashboardController.java:24 |
| A1045 | ? `/api/sso/features` | api/common/interceptors.js:167 | Check method · GET, POST |
| A1046 | GET `/api/sso/features` | api/sso/feature.js:17 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:40 |
| A1047 | POST `/api/sso/features` | api/sso/feature.js:48 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:71 |
| A1048 | GET `/api/sso/features/actions` | api/sso/feature.js:106 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:49 |
| A1049 | GET `/api/sso/features/user/{var}` | api/sso/feature.js:154 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:108 |
| A1050 | GET `/api/sso/features/user/{var}/active` | api/sso/feature.js:166 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:122 |
| A1051 | POST `/api/sso/features/user/{var}/grant` | api/sso/feature.js:183 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:135 |
| A1052 | POST `/api/sso/features/user/{var}/revoke` | api/sso/feature.js:205 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:153 |
| A1053 | PUT `/api/sso/features/user/{var}/sync` | api/sso/feature.js:225 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:171 |
| A1054 | DELETE `/api/sso/features/{var}` | api/sso/feature.js:128 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:96 |
| A1055 | GET `/api/sso/features/{var}` | api/sso/feature.js:28 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:62 |
| A1056 | PUT `/api/sso/features/{var}` | api/sso/feature.js:95 | ERP_System/src/main/java/com/erp/auth_service/controller/FeatureController.java:83 |
| A1057 | ? `/api/sso/module` | constants/subscriptionConstants.js:49 · api/common/interceptors.js:168 | Check method · GET, POST |
| A1058 | GET `/api/sso/module` | api/sso/module.js:25 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:41 |
| A1059 | POST `/api/sso/module` | api/sso/module.js:41 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:32 |
| A1060 | ? `/api/sso/module-routes` | api/common/interceptors.js:169 | Check method · GET, POST |
| A1061 | GET `/api/sso/module-routes` | api/sso/moduleRoutes.js:15 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:35 |
| A1062 | POST `/api/sso/module-routes` | api/sso/moduleRoutes.js:30 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:28 |
| A1063 | GET `/api/sso/module-routes/internal/routes` | api/sso/moduleRoutes.js:25 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:71 |
| A1064 | DELETE `/api/sso/module-routes/{var}` | api/sso/moduleRoutes.js:45 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:66 |
| A1065 | GET `/api/sso/module-routes/{var}` | api/sso/moduleRoutes.js:20 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:45 |
| A1066 | PUT `/api/sso/module-routes/{var}` | api/sso/moduleRoutes.js:35 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:50 |
| A1067 | PATCH `/api/sso/module-routes/{var}/status` | api/sso/moduleRoutes.js:40 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleRouteController.java:58 |
| A1068 | DELETE `/api/sso/module/{var}` | api/sso/module.js:61 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:84 |
| A1069 | GET `/api/sso/module/{var}` | api/sso/module.js:35 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:53 |
| A1070 | PUT `/api/sso/module/{var}` | api/sso/module.js:46 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:58 |
| A1071 | POST `/api/sso/module/{var}/rotatesecret` | api/sso/module.js:56 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:76 |
| A1072 | PATCH `/api/sso/module/{var}/status` | api/sso/module.js:51 | ERP_System/src/main/java/com/erp/auth_service/controller/ModuleController.java:67 |
| A1073 | ? `/api/sso/organization` | api/common/interceptors.js:185 · api/sso/organizationSettings.api.js:17 · api/sso/roleTemplate.api.js:12 | Unverified |
| A1074 | GET `/api/sso/organization/appearance` | features/theme/services/themeApi.js:21 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:50 |
| A1075 | PUT `/api/sso/organization/appearance` | features/theme/services/themeApi.js:40 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:59 |
| A1076 | POST `/api/sso/organization/appearance/reset` | features/theme/services/themeApi.js:56 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:76 |
| A1077 | POST `/api/sso/organization/appearance/upload-asset` | features/theme/services/themeApi.js:75 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:89 |
| A1078 | GET `/api/sso/organization/companies` | api/sso/organizationSettings.api.js:108 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:99 |
| A1079 | POST `/api/sso/organization/companies` | api/sso/organizationSettings.api.js:112 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:106 |
| A1080 | DELETE `/api/sso/organization/companies/{var}` | api/sso/organizationSettings.api.js:130 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:130 |
| A1081 | GET `/api/sso/organization/companies/{var}` | api/sso/organizationSettings.api.js:119 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:114 |
| A1082 | PUT `/api/sso/organization/companies/{var}` | api/sso/organizationSettings.api.js:123 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:121 |
| A1083 | GET `/api/sso/organization/companies/{var}/modules` | api/sso/organizationSettings.api.js:163 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:174 |
| A1084 | PUT `/api/sso/organization/companies/{var}/modules` | api/sso/organizationSettings.api.js:167 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:181 |
| A1085 | GET `/api/sso/organization/login-portal` | api/sso/organizationSettings.api.js:70 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:50 |
| A1086 | GET `/api/sso/organization/members` | api/sso/organization.api.js:497 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:257 |
| A1087 | POST `/api/sso/organization/members/invite` | api/sso/organization.api.js:510 · features/settings/components/organization/OrgUsersView.jsx:444 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:39 |
| A1088 | ? `/api/sso/organization/members/user/{var}` | features/settings/components/organization/OrgUsersView.jsx:380 | Check method · PATCH, PUT |
| A1089 | ? `/api/sso/organization/members/user/{var}/companies` | api/sso/organization.api.js:646 | Check method · POST |
| A1090 | GET `/api/sso/organization/members/user/{var}/companies/access` | api/sso/organization.api.js:534 · api/sso/organization.api.js:700 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:277 |
| A1091 | ? `/api/sso/organization/members/user/{var}/companies/{var}` | api/sso/organization.api.js:693 | Check method · DELETE |
| A1092 | ? `/api/sso/organization/members/user/{var}/companies/{var}/role` | api/sso/organization.api.js:660 | Check method · PUT |
| A1093 | ? `/api/sso/organization/members/user/{var}/companies/{var}/roles` | api/sso/organization.api.js:685 | Check method · PUT |
| A1094 | ? `/api/sso/organization/members/user/{var}/companies/{var}/roles/{var}` | api/sso/organization.api.js:669 | Check method · DELETE, POST |
| A1095 | ? `/api/sso/organization/members/user/{var}/default-company` | api/sso/organization.api.js:711 | Check method · DELETE, GET, PUT |
| A1096 | DELETE `/api/sso/organization/members/{var}` | features/settings/components/organization/OrgUsersView.jsx:259 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:113 |
| A1097 | POST `/api/sso/organization/members/{var}/companies` | api/sso/organization.api.js:547 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:121 |
| A1098 | GET `/api/sso/organization/members/{var}/companies/access` | api/sso/organization.api.js:521 · api/sso/organization.api.js:705 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:271 |
| A1099 | DELETE `/api/sso/organization/members/{var}/companies/{var}` | api/sso/organization.api.js:567 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:177 |
| A1100 | PUT `/api/sso/organization/members/{var}/companies/{var}/role` | api/sso/organization.api.js:557 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:133 |
| A1101 | ? `/api/sso/organization/members/{var}/companies/{var}/roles` | api/sso/organization.api.js:686 | Check method · PUT |
| A1102 | ? `/api/sso/organization/members/{var}/companies/{var}/roles/{var}` | api/sso/organization.api.js:670 | Check method · DELETE, POST |
| A1103 | DELETE `/api/sso/organization/members/{var}/default-company` | api/sso/organization.api.js:596 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:298 |
| A1104 | GET `/api/sso/organization/members/{var}/default-company` | api/sso/organization.api.js:576 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:283 |
| A1105 | PUT `/api/sso/organization/members/{var}/default-company` | api/sso/organization.api.js:586 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:289 |
| A1106 | POST `/api/sso/organization/members/{var}/resend-invite` | features/settings/components/organization/OrgUsersView.jsx:496 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:50 |
| A1107 | PATCH `/api/sso/organization/members/{var}/status` | features/settings/components/organization/OrgUsersView.jsx:231 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:71 |
| A1108 | GET `/api/sso/organization/modules` | api/sso/organizationSettings.api.js:152 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:159 |
| A1109 | PUT `/api/sso/organization/modules` | api/sso/organizationSettings.api.js:156 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:166 |
| A1110 | GET `/api/sso/organization/permissions/catalog` | api/sso/roleTemplate.api.js:170 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationPermissionController.java:33 |
| A1111 | GET `/api/sso/organization/permissions/matrix` | api/sso/roleTemplate.api.js:177 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationPermissionController.java:42 |
| A1112 | GET `/api/sso/organization/profile` | api/sso/organizationSettings.api.js:55 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:31 |
| A1113 | PUT `/api/sso/organization/profile` | api/sso/organizationSettings.api.js:59 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:38 |
| A1114 | GET `/api/sso/organization/regional-settings` | api/sso/organizationSettings.api.js:78 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:61 |
| A1115 | PUT `/api/sso/organization/regional-settings` | api/sso/organizationSettings.api.js:82 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:68 |
| A1116 | GET `/api/sso/organization/role-templates` | api/sso/roleTemplate.api.js:61 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:36 |
| A1117 | POST `/api/sso/organization/role-templates` | api/sso/roleTemplate.api.js:75 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:55 |
| A1118 | GET `/api/sso/organization/role-templates/compare` | api/sso/roleTemplate.api.js:149 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:130 |
| A1119 | POST `/api/sso/organization/role-templates/import` | api/sso/roleTemplate.api.js:159 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:140 |
| A1120 | DELETE `/api/sso/organization/role-templates/{var}` | api/sso/roleTemplate.api.js:117 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:98 |
| A1121 | GET `/api/sso/organization/role-templates/{var}` | api/sso/roleTemplate.api.js:68 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:45 |
| A1122 | PUT `/api/sso/organization/role-templates/{var}` | api/sso/roleTemplate.api.js:86 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:65 |
| A1123 | POST `/api/sso/organization/role-templates/{var}/apply` | api/sso/roleTemplate.api.js:138 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:119 |
| A1124 | POST `/api/sso/organization/role-templates/{var}/duplicate` | api/sso/roleTemplate.api.js:97 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:76 |
| A1125 | POST `/api/sso/organization/role-templates/{var}/preview` | api/sso/roleTemplate.api.js:127 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:108 |
| A1126 | PATCH `/api/sso/organization/role-templates/{var}/status` | api/sso/roleTemplate.api.js:107 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationRoleTemplateController.java:87 |
| A1127 | GET `/api/sso/organization/security` | api/sso/organizationSettings.api.js:93 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:80 |
| A1128 | PUT `/api/sso/organization/security` | api/sso/organizationSettings.api.js:97 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:87 |
| A1129 | GET `/api/sso/organization/subscription` | api/sso/organizationSettings.api.js:140 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:141 |
| A1130 | GET `/api/sso/organization/subscription/usage` | api/sso/organizationSettings.api.js:144 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSettingsController.java:148 |
| A1131 | POST `/api/sso/organization/workflows/provision-company/{var}` | features/workflows/pages/WorkflowManagementPage.jsx:643 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:69 |
| A1132 | POST `/api/sso/organization/workflows/reconcile` | api/account/workflowDefinitions.js:97 · features/workflows/services/workflowService.js:1205 | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:42 |
| A1133 | GET `/api/sso/organization/{var}` | api/sso/auth.js:41 · features/auth/services/authApi.js:60 | Unverified |
| A1134 | ? `/api/sso/permissions` | api/common/interceptors.js:171 | Check method · GET, POST |
| A1135 | GET `/api/sso/permissions` | api/sso/permission.js:15 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:30 |
| A1136 | POST `/api/sso/permissions` | api/sso/permission.js:25 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:39 |
| A1137 | GET `/api/sso/permissions/user/{var}` | api/sso/permission.js:37 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:51 |
| A1138 | GET `/api/sso/permissions/user/{var}/effective` | api/sso/permission.js:49 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:166 |
| A1139 | POST `/api/sso/permissions/user/{var}/grant` | api/sso/permission.js:64 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:78 |
| A1140 | POST `/api/sso/permissions/user/{var}/revoke` | api/sso/permission.js:87 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:98 |
| A1141 | PUT `/api/sso/permissions/user/{var}/sync` | api/sso/permission.js:105 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:118 |
| A1142 | ? `/api/sso/platform` | api/common/interceptors.js:145 | Unverified |
| A1143 | GET `/api/sso/platform/admins` | api/sso/organization.api.js:391 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAdminManagementController.java:23 |
| A1144 | POST `/api/sso/platform/admins` | api/sso/organization.api.js:401 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAdminManagementController.java:28 |
| A1145 | PUT `/api/sso/platform/admins/{var}/role` | api/sso/organization.api.js:421 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAdminManagementController.java:56 |
| A1146 | PUT `/api/sso/platform/admins/{var}/status` | api/sso/organization.api.js:411 | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAdminManagementController.java:41 |
| A1147 | GET `/api/sso/portal-access/{var}` | api/sso/portalAccess.js:19 · features/auth/services/authApi.js:227 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:613 |
| A1148 | ? `/api/sso/role` | api/common/baseApi.js:32 · api/common/interceptors.js:172 | Check method · GET, POST |
| A1149 | GET `/api/sso/role` | api/sso/role.js:18 | ERP_System/src/main/java/com/erp/auth_service/controller/RoleController.java:38 |
| A1150 | POST `/api/sso/role` | api/sso/role.js:29 | ERP_System/src/main/java/com/erp/auth_service/controller/RoleController.java:29 |
| A1151 | DELETE `/api/sso/role/{var}` | api/sso/role.js:63 | ERP_System/src/main/java/com/erp/auth_service/controller/RoleController.java:80 |
| A1152 | GET `/api/sso/role/{var}` | api/sso/role.js:23 | ERP_System/src/main/java/com/erp/auth_service/controller/RoleController.java:52 |
| A1153 | PUT `/api/sso/role/{var}` | api/sso/role.js:34 · api/sso/role.js:51 | ERP_System/src/main/java/com/erp/auth_service/controller/RoleController.java:64 |
| A1154 | GET `/api/sso/role/{var}/features` | api/sso/feature.js:252 | Unverified |
| A1155 | PUT `/api/sso/role/{var}/features` | api/sso/feature.js:270 | Unverified |
| A1156 | GET `/api/sso/role/{var}/permissions` | api/sso/role.js:75 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:137 |
| A1157 | PUT `/api/sso/role/{var}/permissions/sync` | api/sso/role.js:87 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:147 |
| A1158 | PATCH `/api/sso/role/{var}/status` | api/sso/role.js:40 · api/sso/role.js:47 | ERP_System/src/main/java/com/erp/auth_service/controller/RoleController.java:72 |
| A1159 | ? `/api/sso/roles` | metadata/resourceRegistry.js:1276 | Unverified |
| A1160 | ? `/api/sso/roles/:id` | metadata/resourceRegistry.js:1277 | Unverified |
| A1161 | DELETE `/api/sso/session/admin/{var}` | api/sso/session.js:43 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:132 |
| A1162 | DELETE `/api/sso/session/all` | api/sso/session.js:48 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:56 |
| A1163 | GET `/api/sso/session/all/{var}` | api/sso/session.js:19 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:115 |
| A1164 | GET `/api/sso/session/my` | api/sso/session.js:5 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:35 |
| A1165 | GET `/api/sso/session/organization/{var}` | api/sso/session.js:33 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:123 |
| A1166 | GET `/api/sso/session/sso/callback` | api/sso/session.js:58 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:72 |
| A1167 | POST `/api/sso/session/sso/logout` | api/sso/session.js:63 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:84 |
| A1168 | GET `/api/sso/session/sso/refresh` | api/sso/session.js:53 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:97 |
| A1169 | DELETE `/api/sso/session/{var}` | api/sso/session.js:38 | ERP_System/src/main/java/com/erp/auth_service/controller/SessionController.java:44 |
| A1170 | POST `/api/sso/signup` | api/sso/auth.js:33 · api/sso/organization.api.js:116 · features/auth/services/authApi.js:51 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:51 |
| A1171 | ? `/api/sso/subscription-plans` | constants/subscriptionConstants.js:31 · api/common/interceptors.js:155 | Check method · GET, POST |
| A1172 | POST `/api/sso/subscription-plans` | api/sso/subscriptionPlan.api.js:30 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:52 |
| A1173 | ? `/api/sso/subscription-plans/code/{var}` | constants/subscriptionConstants.js:33 | Check method · GET |
| A1174 | GET `/api/sso/subscription-plans/code/{var}` | api/sso/subscriptionPlan.api.js:25 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:47 |
| A1175 | ? `/api/sso/subscription-plans/{var}` | constants/subscriptionConstants.js:32 | Check method · DELETE, GET, PUT |
| A1176 | DELETE `/api/sso/subscription-plans/{var}` | api/sso/subscriptionPlan.api.js:40 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:92 |
| A1177 | GET `/api/sso/subscription-plans/{var}` | api/sso/subscriptionPlan.api.js:20 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:42 |
| A1178 | PUT `/api/sso/subscription-plans/{var}` | api/sso/subscriptionPlan.api.js:35 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:61 |
| A1179 | ? `/api/sso/subscription-plans/{var}/modules` | constants/subscriptionConstants.js:35 | Check method · PUT |
| A1180 | PUT `/api/sso/subscription-plans/{var}/modules` | api/sso/subscriptionPlan.api.js:50 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:77 |
| A1181 | ? `/api/sso/subscription-plans/{var}/modules/{var}` | constants/subscriptionConstants.js:36 | Check method · DELETE |
| A1182 | DELETE `/api/sso/subscription-plans/{var}/modules/{var}` | api/sso/subscriptionPlan.api.js:57 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:85 |
| A1183 | ? `/api/sso/subscription-plans/{var}/status` | constants/subscriptionConstants.js:34 | Check method · PATCH |
| A1184 | PATCH `/api/sso/subscription-plans/{var}/status` | api/sso/subscriptionPlan.api.js:45 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:70 |
| A1185 | ? `/api/sso/subscriptions` | api/common/interceptors.js:157 | Unverified |
| A1186 | ? `/api/sso/subscriptions/{var}/activate-trial` | constants/subscriptionConstants.js:41 | Check method · POST |
| A1187 | POST `/api/sso/subscriptions/{var}/activate-trial` | api/sso/subscriptionPlan.api.js:102 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:62 |
| A1188 | ? `/api/sso/subscriptions/{var}/cancel` | constants/subscriptionConstants.js:40 | Check method · POST |
| A1189 | POST `/api/sso/subscriptions/{var}/cancel` | api/sso/subscriptionPlan.api.js:77 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:44 |
| A1190 | ? `/api/sso/subscriptions/{var}/checkout` | constants/subscriptionConstants.js:37 | Check method · POST |
| A1191 | POST `/api/sso/subscriptions/{var}/checkout` | api/sso/subscriptionPlan.api.js:72 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:34 |
| A1192 | ? `/api/sso/subscriptions/{var}/checkout/cancel` | constants/subscriptionConstants.js:38 | Check method · POST |
| A1193 | POST `/api/sso/subscriptions/{var}/checkout/cancel` | api/sso/subscriptionPlan.api.js:93 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:52 |
| A1194 | ? `/api/sso/subscriptions/{var}/current` | constants/subscriptionConstants.js:42 | Check method · GET |
| A1195 | GET `/api/sso/subscriptions/{var}/current` | api/sso/subscriptionPlan.api.js:82 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:72 |
| A1196 | ? `/api/sso/subscriptions/{var}/verify-payment` | constants/subscriptionConstants.js:39 | Check method · POST |
| A1197 | POST `/api/sso/subscriptions/{var}/verify-payment` | api/sso/subscriptionPlan.api.js:87 | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:132 |
| A1198 | POST `/api/sso/token/exchange` | api/sso/auth.js:89 · api/sso/token.js:27 · features/auth/services/authApi.js:204 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:318 |
| A1199 | ? `/api/sso/token/refresh` | api/common/interceptors.js:700 · api/common/moduleRegistry.js:31 | Check method · POST |
| A1200 | POST `/api/sso/token/refresh` | api/sso/token.js:15 · features/auth/services/authApi.js:176 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:341 |
| A1201 | POST `/api/sso/token/revoke` | api/sso/token.js:33 · features/auth/services/authApi.js:213 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:593 |
| A1202 | POST `/api/sso/token/verify` | api/sso/token.js:9 · features/auth/services/authApi.js:195 | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:569 |
| A1203 | ? `/api/sso/user` | api/common/baseApi.js:24 · features/roles/pages/RoleList.jsx:143 | Check method · POST |
| A1204 | POST `/api/sso/user` | api/sso/user.js:61 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:34 |
| A1205 | ? `/api/sso/user-manual/guide` | features/super-admin/api/userManualApi.js:4 | Check method · GET |
| A1206 | ? `/api/sso/user/company/{var}` | features/roles/pages/RoleList.jsx:143 | Check method · GET |
| A1207 | GET `/api/sso/user/company/{var}` | api/sso/user.js:22 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:53 |
| A1208 | POST `/api/sso/user/forgot-password` | api/sso/user.js:175 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:175 |
| A1209 | POST `/api/sso/user/reset-password` | api/sso/user.js:182 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:183 |
| A1210 | GET `/api/sso/user/verify-email` | api/sso/user.js:93 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:168 |
| A1211 | ? `/api/sso/user/{var}` | constants/filters/adminFilters.js:150 | Check method · DELETE, GET, PUT |
| A1212 | DELETE `/api/sso/user/{var}` | api/sso/user.js:74 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:88 |
| A1213 | GET `/api/sso/user/{var}` | api/sso/user.js:27 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:43 |
| A1214 | PUT `/api/sso/user/{var}` | api/sso/user.js:69 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:80 |
| A1215 | POST `/api/sso/user/{var}/change-password` | api/sso/user.js:168 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:155 |
| A1216 | POST `/api/sso/user/{var}/portal-access` | api/sso/user.js:121 · api/sso/user.js:155 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:125 |
| A1217 | DELETE `/api/sso/user/{var}/portal-access/{var}` | api/sso/user.js:138 | Unverified |
| A1218 | PATCH `/api/sso/user/{var}/portal-access/{var}/toggle` | api/sso/user.js:152 | Unverified |
| A1219 | PATCH `/api/sso/user/{var}/portal/{var}/toggle` | api/sso/user.js:147 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:142 |
| A1220 | POST `/api/sso/user/{var}/portalaccess` | api/sso/user.js:125 | Unverified |
| A1221 | DELETE `/api/sso/user/{var}/portalaccess/{var}` | api/sso/user.js:134 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:134 |
| A1222 | POST `/api/sso/user/{var}/resend-setup-email` | api/sso/user.js:189 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:95 |
| A1223 | POST `/api/sso/user/{var}/role` | api/sso/user.js:100 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:101 |
| A1224 | DELETE `/api/sso/user/{var}/role/{var}` | api/sso/user.js:112 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:113 |
| A1225 | PATCH `/api/sso/user/{var}/status` | api/sso/user.js:79 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:242 |
| A1226 | PATCH `/api/sso/user/{var}/verify-email` | api/sso/user.js:86 | ERP_System/src/main/java/com/erp/auth_service/controller/UserController.java:232 |
| A1227 | ? `/api/sso/users` | metadata/resourceRegistry.js:1208 | Unverified |
| A1228 | ? `/api/sso/users/:id` | metadata/resourceRegistry.js:1209 | Unverified |
| A1229 | ? `/api/subscription` | api/common/interceptors.js:158 | Check method · GET |
| A1230 | ? `/api/v1/workflow` | api/common/baseApi.js:72 · api/common/interceptors.js:241 · api/common/moduleRegistry.js:50 | Unverified |
| A1231 | ? `/api/v1/workflow/admin/templates` | features/automation-builder/api/automationApi.js:10 | Check method · GET, POST |
| A1232 | GET `/api/v1/workflow/admin/templates/folders` | features/automation-builder/api/automationApi.js:274 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:104 |
| A1233 | POST `/api/v1/workflow/admin/templates/folders` | features/automation-builder/api/automationApi.js:284 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:118 |
| A1234 | GET `/api/v1/workflow/admin/templates/folders/tree` | features/automation-builder/api/automationApi.js:279 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:111 |
| A1235 | DELETE `/api/v1/workflow/admin/templates/folders/{var}` | features/automation-builder/api/automationApi.js:307 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:140 |
| A1236 | PUT `/api/v1/workflow/admin/templates/folders/{var}` | features/automation-builder/api/automationApi.js:295 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:129 |
| A1237 | POST `/api/v1/workflow/admin/templates/sync-all` | features/automation-builder/api/automationApi.js:269 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:84 |
| A1238 | DELETE `/api/v1/workflow/admin/templates/{var}` | features/automation-builder/api/automationApi.js:264 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:76 |
| A1239 | GET `/api/v1/workflow/admin/templates/{var}` | features/automation-builder/api/automationApi.js:240 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:39 |
| A1240 | PUT `/api/v1/workflow/admin/templates/{var}` | features/automation-builder/api/automationApi.js:252 | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:57 |
| A1241 | POST `/api/v1/workflow/admin/templates/{var}/toggle-active` | features/automation-builder/api/automationApi.js:259 | Check method · PATCH} |
| A1242 | ? `/api/v1/workflow/attachments/download/{var}` | features/workflows/components/WorkflowAttachmentsPanel.jsx:74 | Check method · GET |
| A1243 | GET `/api/v1/workflow/attachments/transaction/{var}` | features/workflows/services/workflowService.js:1145 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowAttachmentController.java:52 |
| A1244 | POST `/api/v1/workflow/attachments/upload` | features/workflows/services/workflowService.js:1138 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowAttachmentController.java:30 |
| A1245 | ? `/api/v1/workflow/automation` | features/automation-builder/api/automationApi.js:9 | Check method · GET, POST |
| A1246 | GET `/api/v1/workflow/automation/executions` | features/automation-builder/api/automationApi.js:219 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationExecutionHistoryController.java:101 |
| A1247 | POST `/api/v1/workflow/automation/executions/trigger/{var}` | features/automation-builder/api/automationApi.js:184 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationExecutionHistoryController.java:71 |
| A1248 | GET `/api/v1/workflow/automation/executions/{var}` | features/automation-builder/api/automationApi.js:197 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationExecutionHistoryController.java:116 |
| A1249 | GET `/api/v1/workflow/automation/executions/{var}/steps` | features/automation-builder/api/automationApi.js:206 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationExecutionHistoryController.java:126 |
| A1250 | GET `/api/v1/workflow/automation/folders` | features/automation-builder/api/automationApi.js:315 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:269 |
| A1251 | POST `/api/v1/workflow/automation/folders` | features/automation-builder/api/automationApi.js:321 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:284 |
| A1252 | DELETE `/api/v1/workflow/automation/folders/{var}` | features/automation-builder/api/automationApi.js:331 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:301 |
| A1253 | GET `/api/v1/workflow/automation/workflows` | features/automation-builder/api/automationApi.js:84 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:129 |
| A1254 | POST `/api/v1/workflow/automation/workflows` | features/automation-builder/api/automationApi.js:102 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:115 |
| A1255 | DELETE `/api/v1/workflow/automation/workflows/{var}` | features/automation-builder/api/automationApi.js:173 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:210 |
| A1256 | GET `/api/v1/workflow/automation/workflows/{var}` | features/automation-builder/api/automationApi.js:93 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:144 |
| A1257 | PUT `/api/v1/workflow/automation/workflows/{var}/draft` | features/automation-builder/api/automationApi.js:115 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:154 |
| A1258 | PATCH `/api/v1/workflow/automation/workflows/{var}/folder` | features/automation-builder/api/automationApi.js:340 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:253 |
| A1259 | POST `/api/v1/workflow/automation/workflows/{var}/publish` | features/automation-builder/api/automationApi.js:141 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:175 |
| A1260 | POST `/api/v1/workflow/automation/workflows/{var}/rollback` | features/automation-builder/api/automationApi.js:164 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:242 |
| A1261 | POST `/api/v1/workflow/automation/workflows/{var}/toggle-active` | features/automation-builder/api/automationApi.js:228 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:189 |
| A1262 | POST `/api/v1/workflow/automation/workflows/{var}/validate` | features/automation-builder/api/automationApi.js:128 | Check method · POST} |
| A1263 | GET `/api/v1/workflow/automation/workflows/{var}/versions` | features/automation-builder/api/automationApi.js:154 | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:220 |
| A1264 | GET `/api/v1/workflow/definitions` | api/account/workflowDefinitions.js:17 · features/workflows/services/workflowService.js:634 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:92 |
| A1265 | POST `/api/v1/workflow/definitions` | api/account/workflowDefinitions.js:30 · features/workflows/services/workflowService.js:703 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:35 |
| A1266 | GET `/api/v1/workflow/definitions/active` | features/workflows/services/workflowService.js:657 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:78 |
| A1267 | GET `/api/v1/workflow/definitions/schemas` | features/workflows/services/workflowService.js:1092 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:208 |
| A1268 | DELETE `/api/v1/workflow/definitions/{var}` | api/account/workflowDefinitions.js:48 · features/workflows/services/workflowService.js:759 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:195 |
| A1269 | GET `/api/v1/workflow/definitions/{var}` | api/account/workflowDefinitions.js:24 · features/workflows/services/workflowService.js:648 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:57 |
| A1270 | PUT `/api/v1/workflow/definitions/{var}` | features/workflows/services/workflowService.js:752 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:46 |
| A1271 | PATCH `/api/v1/workflow/definitions/{var}/activate` | api/account/workflowDefinitions.js:36 · features/workflows/services/workflowService.js:768 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:117 |
| A1272 | PATCH `/api/v1/workflow/definitions/{var}/deactivate` | api/account/workflowDefinitions.js:42 · features/workflows/services/workflowService.js:774 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowDefinitionController.java:156 |
| A1273 | GET `/api/v1/workflow/document-flows` | api/common/documentFlow.api.js:38 | workflow-service/src/main/java/com/erp/workflow/controller/DocumentFlowConfigController.java:31 |
| A1274 | POST `/api/v1/workflow/document-flows` | api/common/documentFlow.api.js:46 | workflow-service/src/main/java/com/erp/workflow/controller/DocumentFlowConfigController.java:41 |
| A1275 | GET `/api/v1/workflow/document-flows/tabs` | api/common/documentFlow.api.js:15 | workflow-service/src/main/java/com/erp/workflow/controller/DocumentFlowConfigController.java:51 |
| A1276 | GET `/api/v1/workflow/document-flows/transitions` | api/common/documentFlow.api.js:28 | workflow-service/src/main/java/com/erp/workflow/controller/DocumentFlowConfigController.java:61 |
| A1277 | GET `/api/v1/workflow/document-types` | api/common/documentFlow.api.js:55 | workflow-service/src/main/java/com/erp/workflow/controller/DocumentFlowConfigController.java:75 |
| A1278 | GET `/api/v1/workflow/organization-templates` | api/account/workflowDefinitions.js:55 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:74 |
| A1279 | POST `/api/v1/workflow/organization-templates` | api/account/workflowDefinitions.js:72 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:43 |
| A1280 | GET `/api/v1/workflow/organization-templates/default` | api/account/workflowDefinitions.js:61 · features/workflows/services/workflowService.js:1191 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:96 |
| A1281 | DELETE `/api/v1/workflow/organization-templates/{var}` | api/account/workflowDefinitions.js:83 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:107 |
| A1282 | GET `/api/v1/workflow/organization-templates/{var}` | api/account/workflowDefinitions.js:66 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:85 |
| A1283 | PUT `/api/v1/workflow/organization-templates/{var}` | api/account/workflowDefinitions.js:78 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:58 |
| A1284 | GET `/api/v1/workflow/organization-templates/{var}/logs` | api/account/workflowDefinitions.js:102 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:167 |
| A1285 | POST `/api/v1/workflow/organization-templates/{var}/propagate` | api/account/workflowDefinitions.js:88 · features/workflows/services/workflowService.js:1196 | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:140 |
| A1286 | GET `/api/v1/workflow/platform-templates` | api/account/workflowDefinitions.js:110 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:68 |
| A1287 | POST `/api/v1/workflow/platform-templates` | api/account/workflowDefinitions.js:122 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:38 |
| A1288 | POST `/api/v1/workflow/platform-templates/provision-organization` | api/account/workflowDefinitions.js:167 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:123 |
| A1289 | DELETE `/api/v1/workflow/platform-templates/{var}` | api/account/workflowDefinitions.js:150 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:89 |
| A1290 | GET `/api/v1/workflow/platform-templates/{var}` | api/account/workflowDefinitions.js:116 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:82 |
| A1291 | PUT `/api/v1/workflow/platform-templates/{var}` | api/account/workflowDefinitions.js:128 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:48 |
| A1292 | POST `/api/v1/workflow/platform-templates/{var}/activate` | api/account/workflowDefinitions.js:140 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:97 |
| A1293 | POST `/api/v1/workflow/platform-templates/{var}/deactivate` | api/account/workflowDefinitions.js:145 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:105 |
| A1294 | POST `/api/v1/workflow/platform-templates/{var}/publish` | api/account/workflowDefinitions.js:133 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:58 |
| A1295 | POST `/api/v1/workflow/platform-templates/{var}/rollout` | api/account/workflowDefinitions.js:155 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:113 |
| A1296 | GET `/api/v1/workflow/platform-templates/{var}/rollout-logs` | api/account/workflowDefinitions.js:174 | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:134 |
| A1297 | GET `/api/v1/workflow/tasks/my-tasks` | api/account/workflowTasks.js:21 · features/workflows/services/workflowService.js:1185 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTaskController.java:113 |
| A1298 | POST `/api/v1/workflow/tasks/{var}/approve` | api/account/workflowTasks.js:42 · features/workflows/components/WorkflowActionButtons.jsx:127 · features/workflows/services/workflowService.js:1155 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTaskController.java:41 |
| A1299 | POST `/api/v1/workflow/tasks/{var}/delegate` | api/account/workflowTasks.js:63 · features/workflows/services/workflowService.js:1176 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTaskController.java:96 |
| A1300 | POST `/api/v1/workflow/tasks/{var}/reject` | api/account/workflowTasks.js:49 · features/workflows/components/WorkflowActionButtons.jsx:131 · features/workflows/services/workflowService.js:1162 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTaskController.java:62 |
| A1301 | POST `/api/v1/workflow/tasks/{var}/return` | api/account/workflowTasks.js:56 · features/workflows/components/WorkflowActionButtons.jsx:135 · features/workflows/services/workflowService.js:1169 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTaskController.java:79 |
| A1302 | GET `/api/v1/workflow/transactions` | features/workflows/services/workflowService.js:924 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:115 |
| A1303 | GET `/api/v1/workflow/transactions/document` | features/workflows/services/workflowService.js:1105 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:84 |
| A1304 | GET `/api/v1/workflow/transactions/document/ui` | api/common/documentFlow.api.js:65 · features/workflows/services/workflowService.js:1086 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:98 |
| A1305 | POST `/api/v1/workflow/transactions/submit` | features/workflows/components/WorkflowActionButtons.jsx:93 · features/workflows/components/WorkflowActionButtons.jsx:98 · features/workflows/components/WorkflowActionButtons.jsx:103 · features/workflows/components/WorkflowActionButtons.jsx:108 · features/workflows/components/WorkflowActionButtons.jsx:113 · features/workflows/components/WorkflowActionButtons.jsx:117 · features/workflows/services/workflowService.js:1110 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:35 |
| A1306 | GET `/api/v1/workflow/transactions/{var}` | features/workflows/services/workflowService.js:1098 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:55 |
| A1307 | GET `/api/v1/workflow/transactions/{var}/audit-trail` | features/workflows/services/workflowService.js:1150 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:163 |
| A1308 | POST `/api/v1/workflow/transactions/{var}/cancel` | features/workflows/components/WorkflowActionButtons.jsx:139 · features/workflows/services/workflowService.js:1115 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:132 |
| A1309 | GET `/api/v1/workflow/transactions/{var}/comments` | features/workflows/services/workflowService.js:1129 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:156 |
| A1310 | POST `/api/v1/workflow/transactions/{var}/comments` | features/workflows/services/workflowService.js:1122 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:144 |
| A1311 | GET `/api/v1/workflow/transactions/{var}/ui` | features/workflows/services/workflowService.js:1078 | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowTransactionController.java:68 |
| A1312 | ? `/api/workflow` | api/common/interceptors.js:240 | Unverified |
| A1313 | ? `/api/workflows` | api/common/interceptors.js:239 | Unverified |
| A1314 | ? `/api/{var}` | api/common/moduleRegistry.js:30 · components/dynamic/RelationSelect.jsx:39 | Unverified |
| A1315 | POST `/internal/authorization/check` | api/sso/permission.js:119 | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:195 |
| A1316 | PATCH `{var}` | api/sso/subscriptionPlan.api.js:45 | Unverified |
| A1317 | POST `{var}/print` | features/sales/components/PrintPreviewModal.jsx:81 | Unverified |
| A1318 | GET `{var}/printers` | features/sales/components/PrintPreviewModal.jsx:34 | Unverified |
| A1319 | GET `{var}/{var}` | features/inventory/pages/GenericEntityDetails.jsx:148 | Unverified |

## Server operations without a direct client match

Unverified usage. These include internal calls, alternate API versions, dynamic URLs, possible stale endpoints and operations for other clients. No deletion recommendation. Paths use the first annotation spelling for each normalized signature.

| Operation | Declaration |
| --- | --- |
| POST `/` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:47 |
| DELETE `/{id}` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:70 |
| GET `/{id}` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:77 |
| PUT `/{id}` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:59 |
| GET `/{budgetHeaderId}/lines` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:131 |
| POST `/{budgetHeaderId}/lines` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:102 |
| GET `/api/account/ap-payments` | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:69 |
| GET `/api/account/ap-payments/{id}` | account-main/src/main/java/com/erp/account/modules/appayment/controller/ApPaymentController.java:62 |
| POST `/api/account/auth/refresh` | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:256 |
| GET `/api/account/auth/validate` | account-main/src/main/java/com/erp/account/modules/auth/controller/AuthController.java:308 |
| GET `/api/account/companies/verify` | account-main/src/main/java/com/erp/account/modules/company/controller/CompanyController.java:112 |
| GET `/api/account/customers/{id}/addresses` | account-main/src/main/java/com/erp/account/modules/customer/controller/CustomerController.java:75 |
| GET `/api/account/debug` | account-main/src/main/java/com/erp/account/modules/dashboard/controller/DebugController.java:17 |
| DELETE `/api/account/goods-receipts/{id}` | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:165 |
| PUT `/api/account/goods-receipts/{id}` | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:85 |
| POST `/api/account/goods-receipts/{id}/post` | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:105 |
| POST `/api/account/goods-receipts/{id}/verify` | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:95 |
| GET `/api/account/goods-receipts/pending-by-warehouse/{warehouseId}` | account-main/src/main/java/com/erp/account/modules/goodsreceipt/controller/GoodsReceiptController.java:125 |
| GET `/api/account/gst/ledger/itc/{companyId}` | account-main/src/main/java/com/erp/account/modules/gst/controller/GstLedgerController.java:26 |
| GET `/api/account/gst/ledger/tax-summary/{companyId}` | account-main/src/main/java/com/erp/account/modules/gst/controller/GstLedgerController.java:34 |
| GET `/api/account/gst/master/states/{id}/overview` | account-main/src/main/java/com/erp/account/modules/gst/controller/GstStateProfileController.java:37 |
| GET `/api/account/gst/master/states/{id}/relations` | account-main/src/main/java/com/erp/account/modules/gst/controller/GstStateProfileController.java:44 |
| GET `/api/account/gst/master/states/{id}/statistics` | account-main/src/main/java/com/erp/account/modules/gst/controller/GstStateProfileController.java:30 |
| POST `/api/account/integration/manufacturing/journals` | account-main/src/main/java/com/erp/account/modules/integration/manufacturing/controller/ManufacturingAccountingIntegrationController.java:18 |
| POST `/api/account/integration/payroll/journals` | account-main/src/main/java/com/erp/account/modules/integration/payroll/controller/PayrollAccountingIntegrationController.java:19 |
| GET `/api/account/internal/gst/compliance-summary` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/InternalGstAutomationController.java:36 |
| POST `/api/account/invoices/{id}/adjust-advance` | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:314 |
| PATCH `/api/account/invoices/{id}/posting-status` | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:288 |
| PATCH `/api/account/invoices/{id}/status` | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:276 |
| POST `/api/account/invoices/{id}/submit` | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:303 |
| POST `/api/account/invoices/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/ApInvoiceController.java:303 |
| GET `/api/account/public/ap/invoices/{invoiceId}/pdf` | account-main/src/main/java/com/erp/account/modules/apinvoice/controller/PublicApInvoiceController.java:25 |
| GET `/api/account/public/sales/invoices/{invoiceId}/pdf` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/PublicSalesInvoiceController.java:25 |
| DELETE `/api/account/purchase-orders/{id}` | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:196 |
| PATCH `/api/account/purchase-orders/{id}/status` | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:134 |
| POST `/api/account/purchase-orders/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/purchaseorder/controller/PurchaseOrderController.java:103 |
| GET `/api/account/purchase-returns` | account-main/src/main/java/com/erp/account/modules/purchasereturn/controller/PurchaseReturnController.java:64 |
| POST `/api/account/purchase-returns` | account-main/src/main/java/com/erp/account/modules/purchasereturn/controller/PurchaseReturnController.java:34 |
| GET `/api/account/purchase-returns/{id}` | account-main/src/main/java/com/erp/account/modules/purchasereturn/controller/PurchaseReturnController.java:55 |
| POST `/api/account/purchase-returns/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/purchasereturn/controller/PurchaseReturnController.java:75 |
| POST `/api/account/purchase-returns/{id}/confirm` | account-main/src/main/java/com/erp/account/modules/purchasereturn/controller/PurchaseReturnController.java:45 |
| GET `/api/account/purchase-returns/by-goods-receipt/{grnId}` | account-main/src/main/java/com/erp/account/modules/purchasereturn/controller/PurchaseReturnController.java:86 |
| GET `/api/account/receipt-vouchers` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:51 |
| POST `/api/account/receipt-vouchers` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:26 |
| DELETE `/api/account/receipt-vouchers/{id}` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:57 |
| GET `/api/account/receipt-vouchers/{id}` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:45 |
| PUT `/api/account/receipt-vouchers/{id}` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:38 |
| POST `/api/account/receipt-vouchers/{id}/approve` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:74 |
| POST `/api/account/receipt-vouchers/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:98 |
| POST `/api/account/receipt-vouchers/{id}/post` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:86 |
| POST `/api/account/receipt-vouchers/{id}/reject` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:80 |
| POST `/api/account/receipt-vouchers/{id}/reverse` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:92 |
| POST `/api/account/receipt-vouchers/{id}/submit` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/receipt-vouchers/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/receipt-vouchers/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/receipts/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/receipts/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/reports/export/{reportName}` | account-main/src/main/java/com/erp/account/modules/reporting/controller/ReportController.java:39 |
| POST `/api/account/reports/gst/export/{type}` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:271 |
| POST `/api/account/reports/gst/gstr1` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:169 |
| POST `/api/account/reports/gst/gstr2b/reconcile` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:258 |
| POST `/api/account/reports/gst/gstr3b` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:219 |
| POST `/api/account/reports/gst/hsn-summary` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:232 |
| POST `/api/account/reports/gst/itc` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:245 |
| POST `/api/account/reports/gst/summary` | account-main/src/main/java/com/erp/account/modules/report/gst/controller/GstReportController.java:34 |
| GET `/api/account/reports/trial-balance` | account-main/src/main/java/com/erp/account/modules/reporting/controller/ReportController.java:54 |
| GET `/api/account/sales/delivery-challans` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:40 |
| GET `/api/account/sales/delivery-challans/{id}` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:56 |
| PUT `/api/account/sales/delivery-challans/{id}` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:102 |
| POST `/api/account/sales/delivery-challans/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:146 |
| POST `/api/account/sales/delivery-challans/{id}/confirm` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:136 |
| POST `/api/account/sales/delivery-challans/{deliveryChallanId}/generate-invoice` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:159 |
| POST `/api/account/sales/delivery-challans/{id}/submit` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:114 |
| POST `/api/account/sales/delivery-challans/from-receipt/{receiptId}` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:86 |
| POST `/api/account/sales/delivery-challans/from-sales-order` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:67 |
| POST `/api/account/sales/invoices/{invoiceId}/submit` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:297 |
| POST `/api/account/sales/invoices/{invoiceId}/submit-approval` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:297 |
| POST `/api/account/sales/invoices/{invoiceId}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:297 |
| GET `/api/account/sales/orders` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:123 |
| GET `/api/account/sales/orders/{id}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:70 |
| PUT `/api/account/sales/orders/{id}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:140 |
| POST `/api/account/sales/orders/{id}/approve` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:93 |
| POST `/api/account/sales/orders/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:113 |
| POST `/api/account/sales/orders/{id}/confirm` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:103 |
| POST `/api/account/sales/orders/{id}/submit` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| POST `/api/account/sales/orders/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| POST `/api/account/sales/orders/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| GET `/api/account/sales/proforma-invoices` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:66 |
| DELETE `/api/account/sales/proforma-invoices/{id}` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:185 |
| GET `/api/account/sales/proforma-invoices/{id}` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:110 |
| PUT `/api/account/sales/proforma-invoices/{id}` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:128 |
| POST `/api/account/sales/proforma-invoices/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:176 |
| POST `/api/account/sales/proforma-invoices/{id}/confirm` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:167 |
| POST `/api/account/sales/proforma-invoices/{id}/send` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:158 |
| POST `/api/account/sales/proforma-invoices/{id}/submit` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:139 |
| POST `/api/account/sales/proforma-invoices/direct` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:52 |
| POST `/api/account/sales/proforma-invoices/from-quotation/{quotationId}` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:37 |
| GET `/api/account/sales/proforma-invoices/number/{piNumber}` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:119 |
| GET `/api/account/sales/quotations` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:57 |
| POST `/api/account/sales/quotations` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:33 |
| DELETE `/api/account/sales/quotations/{id}` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:75 |
| GET `/api/account/sales/quotations/{id}` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:41 |
| PUT `/api/account/sales/quotations/{id}` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:66 |
| POST `/api/account/sales/quotations/{id}/approve` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:102 |
| POST `/api/account/sales/quotations/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:134 |
| POST `/api/account/sales/quotations/{id}/reject` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:126 |
| POST `/api/account/sales/quotations/{id}/send` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:110 |
| POST `/api/account/sales/quotations/{id}/send-email` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:161 |
| POST `/api/account/sales/quotations/{id}/status` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:84 |
| GET `/api/account/sales/quotations/number/{quotationNumber}` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:49 |
| GET `/api/account/v1/admin/einvoice/iris/platform-config/{environment}/audit-logs` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:62 |
| POST `/api/account/v1/delivery-challans/{id}/approve` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:126 |
| POST `/api/account/v1/delivery-challans/{id}/submit` | account-main/src/main/java/com/erp/account/modules/deliverychallan/controller/DeliveryChallanController.java:114 |
| GET `/api/account/v1/einvoice/jobs/{jobId}` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:57 |
| POST `/api/account/v1/expense-requests/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:109 |
| POST `/api/account/v1/expense-requests/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:109 |
| GET `/api/account/v1/expense-requests/balances` | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseRequestController.java:57 |
| POST `/api/account/v1/expenses` | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:32 |
| PUT `/api/account/v1/expenses/{id}` | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseClaimController.java:76 |
| GET `/api/account/v1/expenses/attachments/{fileName}` | account-main/src/main/java/com/erp/account/modules/expense/controller/ExpenseAttachmentController.java:43 |
| POST `/api/account/v1/proforma-invoices/{id}/approve` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:149 |
| POST `/api/account/v1/proforma-invoices/{id}/submit` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/ProformaInvoiceController.java:139 |
| POST `/api/account/v1/quotations/{id}/customer-accept` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:118 |
| GET `/api/account/v1/quotations/{id}/pdf` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationController.java:142 |
| POST `/api/account/v1/quotations/accept` | account-main/src/main/java/com/erp/account/modules/quotation/controller/QuotationAcceptanceController.java:32 |
| GET `/api/account/v1/receipts` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:51 |
| POST `/api/account/v1/receipts` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:26 |
| DELETE `/api/account/v1/receipts/{id}` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:57 |
| GET `/api/account/v1/receipts/{id}` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:45 |
| PUT `/api/account/v1/receipts/{id}` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:38 |
| POST `/api/account/v1/receipts/{id}/approve` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:74 |
| POST `/api/account/v1/receipts/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:98 |
| POST `/api/account/v1/receipts/{id}/post` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:86 |
| POST `/api/account/v1/receipts/{id}/reject` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:80 |
| POST `/api/account/v1/receipts/{id}/reverse` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:92 |
| POST `/api/account/v1/receipts/{id}/submit` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/v1/receipts/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| POST `/api/account/v1/receipts/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/receiptvoucher/controller/ReceiptVoucherController.java:64 |
| GET `/api/account/v1/sales-invoices` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:187 |
| POST `/api/account/v1/sales-invoices` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:47 |
| DELETE `/api/account/v1/sales-invoices/{invoiceId}` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:71 |
| GET `/api/account/v1/sales-invoices/{invoiceId}` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:81 |
| PUT `/api/account/v1/sales-invoices/{invoiceId}` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:60 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/approve` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:310 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/cancel` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:340 |
| GET `/api/account/v1/sales-invoices/{invoiceId}/pdf` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:101 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/post` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:330 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/reject` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:320 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/send-email` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:144 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/submit` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:297 |
| POST `/api/account/v1/sales-invoices/{invoiceId}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:297 |
| GET `/api/account/v1/sales-invoices/aging` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:286 |
| GET `/api/account/v1/sales-invoices/customer/{customerId}` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:223 |
| GET `/api/account/v1/sales-invoices/customer/{customerId}/outstanding-balance` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:276 |
| GET `/api/account/v1/sales-invoices/number/{invoiceNumber}` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:91 |
| GET `/api/account/v1/sales-invoices/outstanding` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:250 |
| GET `/api/account/v1/sales-invoices/overdue` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:262 |
| GET `/api/account/v1/sales-invoices/reports/customer/{customerId}/summary` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:359 |
| GET `/api/account/v1/sales-invoices/reports/summary` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:350 |
| GET `/api/account/v1/sales-invoices/status/{status}` | account-main/src/main/java/com/erp/account/modules/salesinvoice/controller/SalesInvoiceController.java:236 |
| GET `/api/account/v1/sales-orders/{id}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:70 |
| PUT `/api/account/v1/sales-orders/{id}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:140 |
| POST `/api/account/v1/sales-orders/{id}/submit` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| POST `/api/account/v1/sales-orders/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| GET `/api/account/v1/settings/delivery-terms/{id}` | account-main/src/main/java/com/erp/account/modules/settings/controller/DeliveryTermController.java:44 |
| GET `/api/account/v1/settings/payment-terms/{id}` | account-main/src/main/java/com/erp/account/modules/settings/controller/PaymentTermController.java:45 |
| GET `/api/account/v1/settings/terms-conditions/{id}` | account-main/src/main/java/com/erp/account/modules/settings/controller/TermsConditionController.java:46 |
| GET `/api/account/v1/settings/warranty-terms/{id}` | account-main/src/main/java/com/erp/account/modules/settings/controller/WarrantyTermController.java:44 |
| GET `/api/account/v2/proforma-invoices/{id}` | account-main/src/main/java/com/erp/account/modules/proformainvoice/controller/v2/ProformaInvoiceV2Controller.java:25 |
| POST `/api/account/workflow` | account-main/src/main/java/com/erp/account/integration/workflow/controller/WorkflowCallbackController.java:33 |
| POST `/api/account/workflow/callback` | account-main/src/main/java/com/erp/account/integration/workflow/controller/WorkflowCallbackController.java:33 |
| GET `/api/admin/crm/defaults` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/AdminCrmDefaultsController.java:27 |
| PUT `/api/admin/crm/defaults` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/AdminCrmDefaultsController.java:33 |
| POST `/api/admin/crm/defaults/sync-all` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/AdminCrmDefaultsController.java:44 |
| GET `/api/admin/integrations/providers` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/AdminIntegrationProviderController.java:33 |
| POST `/api/admin/integrations/providers` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/AdminIntegrationProviderController.java:50 |
| GET `/api/admin/integrations/providers/{code}` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/AdminIntegrationProviderController.java:41 |
| PUT `/api/admin/integrations/providers/{code}` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/AdminIntegrationProviderController.java:62 |
| GET `/api/auth/system-admin/permissions` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminPermissionController.java:21 |
| POST `/api/auth/system-admin/permissions` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminPermissionController.java:26 |
| GET `/api/auth/system-admin/role-templates` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:26 |
| POST `/api/auth/system-admin/role-templates` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:43 |
| DELETE `/api/auth/system-admin/role-templates/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:64 |
| PUT `/api/auth/system-admin/role-templates/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:52 |
| PATCH `/api/auth/system-admin/role-templates/{id}/toggle-active` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:59 |
| GET `/api/auth/system-admin/role-templates/permissions` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:31 |
| POST `/api/auth/system-admin/role-templates/permissions` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:36 |
| POST `/api/auth/system-admin/role-templates/sync-all` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:70 |
| POST `/api/billing/v1/checkout/create-order` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:95 |
| POST `/api/billing/v1/checkout/verify` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:187 |
| POST `/api/billing/v1/enterprise/inquiry` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:263 |
| GET `/api/billing/v1/plans` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:53 |
| POST `/api/billing/v1/trial/start` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:88 |
| POST `/api/billing/v1/webhooks/payment` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:253 |
| POST `/api/billing/webhook/{provider}` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| POST `/api/billing/webhook/razorpay` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| GET `/api/boms` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:43 |
| POST `/api/boms` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:27 |
| DELETE `/api/boms/{id}` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:62 |
| GET `/api/boms/{id}` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:37 |
| PUT `/api/boms/{id}` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:32 |
| GET `/api/boms/{id}/items` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:73 |
| POST `/api/boms/{id}/items` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:78 |
| DELETE `/api/boms/{id}/items/{itemId}` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:85 |
| GET `/api/boms/{id}/revisions` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:68 |
| POST `/api/boms/{id}/submit` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:48 |
| POST `/api/boms/{id}/submit-for-approval` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:56 |
| POST `/api/communication/v1/chat/events` | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:254 |
| POST `/api/communication/v1/chat/quotations/events` | communication-service/src/main/java/com/erp/communication/chat/controller/ChatRestController.java:254 |
| POST `/api/communication/v1/messages` | communication-service/src/main/java/com/erp/communication/controller/CommunicationMessageController.java:23 |
| GET `/api/communication/v1/messages/{notificationId}` | communication-service/src/main/java/com/erp/communication/controller/NotificationStatusController.java:25 |
| GET `/api/communication/v1/messages/company/{companyId}` | communication-service/src/main/java/com/erp/communication/controller/NotificationStatusController.java:35 |
| POST `/api/communication/v1/messages/email` | communication-service/src/main/java/com/erp/communication/controller/EmailMessageController.java:23 |
| POST `/api/communication/v1/notifications` | communication-service/src/main/java/com/erp/communication/notification/controller/NotificationRestController.java:94 |
| PUT} `/api/communication/v1/notifications/{id}/read` | communication-service/src/main/java/com/erp/communication/notification/controller/NotificationRestController.java:63 |
| PUT} `/api/communication/v1/notifications/read-all` | communication-service/src/main/java/com/erp/communication/notification/controller/NotificationRestController.java:77 |
| GET `/api/communication/v1/webhooks/whatsapp` | communication-service/src/main/java/com/erp/communication/controller/WhatsAppWebhookController.java:26 |
| POST `/api/communication/v1/webhooks/whatsapp` | communication-service/src/main/java/com/erp/communication/controller/WhatsAppWebhookController.java:45 |
| GET `/api/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:65 |
| POST `/api/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:29 |
| DELETE `/api/companies/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:84 |
| GET `/api/companies/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:51 |
| PUT `/api/companies/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:41 |
| PATCH `/api/companies/{id}/status` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:93 |
| GET `/api/companies/code/{companyCode}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:58 |
| GET `/api/companies/company-verify` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:106 |
| GET `/api/companies/open` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:101 |
| GET `/api/company` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:65 |
| POST `/api/company` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:29 |
| DELETE `/api/company/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:84 |
| GET `/api/company/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:51 |
| PUT `/api/company/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:41 |
| PATCH `/api/company/{id}/status` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:93 |
| GET `/api/company/code/{companyCode}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:58 |
| GET `/api/company/company-verify` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:106 |
| GET `/api/company/open` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:101 |
| GET `/api/crm/attribution` | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmAttributionController.java:22 |
| GET `/api/crm/attribution/overview` | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmAttributionController.java:22 |
| GET `/api/crm/auth/callback` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:77 |
| GET `/api/crm/auth/login` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:61 |
| POST `/api/crm/auth/logout` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:157 |
| GET `/api/crm/auth/me` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:188 |
| POST `/api/crm/auth/refresh` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:222 |
| GET `/api/crm/auth/validate` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:272 |
| GET `/api/crm/auth/verify` | sales-crm/src/main/java/com/erp/crm/modules/auth/controller/AuthController.java:125 |
| DELETE `/api/crm/automation/round-robin-pools/{id}` | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:135 |
| GET `/api/crm/automation/round-robin-pools/{id}` | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:116 |
| PUT `/api/crm/automation/round-robin-pools/{id}` | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:125 |
| GET `/api/crm/automation/rules/{id}` | sales-crm/src/main/java/com/erp/crm/modules/automation/controller/CrmAutomationController.java:68 |
| DELETE `/api/crm/campaigns/{id}` | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:66 |
| GET `/api/crm/campaigns/{id}` | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:47 |
| PUT `/api/crm/campaigns/{id}` | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:56 |
| GET `/api/crm/campaigns/attribution` | sales-crm/src/main/java/com/erp/crm/modules/campaign/controller/CrmCampaignController.java:93 |
| GET `/api/crm/contacts/{id}` | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmContactController.java:58 |
| POST} `/api/crm/contacts/{id}` | sales-crm/src/main/java/com/erp/crm/modules/account/controller/CrmContactController.java:39 |
| POST `/api/crm/integrations/{id}/disconnect` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:200 |
| GET `/api/crm/integrations/facebook/account` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:160 |
| POST `/api/crm/integrations/facebook/pages/{pageId}/mapping` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:147 |
| POST `/api/crm/integrations/facebook/pages/{pageId}/subscribe` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:137 |
| GET `/api/crm/integrations/facebook/webhook` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:268 |
| POST `/api/crm/integrations/facebook/webhook` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:284 |
| GET `/api/crm/integrations/oauth/{providerCode}/authorize` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:96 |
| GET `/api/crm/integrations/oauth/{providerCode}/callback` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:107 |
| POST `/api/crm/integrations/oauth/{providerCode}/callback` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:125 |
| GET `/api/crm/integrations/providers/{code}` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:51 |
| GET `/api/crm/integrations/webhook/{slug}` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:299 |
| POST `/api/crm/integrations/webhook/{slug}` | sales-crm/src/main/java/com/erp/crm/modules/integration/controller/CrmIntegrationController.java:335 |
| GET `/api/crm/leads/import/batches/{id}` | sales-crm/src/main/java/com/erp/crm/modules/lead/controller/CrmLeadController.java:142 |
| GET `/api/crm/opportunities/{id}` | sales-crm/src/main/java/com/erp/crm/modules/pipeline/controller/CrmOpportunityController.java:45 |
| PATCH `/api/crm/settings/company` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:32 |
| GET `/api/crm/settings/sources` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:77 |
| POST `/api/crm/settings/sources` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:86 |
| DELETE `/api/crm/settings/sources/{id}` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:105 |
| PUT `/api/crm/settings/sources/{id}` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:95 |
| GET `/api/crm/settings/statuses` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:41 |
| POST `/api/crm/settings/statuses` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:49 |
| DELETE `/api/crm/settings/statuses/{id}` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:68 |
| PUT `/api/crm/settings/statuses/{id}` | sales-crm/src/main/java/com/erp/crm/modules/setting/controller/CrmSettingController.java:58 |
| GET `/api/crm/tasks/{id}` | sales-crm/src/main/java/com/erp/crm/modules/activity/controller/CrmTaskController.java:39 |
| POST `/api/crm/workflows/callback` | sales-crm/src/main/java/com/erp/crm/modules/workflow/controller/CrmWorkflowController.java:27 |
| GET `/api/gst/ecl` | account-main/src/main/java/com/erp/account/modules/report/gst/ecl/controller/ElectronicCreditLedgerController.java:19 |
| GET `/api/gst/ecl/{companyId}/{financialYearId}/{month}` | account-main/src/main/java/com/erp/account/modules/report/gst/ecl/controller/ElectronicCreditLedgerController.java:24 |
| GET `/api/gst/gstr2b/{companyId}` | account-main/src/main/java/com/erp/account/modules/report/gst/gstr2b/controller/Gstr2bReconciliationController.java:19 |
| GET `/api/hr/accounting-postings` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:26 |
| POST `/api/hr/accounting-postings` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:38 |
| DELETE `/api/hr/accounting-postings/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:70 |
| GET `/api/hr/accounting-postings/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:33 |
| PUT `/api/hr/accounting-postings/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollAccountingPostingController.java:45 |
| GET `/api/hr/announcements` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrAnnouncementController.java:24 |
| POST `/api/hr/announcements` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrAnnouncementController.java:36 |
| DELETE `/api/hr/announcements/{id}` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrAnnouncementController.java:49 |
| GET `/api/hr/announcements/{id}` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrAnnouncementController.java:31 |
| PUT `/api/hr/announcements/{id}` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrAnnouncementController.java:43 |
| GET `/api/hr/attendance-corrections` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceCorrectionController.java:27 |
| POST `/api/hr/attendance-corrections` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceCorrectionController.java:39 |
| DELETE `/api/hr/attendance-corrections/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceCorrectionController.java:61 |
| GET `/api/hr/attendance-corrections/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceCorrectionController.java:34 |
| PUT `/api/hr/attendance-corrections/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceCorrectionController.java:46 |
| GET `/api/hr/attendance-punches` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendancePunchController.java:24 |
| POST `/api/hr/attendance-punches` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendancePunchController.java:36 |
| GET `/api/hr/attendance-punches/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendancePunchController.java:31 |
| POST `/api/hr/attendance-records` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceRecordController.java:47 |
| DELETE `/api/hr/attendance-records/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceRecordController.java:71 |
| GET `/api/hr/attendance-records/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceRecordController.java:42 |
| PUT `/api/hr/attendance-records/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/AttendanceRecordController.java:54 |
| GET `/api/hr/biometric-device-logs` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceLogController.java:24 |
| POST `/api/hr/biometric-device-logs` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceLogController.java:36 |
| GET `/api/hr/biometric-device-logs/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceLogController.java:31 |
| GET `/api/hr/biometric-devices` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceController.java:24 |
| POST `/api/hr/biometric-devices` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceController.java:36 |
| DELETE `/api/hr/biometric-devices/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceController.java:49 |
| GET `/api/hr/biometric-devices/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceController.java:31 |
| PUT `/api/hr/biometric-devices/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricDeviceController.java:43 |
| GET `/api/hr/biometric-mappings` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeBiometricMappingController.java:24 |
| POST `/api/hr/biometric-mappings` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeBiometricMappingController.java:36 |
| DELETE `/api/hr/biometric-mappings/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeBiometricMappingController.java:49 |
| GET `/api/hr/biometric-mappings/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeBiometricMappingController.java:31 |
| PUT `/api/hr/biometric-mappings/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeBiometricMappingController.java:43 |
| GET `/api/hr/biometric-sync-history` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricSyncHistoryController.java:24 |
| POST `/api/hr/biometric-sync-history` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricSyncHistoryController.java:36 |
| GET `/api/hr/biometric-sync-history/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricSyncHistoryController.java:31 |
| POST `/api/hr/biometric/webhook/push` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/BiometricWebhookController.java:47 |
| GET `/api/hr/branches` | hrms-service/src/main/java/com/mark2/hrms/org/controller/BranchController.java:27 |
| POST `/api/hr/branches` | hrms-service/src/main/java/com/mark2/hrms/org/controller/BranchController.java:39 |
| DELETE `/api/hr/branches/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/BranchController.java:59 |
| GET `/api/hr/branches/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/BranchController.java:34 |
| PUT `/api/hr/branches/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/BranchController.java:53 |
| GET `/api/hr/cost-centers` | hrms-service/src/main/java/com/mark2/hrms/org/controller/CostCenterController.java:24 |
| POST `/api/hr/cost-centers` | hrms-service/src/main/java/com/mark2/hrms/org/controller/CostCenterController.java:36 |
| DELETE `/api/hr/cost-centers/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/CostCenterController.java:48 |
| GET `/api/hr/cost-centers/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/CostCenterController.java:31 |
| PUT `/api/hr/cost-centers/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/CostCenterController.java:42 |
| GET `/api/hr/departments` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DepartmentController.java:24 |
| POST `/api/hr/departments` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DepartmentController.java:36 |
| DELETE `/api/hr/departments/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DepartmentController.java:48 |
| GET `/api/hr/departments/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DepartmentController.java:31 |
| PUT `/api/hr/departments/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DepartmentController.java:42 |
| GET `/api/hr/designations` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DesignationController.java:24 |
| POST `/api/hr/designations` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DesignationController.java:36 |
| DELETE `/api/hr/designations/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DesignationController.java:48 |
| GET `/api/hr/designations/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DesignationController.java:31 |
| PUT `/api/hr/designations/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/DesignationController.java:42 |
| GET `/api/hr/emergency-contacts` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmergencyContactController.java:24 |
| POST `/api/hr/emergency-contacts` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmergencyContactController.java:36 |
| DELETE `/api/hr/emergency-contacts/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmergencyContactController.java:49 |
| GET `/api/hr/emergency-contacts/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmergencyContactController.java:31 |
| PUT `/api/hr/emergency-contacts/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmergencyContactController.java:43 |
| GET `/api/hr/employee-documents` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeDocumentController.java:24 |
| POST `/api/hr/employee-documents` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeDocumentController.java:36 |
| DELETE `/api/hr/employee-documents/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeDocumentController.java:49 |
| GET `/api/hr/employee-documents/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeDocumentController.java:31 |
| PUT `/api/hr/employee-documents/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeDocumentController.java:43 |
| GET `/api/hr/employee-loans` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeLoanController.java:24 |
| POST `/api/hr/employee-loans` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeLoanController.java:36 |
| DELETE `/api/hr/employee-loans/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeLoanController.java:49 |
| GET `/api/hr/employee-loans/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeLoanController.java:31 |
| PUT `/api/hr/employee-loans/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeLoanController.java:43 |
| GET `/api/hr/employee-profiles` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeProfileController.java:24 |
| POST `/api/hr/employee-profiles` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeProfileController.java:36 |
| DELETE `/api/hr/employee-profiles/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeProfileController.java:49 |
| GET `/api/hr/employee-profiles/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeProfileController.java:31 |
| PUT `/api/hr/employee-profiles/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeProfileController.java:43 |
| GET `/api/hr/employee-salaries` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryController.java:24 |
| POST `/api/hr/employee-salaries` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryController.java:36 |
| DELETE `/api/hr/employee-salaries/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryController.java:49 |
| GET `/api/hr/employee-salaries/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryController.java:31 |
| PUT `/api/hr/employee-salaries/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryController.java:43 |
| GET `/api/hr/employee-salary-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryComponentController.java:24 |
| POST `/api/hr/employee-salary-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryComponentController.java:36 |
| DELETE `/api/hr/employee-salary-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryComponentController.java:49 |
| GET `/api/hr/employee-salary-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryComponentController.java:31 |
| PUT `/api/hr/employee-salary-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/EmployeeSalaryComponentController.java:43 |
| GET `/api/hr/employees` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeController.java:27 |
| POST `/api/hr/employees` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeController.java:44 |
| DELETE `/api/hr/employees/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeController.java:64 |
| GET `/api/hr/employees/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeController.java:39 |
| PUT `/api/hr/employees/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeController.java:58 |
| GET `/api/hr/employees/me` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeController.java:34 |
| GET `/api/hr/employment-history` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmploymentHistoryController.java:24 |
| POST `/api/hr/employment-history` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmploymentHistoryController.java:36 |
| DELETE `/api/hr/employment-history/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmploymentHistoryController.java:49 |
| GET `/api/hr/employment-history/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmploymentHistoryController.java:31 |
| PUT `/api/hr/employment-history/{id}` | hrms-service/src/main/java/com/mark2/hrms/employee/controller/EmployeeEmploymentHistoryController.java:43 |
| GET `/api/hr/face-cameras` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceRecognitionCameraController.java:24 |
| POST `/api/hr/face-cameras` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceRecognitionCameraController.java:36 |
| DELETE `/api/hr/face-cameras/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceRecognitionCameraController.java:49 |
| GET `/api/hr/face-cameras/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceRecognitionCameraController.java:31 |
| PUT `/api/hr/face-cameras/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceRecognitionCameraController.java:43 |
| GET `/api/hr/face-profiles` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeFaceProfileController.java:24 |
| POST `/api/hr/face-profiles` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeFaceProfileController.java:36 |
| DELETE `/api/hr/face-profiles/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeFaceProfileController.java:51 |
| GET `/api/hr/face-profiles/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/EmployeeFaceProfileController.java:31 |
| GET `/api/hr/face-verification-logs` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceVerificationLogController.java:24 |
| POST `/api/hr/face-verification-logs` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceVerificationLogController.java:36 |
| GET `/api/hr/face-verification-logs/{id}` | hrms-service/src/main/java/com/mark2/hrms/attendance/controller/FaceVerificationLogController.java:31 |
| GET `/api/hr/fnf-settlements` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/FnfSettlementController.java:24 |
| POST `/api/hr/fnf-settlements` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/FnfSettlementController.java:36 |
| DELETE `/api/hr/fnf-settlements/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/FnfSettlementController.java:49 |
| GET `/api/hr/fnf-settlements/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/FnfSettlementController.java:31 |
| PUT `/api/hr/fnf-settlements/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/FnfSettlementController.java:43 |
| GET `/api/hr/holidays` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/HolidayController.java:24 |
| POST `/api/hr/holidays` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/HolidayController.java:36 |
| DELETE `/api/hr/holidays/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/HolidayController.java:49 |
| GET `/api/hr/holidays/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/HolidayController.java:31 |
| PUT `/api/hr/holidays/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/HolidayController.java:43 |
| POST `/api/hr/leave-applications` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveApplicationController.java:39 |
| DELETE `/api/hr/leave-applications/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveApplicationController.java:61 |
| GET `/api/hr/leave-applications/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveApplicationController.java:34 |
| PUT `/api/hr/leave-applications/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveApplicationController.java:46 |
| GET `/api/hr/leave-balances` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveBalanceController.java:24 |
| POST `/api/hr/leave-balances` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveBalanceController.java:36 |
| DELETE `/api/hr/leave-balances/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveBalanceController.java:49 |
| GET `/api/hr/leave-balances/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveBalanceController.java:31 |
| PUT `/api/hr/leave-balances/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveBalanceController.java:43 |
| GET `/api/hr/leave-ledger-entries` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveLedgerEntryController.java:24 |
| POST `/api/hr/leave-ledger-entries` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveLedgerEntryController.java:36 |
| GET `/api/hr/leave-ledger-entries/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveLedgerEntryController.java:31 |
| GET `/api/hr/leave-policies` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeavePolicyController.java:24 |
| POST `/api/hr/leave-policies` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeavePolicyController.java:36 |
| DELETE `/api/hr/leave-policies/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeavePolicyController.java:49 |
| GET `/api/hr/leave-policies/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeavePolicyController.java:31 |
| PUT `/api/hr/leave-policies/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeavePolicyController.java:43 |
| GET `/api/hr/leave-types` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveTypeController.java:24 |
| POST `/api/hr/leave-types` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveTypeController.java:36 |
| DELETE `/api/hr/leave-types/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveTypeController.java:49 |
| GET `/api/hr/leave-types/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveTypeController.java:31 |
| PUT `/api/hr/leave-types/{id}` | hrms-service/src/main/java/com/mark2/hrms/leave/controller/LeaveTypeController.java:43 |
| GET `/api/hr/loan-repayments` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/LoanRepaymentController.java:24 |
| POST `/api/hr/loan-repayments` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/LoanRepaymentController.java:36 |
| DELETE `/api/hr/loan-repayments/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/LoanRepaymentController.java:49 |
| GET `/api/hr/loan-repayments/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/LoanRepaymentController.java:31 |
| PUT `/api/hr/loan-repayments/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/LoanRepaymentController.java:43 |
| GET `/api/hr/overtime-records` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/OvertimeRecordController.java:24 |
| POST `/api/hr/overtime-records` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/OvertimeRecordController.java:36 |
| DELETE `/api/hr/overtime-records/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/OvertimeRecordController.java:49 |
| GET `/api/hr/overtime-records/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/OvertimeRecordController.java:31 |
| PUT `/api/hr/overtime-records/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/OvertimeRecordController.java:43 |
| GET `/api/hr/payroll-arrears` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollArrearsController.java:24 |
| POST `/api/hr/payroll-arrears` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollArrearsController.java:36 |
| DELETE `/api/hr/payroll-arrears/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollArrearsController.java:49 |
| GET `/api/hr/payroll-arrears/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollArrearsController.java:31 |
| PUT `/api/hr/payroll-arrears/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollArrearsController.java:43 |
| GET `/api/hr/payroll-item-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemComponentController.java:24 |
| POST `/api/hr/payroll-item-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemComponentController.java:36 |
| DELETE `/api/hr/payroll-item-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemComponentController.java:49 |
| GET `/api/hr/payroll-item-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemComponentController.java:31 |
| PUT `/api/hr/payroll-item-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemComponentController.java:43 |
| GET `/api/hr/payroll-items` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemController.java:24 |
| POST `/api/hr/payroll-items` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemController.java:36 |
| DELETE `/api/hr/payroll-items/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemController.java:49 |
| GET `/api/hr/payroll-items/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemController.java:31 |
| PUT `/api/hr/payroll-items/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollItemController.java:43 |
| POST `/api/hr/payroll-runs` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:44 |
| DELETE `/api/hr/payroll-runs/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:83 |
| GET `/api/hr/payroll-runs/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:39 |
| PUT `/api/hr/payroll-runs/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayrollRunController.java:58 |
| GET `/api/hr/payslips` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:39 |
| POST `/api/hr/payslips` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:51 |
| DELETE `/api/hr/payslips/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:88 |
| GET `/api/hr/payslips/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:46 |
| PUT `/api/hr/payslips/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/PayslipController.java:58 |
| GET `/api/hr/reports/esi-summary` | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:72 |
| GET `/api/hr/reports/pf-summary` | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:62 |
| GET `/api/hr/reports/pt-summary` | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:82 |
| GET `/api/hr/reports/statutory-summary` | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:52 |
| GET `/api/hr/reports/tds-summary` | hrms-service/src/main/java/com/mark2/hrms/report/controller/HrReportController.java:92 |
| GET `/api/hr/requests` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrRequestController.java:27 |
| POST `/api/hr/requests` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrRequestController.java:39 |
| DELETE `/api/hr/requests/{id}` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrRequestController.java:61 |
| GET `/api/hr/requests/{id}` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrRequestController.java:34 |
| PUT `/api/hr/requests/{id}` | hrms-service/src/main/java/com/mark2/hrms/ess/controller/HrRequestController.java:46 |
| GET `/api/hr/salary-advances` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryAdvanceController.java:27 |
| POST `/api/hr/salary-advances` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryAdvanceController.java:39 |
| DELETE `/api/hr/salary-advances/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryAdvanceController.java:61 |
| GET `/api/hr/salary-advances/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryAdvanceController.java:34 |
| PUT `/api/hr/salary-advances/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryAdvanceController.java:46 |
| GET `/api/hr/salary-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryComponentController.java:24 |
| POST `/api/hr/salary-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryComponentController.java:36 |
| DELETE `/api/hr/salary-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryComponentController.java:49 |
| GET `/api/hr/salary-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryComponentController.java:31 |
| PUT `/api/hr/salary-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryComponentController.java:43 |
| GET `/api/hr/salary-structure-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureComponentController.java:24 |
| POST `/api/hr/salary-structure-components` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureComponentController.java:36 |
| DELETE `/api/hr/salary-structure-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureComponentController.java:49 |
| GET `/api/hr/salary-structure-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureComponentController.java:31 |
| PUT `/api/hr/salary-structure-components/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureComponentController.java:43 |
| GET `/api/hr/salary-structures` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureController.java:24 |
| POST `/api/hr/salary-structures` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureController.java:36 |
| DELETE `/api/hr/salary-structures/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureController.java:49 |
| GET `/api/hr/salary-structures/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureController.java:31 |
| PUT `/api/hr/salary-structures/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/SalaryStructureController.java:43 |
| GET `/api/hr/shifts` | hrms-service/src/main/java/com/mark2/hrms/org/controller/ShiftController.java:24 |
| POST `/api/hr/shifts` | hrms-service/src/main/java/com/mark2/hrms/org/controller/ShiftController.java:36 |
| DELETE `/api/hr/shifts/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/ShiftController.java:48 |
| GET `/api/hr/shifts/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/ShiftController.java:31 |
| PUT `/api/hr/shifts/{id}` | hrms-service/src/main/java/com/mark2/hrms/org/controller/ShiftController.java:42 |
| GET `/api/hr/statutory-rules` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/StatutoryRuleConfigController.java:24 |
| POST `/api/hr/statutory-rules` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/StatutoryRuleConfigController.java:36 |
| DELETE `/api/hr/statutory-rules/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/StatutoryRuleConfigController.java:49 |
| GET `/api/hr/statutory-rules/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/StatutoryRuleConfigController.java:31 |
| PUT `/api/hr/statutory-rules/{id}` | hrms-service/src/main/java/com/mark2/hrms/payroll/controller/StatutoryRuleConfigController.java:43 |
| POST `/api/hr/workflow` | hrms-service/src/main/java/com/mark2/hrms/integration/workflow/WorkflowCallbackController.java:26 |
| POST `/api/hr/workflow/callback` | hrms-service/src/main/java/com/mark2/hrms/integration/workflow/WorkflowCallbackController.java:26 |
| GET `/api/hr/workforce-allocations` | hrms-service/src/main/java/com/mark2/hrms/workforce/controller/WorkforceAllocationController.java:24 |
| POST `/api/hr/workforce-allocations` | hrms-service/src/main/java/com/mark2/hrms/workforce/controller/WorkforceAllocationController.java:36 |
| DELETE `/api/hr/workforce-allocations/{id}` | hrms-service/src/main/java/com/mark2/hrms/workforce/controller/WorkforceAllocationController.java:49 |
| GET `/api/hr/workforce-allocations/{id}` | hrms-service/src/main/java/com/mark2/hrms/workforce/controller/WorkforceAllocationController.java:31 |
| PUT `/api/hr/workforce-allocations/{id}` | hrms-service/src/main/java/com/mark2/hrms/workforce/controller/WorkforceAllocationController.java:43 |
| GET `/api/inventory/auth/callback` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:77 |
| GET `/api/inventory/auth/login` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:61 |
| POST `/api/inventory/auth/logout` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:157 |
| GET `/api/inventory/auth/me` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:188 |
| POST `/api/inventory/auth/refresh` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:222 |
| GET `/api/inventory/auth/validate` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:272 |
| GET `/api/inventory/auth/verify` | inventory/src/main/java/com/erp/inventory/modules/auth/controller/AuthController.java:125 |
| POST `/api/inventory/integration/delivery-challan/stock-out` | inventory/src/main/java/com/erp/inventory/modules/integration/deliverychallan/controller/DeliveryChallanIntegrationController.java:24 |
| GET `/api/inventory/integration/production/movements/by-idempotency/{idempotencyKey}` | inventory/src/main/java/com/erp/inventory/modules/integration/production/controller/ProductionStockOutIntegrationController.java:55 |
| POST `/api/inventory/integration/production/stock-in` | inventory/src/main/java/com/erp/inventory/modules/integration/production/controller/ProductionStockInIntegrationController.java:32 |
| POST `/api/inventory/integration/production/stock-in-costed` | inventory/src/main/java/com/erp/inventory/modules/integration/production/controller/ProductionStockInIntegrationController.java:56 |
| POST `/api/inventory/integration/production/stock-out` | inventory/src/main/java/com/erp/inventory/modules/integration/production/controller/ProductionStockOutIntegrationController.java:33 |
| GET `/api/inventory/integration/production/stock-out/{inventoryMovementId}/cost` | inventory/src/main/java/com/erp/inventory/modules/integration/production/controller/ProductionStockOutCostIntegrationController.java:23 |
| POST `/api/inventory/integration/purchase-invoice/stock-in` | inventory/src/main/java/com/erp/inventory/modules/integration/purchaseinvoice/controller/PurchaseInvoiceIntegrationController.java:24 |
| POST `/api/inventory/integration/sales-invoice/stock-out` | inventory/src/main/java/com/erp/inventory/modules/integration/salesinvoice/controller/SalesInvoiceIntegrationController.java:25 |
| POST `/api/inventory/stock-adjustments/{id}/approve` | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:56 |
| POST `/api/inventory/stock-adjustments/{id}/cancel` | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:73 |
| POST `/api/inventory/stock-adjustments/{id}/reject` | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:64 |
| POST `/api/inventory/stock-adjustments/{id}/submit` | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:47 |
| POST `/api/inventory/stock-adjustments/{id}/submit-for-approval` | inventory/src/main/java/com/erp/inventory/modules/adjustment/controller/StockAdjustmentController.java:47 |
| GET `/api/inventory/stock-reservations/by-idempotency/{idempotencyKey}` | inventory/src/main/java/com/erp/inventory/modules/reservation/controller/StockReservationController.java:54 |
| POST `/api/inventory/stock-transfers/{id}/approve` | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:67 |
| POST `/api/inventory/stock-transfers/{id}/cancel` | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:84 |
| POST `/api/inventory/stock-transfers/{id}/reject` | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:75 |
| POST `/api/inventory/stock-transfers/{id}/submit` | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:58 |
| POST `/api/inventory/stock-transfers/{id}/submit-for-approval` | inventory/src/main/java/com/erp/inventory/modules/transfer/controller/StockTransferController.java:58 |
| POST `/api/inventory/warehouses/getWarehouseAccount` | inventory/src/main/java/com/erp/inventory/modules/warehouse/controller/WarehouseController.java:66 |
| POST `/api/inventory/workflow/callback` | inventory/src/main/java/com/erp/inventory/modules/workflow/controller/WorkflowCallbackController.java:30 |
| POST `/api/manufacturing/boms/{id}/submit-for-approval` | manufacturing/src/main/java/com/erp/manufacturing/bom/controller/BomController.java:56 |
| GET `/api/manufacturing/production-orders` | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:31 |
| POST `/api/manufacturing/production-orders/{id}/release-reservation` | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderInventoryController.java:38 |
| POST `/api/manufacturing/production-orders/{id}/submit-for-approval` | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:76 |
| GET `/api/manufacturing/production-orders/company/{companyId}` | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:36 |
| POST `/api/manufacturing/production-orders/from-bom/{bomId}` | manufacturing/src/main/java/com/erp/manufacturing/productionorder/controller/ProductionOrderController.java:59 |
| GET `/api/manufacturing/wip` | manufacturing/src/main/java/com/erp/manufacturing/wip/controller/ProductionWipController.java:25 |
| GET `/api/manufacturing/wip/{id}` | manufacturing/src/main/java/com/erp/manufacturing/wip/controller/ProductionWipController.java:31 |
| POST `/api/manufacturing/workflow/callback` | manufacturing/src/main/java/com/erp/manufacturing/workflow/controller/WorkflowCallbackController.java:26 |
| GET `/api/organization/appearance` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:50 |
| PUT `/api/organization/appearance` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:59 |
| POST `/api/organization/appearance/reset` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:76 |
| POST `/api/organization/appearance/upload-asset` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAppearanceController.java:89 |
| GET `/api/organization/members` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:257 |
| DELETE `/api/organization/members/{memberId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:113 |
| PATCH `/api/organization/members/{memberId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:90 |
| PUT `/api/organization/members/{memberId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:83 |
| POST `/api/organization/members/{memberId}/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:121 |
| DELETE `/api/organization/members/{memberId}/companies/{companyId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:177 |
| PUT `/api/organization/members/{memberId}/companies/{companyId}/role` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:133 |
| PUT `/api/organization/members/{memberId}/companies/{companyId}/roles` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:147 |
| DELETE `/api/organization/members/{memberId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:168 |
| POST `/api/organization/members/{memberId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:159 |
| GET `/api/organization/members/{memberId}/companies/access` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:271 |
| DELETE `/api/organization/members/{memberId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:298 |
| GET `/api/organization/members/{memberId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:283 |
| PUT `/api/organization/members/{memberId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:289 |
| POST `/api/organization/members/{memberId}/resend-invite` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:50 |
| PATCH `/api/organization/members/{memberId}/status` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:71 |
| GET `/api/organization/members/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:264 |
| POST `/api/organization/members/invite` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:39 |
| PATCH `/api/organization/members/user/{userId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:105 |
| PUT `/api/organization/members/user/{userId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:97 |
| POST `/api/organization/members/user/{userId}/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:187 |
| DELETE `/api/organization/members/user/{userId}/companies/{companyId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:248 |
| PUT `/api/organization/members/user/{userId}/companies/{companyId}/role` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:200 |
| PUT `/api/organization/members/user/{userId}/companies/{companyId}/roles` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:215 |
| DELETE `/api/organization/members/user/{userId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:238 |
| POST `/api/organization/members/user/{userId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:228 |
| GET `/api/organization/members/user/{userId}/companies/access` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:277 |
| DELETE `/api/organization/members/user/{userId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:321 |
| GET `/api/organization/members/user/{userId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:304 |
| PUT `/api/organization/members/user/{userId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:311 |
| POST `/api/organization/members/user/{userId}/resend-invite` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:60 |
| GET `/api/organization/workflows/internal/{organizationId}/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:130 |
| GET `/api/organization/workflows/internal/active-ids` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:121 |
| POST `/api/organization/workflows/provision-company/{companyId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:69 |
| POST `/api/organization/workflows/provision-from-platform` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:104 |
| POST `/api/organization/workflows/reconcile` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:42 |
| GET `/api/sales/sales-orders` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:123 |
| GET `/api/sales/sales-orders/{id}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:70 |
| PUT `/api/sales/sales-orders/{id}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:140 |
| POST `/api/sales/sales-orders/{id}/approve` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:93 |
| POST `/api/sales/sales-orders/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:113 |
| POST `/api/sales/sales-orders/{id}/confirm` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:103 |
| POST `/api/sales/sales-orders/{salesOrderId}/generate-invoice` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:153 |
| POST `/api/sales/sales-orders/{id}/submit` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| POST `/api/sales/sales-orders/{id}/submit-approval` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| POST `/api/sales/sales-orders/{id}/submit-for-approval` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:80 |
| POST `/api/sales/sales-orders/from-proforma-invoice/{piId}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:43 |
| POST `/api/sales/sales-orders/from-quotation/{quotationId}` | account-main/src/main/java/com/erp/account/modules/salesorder/controller/SalesOrderController.java:57 |
| GET `/api/settings` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:79 |
| PUT `/api/settings` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:86 |
| GET `/api/settings/{companyId:[0-9a-fA-F\\-]{36}}` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:102 |
| PUT `/api/settings/{companyId:[0-9a-fA-F\\-]{36}}` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:109 |
| GET `/api/sso` | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:57 |
| POST `/api/sso/admin/auth/login` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAuthController.java:26 |
| POST `/api/sso/admin/auth/logout` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformAuthController.java:38 |
| GET `/api/sso/admin/permissions` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminPermissionController.java:21 |
| POST `/api/sso/admin/permissions` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminPermissionController.java:26 |
| GET `/api/sso/admin/role-templates` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:26 |
| POST `/api/sso/admin/role-templates` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/SystemAdminRoleTemplateController.java:43 |
| GET `/api/sso/admin/support-sessions/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformSupportController.java:43 |
| GET `/api/sso/admin/support-sessions/{id}/context` | ERP_System/src/main/java/com/erp/auth_service/controller/platform/PlatformSupportController.java:64 |
| POST `/api/sso/billing/v1/webhooks/payment` | ERP_System/src/main/java/com/erp/auth_service/controller/PublicBillingController.java:253 |
| POST `/api/sso/billing/webhook/{provider}` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| POST `/api/sso/billing/webhook/razorpay` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| GET `/api/sso/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:65 |
| POST `/api/sso/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:29 |
| DELETE `/api/sso/companies/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:84 |
| GET `/api/sso/companies/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:51 |
| PUT `/api/sso/companies/{id}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:41 |
| PATCH `/api/sso/companies/{id}/status` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:93 |
| GET `/api/sso/companies/code/{companyCode}` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:58 |
| GET `/api/sso/companies/company-verify` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:106 |
| GET `/api/sso/companies/open` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:101 |
| GET `/api/sso/company/company-verify` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyController.java:106 |
| GET `/api/sso/me` | ERP_System/src/main/java/com/erp/auth_service/controller/AuthController.java:299 |
| PATCH `/api/sso/organization/members/{memberId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:90 |
| PUT `/api/sso/organization/members/{memberId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:83 |
| PUT `/api/sso/organization/members/{memberId}/companies/{companyId}/roles` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:147 |
| DELETE `/api/sso/organization/members/{memberId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:168 |
| POST `/api/sso/organization/members/{memberId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:159 |
| GET `/api/sso/organization/members/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:264 |
| PATCH `/api/sso/organization/members/user/{userId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:105 |
| PUT `/api/sso/organization/members/user/{userId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:97 |
| POST `/api/sso/organization/members/user/{userId}/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:187 |
| DELETE `/api/sso/organization/members/user/{userId}/companies/{companyId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:248 |
| PUT `/api/sso/organization/members/user/{userId}/companies/{companyId}/role` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:200 |
| PUT `/api/sso/organization/members/user/{userId}/companies/{companyId}/roles` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:215 |
| DELETE `/api/sso/organization/members/user/{userId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:238 |
| POST `/api/sso/organization/members/user/{userId}/companies/{companyId}/roles/{roleId}` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:228 |
| DELETE `/api/sso/organization/members/user/{userId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:321 |
| GET `/api/sso/organization/members/user/{userId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:304 |
| PUT `/api/sso/organization/members/user/{userId}/default-company` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:311 |
| POST `/api/sso/organization/members/user/{userId}/resend-invite` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationAdministrationController.java:60 |
| GET `/api/sso/organization/workflows/internal/{organizationId}/companies` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:130 |
| GET `/api/sso/organization/workflows/internal/active-ids` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:121 |
| POST `/api/sso/organization/workflows/provision-from-platform` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationWorkflowController.java:104 |
| GET `/api/sso/permissions/user/{userId}/active` | ERP_System/src/main/java/com/erp/auth_service/controller/PermissionController.java:65 |
| GET `/api/sso/settings` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:79 |
| PUT `/api/sso/settings` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:86 |
| GET `/api/sso/settings/{companyId:[0-9a-fA-F\\-]{36}}` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:102 |
| PUT `/api/sso/settings/{companyId:[0-9a-fA-F\\-]{36}}` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:109 |
| GET `/api/sso/settings/general` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:79 |
| PUT `/api/sso/settings/general` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:86 |
| GET `/api/sso/settings/localization` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:56 |
| PUT `/api/sso/settings/localization` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:63 |
| GET `/api/sso/settings/organization` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:33 |
| PUT `/api/sso/settings/organization` | ERP_System/src/main/java/com/erp/auth_service/controller/GeneralSettingsController.java:40 |
| GET `/api/sso/subscription` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSubscriptionController.java:24 |
| GET `/api/sso/subscription-plans` | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionPlanController.java:35 |
| GET `/api/sso/subscription/usage` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSubscriptionController.java:38 |
| GET `/api/sso/subscriptions/{organizationId}/invoices` | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:89 |
| GET `/api/sso/subscriptions/{organizationId}/invoices/{invoiceId}` | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:98 |
| GET `/api/sso/subscriptions/{organizationId}/invoices/{invoiceId}/download` | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:111 |
| GET `/api/sso/subscriptions/{organizationId}/payments` | ERP_System/src/main/java/com/erp/auth_service/controller/SubscriptionCheckoutController.java:80 |
| GET `/api/sso/user-manual/guide` | ERP_System/src/main/java/com/erp/auth_service/controller/CompanyUserManualGuideController.java:21 |
| POST `/api/sso/webhooks/{provider}` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| POST `/api/sso/webhooks/razorpay` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| GET `/api/subscription` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSubscriptionController.java:24 |
| GET `/api/subscription/usage` | ERP_System/src/main/java/com/erp/auth_service/controller/OrganizationSubscriptionController.java:38 |
| POST `/api/v1/account/workflow` | account-main/src/main/java/com/erp/account/integration/workflow/controller/WorkflowCallbackController.java:33 |
| POST `/api/v1/account/workflow/callback` | account-main/src/main/java/com/erp/account/integration/workflow/controller/WorkflowCallbackController.java:33 |
| GET `/api/v1/admin/einvoice/iris/platform-config/{environment}` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:28 |
| PUT `/api/v1/admin/einvoice/iris/platform-config/{environment}` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:35 |
| POST `/api/v1/admin/einvoice/iris/platform-config/{environment}/approval` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:53 |
| GET `/api/v1/admin/einvoice/iris/platform-config/{environment}/audit-logs` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:62 |
| POST `/api/v1/admin/einvoice/iris/platform-config/{environment}/rotate` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/PlatformIrpConfigController.java:44 |
| POST `/api/v1/crm/workflows/callback` | sales-crm/src/main/java/com/erp/crm/modules/workflow/controller/CrmWorkflowController.java:27 |
| GET `/api/v1/einvoice/config` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:90 |
| PUT `/api/v1/einvoice/config` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:101 |
| POST `/api/v1/einvoice/invoices/{id}/cancel` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:67 |
| POST `/api/v1/einvoice/invoices/{id}/generate` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:33 |
| POST `/api/v1/einvoice/invoices/{id}/reconcile` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:79 |
| GET `/api/v1/einvoice/invoices/{id}/status` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:47 |
| GET `/api/v1/einvoice/iris/readiness` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:136 |
| GET `/api/v1/einvoice/jobs/{jobId}` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:57 |
| GET `/api/v1/einvoice/organization-setting` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:111 |
| PUT `/api/v1/einvoice/organization-setting` | account-main/src/main/java/com/erp/account/modules/einvoice/controller/EInvoiceController.java:120 |
| POST `/api/v1/hr/workflow` | hrms-service/src/main/java/com/mark2/hrms/integration/workflow/WorkflowCallbackController.java:26 |
| POST `/api/v1/hr/workflow/callback` | hrms-service/src/main/java/com/mark2/hrms/integration/workflow/WorkflowCallbackController.java:26 |
| POST `/api/v1/inventory/workflow/callback` | inventory/src/main/java/com/erp/inventory/modules/workflow/controller/WorkflowCallbackController.java:30 |
| POST `/api/v1/manufacturing/workflow/callback` | manufacturing/src/main/java/com/erp/manufacturing/workflow/controller/WorkflowCallbackController.java:26 |
| GET `/api/v1/workflow/admin/templates` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:32 |
| POST `/api/v1/workflow/admin/templates` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:46 |
| PATCH} `/api/v1/workflow/admin/templates/{id}/toggle` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:68 |
| PATCH} `/api/v1/workflow/admin/templates/{id}/toggle-active` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:68 |
| POST `/api/v1/workflow/admin/templates/provision-company/{companyId}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:94 |
| DELETE `/api/v1/workflow/attachments/{id}` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowAttachmentController.java:60 |
| GET `/api/v1/workflow/attachments/download/{attachmentId}` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowAttachmentController.java:43 |
| GET `/api/v1/workflow/automation` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:129 |
| POST `/api/v1/workflow/automation` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:115 |
| DELETE `/api/v1/workflow/automation/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:210 |
| GET `/api/v1/workflow/automation/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:144 |
| PUT `/api/v1/workflow/automation/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:154 |
| PUT `/api/v1/workflow/automation/{id}/draft` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:154 |
| POST `/api/v1/workflow/automation/{id}/duplicate` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:199 |
| PATCH `/api/v1/workflow/automation/{id}/folder` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:253 |
| POST `/api/v1/workflow/automation/{id}/publish` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:175 |
| POST `/api/v1/workflow/automation/{id}/rollback` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:242 |
| POST `/api/v1/workflow/automation/{id}/toggle-active` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:189 |
| POST} `/api/v1/workflow/automation/{id}/validate` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:165 |
| GET `/api/v1/workflow/automation/{id}/versions` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:220 |
| GET `/api/v1/workflow/automation/{id}/versions/{versionNumber}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:231 |
| POST `/api/v1/workflow/automation/events/publish` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:99 |
| POST `/api/v1/workflow/automation/executions/{executionId}/cancel` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationExecutionHistoryController.java:136 |
| GET `/api/v1/workflow/automation/executions/{executionId}/live` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationExecutionHistoryController.java:146 |
| POST `/api/v1/workflow/automation/provision-defaults` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:53 |
| PUT `/api/v1/workflow/automation/workflows/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:154 |
| POST `/api/v1/workflow/automation/workflows/{id}/duplicate` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:199 |
| POST} `/api/v1/workflow/automation/workflows/{id}/validate` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:165 |
| GET `/api/v1/workflow/automation/workflows/{id}/versions/{versionNumber}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:231 |
| POST `/api/v1/workflow/automation/workflows/events/publish` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:99 |
| GET `/api/v1/workflow/automation/workflows/folders` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:269 |
| POST `/api/v1/workflow/automation/workflows/folders` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:284 |
| DELETE `/api/v1/workflow/automation/workflows/folders/{folderName}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:301 |
| POST `/api/v1/workflow/automation/workflows/provision-defaults` | workflow-service/src/main/java/com/erp/workflow/automation/controller/AutomationWorkflowController.java:53 |
| POST `/api/v1/workflow/callbacks/{id}/retry` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowCallbackAdminController.java:35 |
| GET `/api/v1/workflow/callbacks/exhausted` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowCallbackAdminController.java:25 |
| GET `/api/v1/workflow/notifications` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowNotificationController.java:25 |
| PATCH `/api/v1/workflow/notifications/{id}/read` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowNotificationController.java:40 |
| PATCH `/api/v1/workflow/notifications/read-all` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowNotificationController.java:47 |
| GET `/api/v1/workflow/notifications/unread-count` | workflow-service/src/main/java/com/erp/workflow/controller/WorkflowNotificationController.java:59 |
| POST `/api/v1/workflow/organization-templates/provision-company` | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:118 |
| POST `/api/v1/workflow/organization-templates/reconcile` | workflow-service/src/main/java/com/erp/workflow/controller/OrganizationWorkflowTemplateController.java:154 |
| GET `/api/v1/workflow/platform-templates/page` | workflow-service/src/main/java/com/erp/workflow/controller/PlatformWorkflowTemplateController.java:75 |
| POST `/api/webhooks/{provider}` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| POST `/api/webhooks/razorpay` | ERP_System/src/main/java/com/erp/auth_service/controller/BillingWebhookController.java:17 |
| GET `/api/workflow/v1/admin/templates` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:32 |
| POST `/api/workflow/v1/admin/templates` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:46 |
| DELETE `/api/workflow/v1/admin/templates/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:76 |
| GET `/api/workflow/v1/admin/templates/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:39 |
| PUT `/api/workflow/v1/admin/templates/{id}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:57 |
| PATCH} `/api/workflow/v1/admin/templates/{id}/toggle` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:68 |
| PATCH} `/api/workflow/v1/admin/templates/{id}/toggle-active` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:68 |
| GET `/api/workflow/v1/admin/templates/folders` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:104 |
| POST `/api/workflow/v1/admin/templates/folders` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:118 |
| DELETE `/api/workflow/v1/admin/templates/folders/{folderId}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:140 |
| PUT `/api/workflow/v1/admin/templates/folders/{folderId}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:129 |
| GET `/api/workflow/v1/admin/templates/folders/tree` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:111 |
| POST `/api/workflow/v1/admin/templates/provision-company/{companyId}` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:94 |
| POST `/api/workflow/v1/admin/templates/sync-all` | workflow-service/src/main/java/com/erp/workflow/automation/controller/SystemAdminAutomationTemplateController.java:84 |
| DELETE `/lines/{lineId}` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:124 |
| PUT `/lines/{lineId}` | account-main/src/main/java/com/erp/account/modules/budget/controller/BudgetHeaderController.java:113 |
