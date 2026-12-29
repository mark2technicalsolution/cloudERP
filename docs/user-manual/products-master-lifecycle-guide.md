# Products Master Lifecycle & Automation Guide

A complete, client-ready user manual covering all **6 items** under **Products** in Nexmool ERP (`cloudERP` / `mark2.in`):

1. **Products**
2. **Categories**
3. **Units of Measure**
4. **Product Prices**
5. **Product Batches**
6. **Product Serials**

---

## End-to-End Product Master Flow Diagram

```mermaid
flowchart TD
    A["2. Categories (Auto-Code + Parent Hierarchy)"] --> C["1. Products (Auto productCode, SKU, Type, Tracking, Valuation, GL Accounts)"]
    B["3. Units of Measure (Base UOM + ProductUom Conversion Factors)"] --> C
    C --> D["4. Product Prices (SELLING, PURCHASE, MRP, WHOLESALE, RETAIL, STANDARD)"]
    C -- "Tracking = BATCH or BATCH_AND_SERIAL" --> E["5. Product Batches (Auto batchNumber, Mfg/Expiry Dates, Supplier)"]
    C -- "Tracking = SERIAL or BATCH_AND_SERIAL" --> F["6. Product Serials (Auto/Manual serialNumber, Batch Link, Warranty Dates)"]
    D --> G["Sales, Purchase, Manufacturing & Stock Valuation"]
    E --> G
    F --> G
    G -. "Downstream Inventory & Mfg Events" .-> H["workflow-service (Stock Reservation, Transfer, Adjustment, Posting & Batch Quality Hold)"]
```

---

## 1. Products
**Screen Route:** Inventory → **Products** (`ProductManagement`, `ProductFormModal`, API: `/api/inventory/products`)

### 1.1 English Flowchart (`flowchart TD`) & Walkthrough

```mermaid
flowchart TD
    A["Create Product"] --> B["Enter Name, Type (GOODS/SERVICE), Category, Base UOM, Tracking, Valuation & Purchase Account"]
    B --> C{"SKU Unique in Company?"}
    C -- "Duplicate SKU" --> X1["Blocked: Product with SKU already exists"]
    C -- "Valid" --> D["Auto-Generate Unique productCode (e.g. PROD001)"]
    D --> E["Save Product (Status: ACTIVE / INACTIVE / BLOCKED)"]
    E --> F["Enable Price Lists, Batches (if BATCH/BATCH_AND_SERIAL) & Serials (if SERIAL/BATCH_AND_SERIAL)"]
    E -- "Delete" --> G{"Referenced in Stock / Orders?"}
    G -- "Yes" --> X2["Blocked: BusinessValidationException"]
    G -- "No" --> H["Delete / Deactivate Product"]
```

**Step-by-Step Flow Explanation:**
1. **Create Product:** Enter **Product Name**, **Product Type** (`GOODS` or `SERVICE`), **Category**, **Base UOM**, **Tracking Type** (`NONE`, `BATCH`, `SERIAL`, `BATCH_AND_SERIAL`), **Valuation Method** (`FIFO`, `WEIGHTED_AVERAGE`, `STANDARD_COST`), and **Purchase Account** (`purchaseAccountId`).
2. **Auto-Generated Code & SKU Check:** The backend automatically generates a unique `productCode` from the product name (`001`, `002`, ...) and validates that any entered `sku` is unique within the company.
3. **Configure Pricing & Tracking:** Link HSN/SAC codes, GL accounts (Inventory, COGS, Sales, Purchase), and alternate UOMs (`ProductUom`), then manage prices, batches, and serial numbers.

### 1.2 User Input & Filter Fields (`ProductRequest` & `ProductFilterRequest`)

| Field | Required? | Input Type, Defaults & Rules |
| :--- | :--- | :--- |
| `productCode` | Auto | Auto-generated per company from `productName` (`generateProductCode`). |
| `productName` | **Yes** | Text (`@NotBlank`, max 200 chars). |
| `sku` | No | Text (max 50 chars). Must be unique per company if provided. |
| `productType` | **Yes** | `ProductType` enum (`@NotNull`): `GOODS` or `SERVICE`. |
| `categoryId` | **Yes** | Active **Category** UUID (`@NotNull`). |
| `baseUomId` | **Yes** | Base **Unit of Measure** UUID (`@NotNull`). |
| `trackingType` | **Yes** | `TrackingType` enum (`@NotNull`): `NONE`, `BATCH`, `SERIAL`, `BATCH_AND_SERIAL`. |
| `valuationMethod` | **Yes** | `ValuationMethod` enum (`@NotNull`): `FIFO`, `WEIGHTED_AVERAGE`, `STANDARD_COST`. |
| `purchaseAccountId` | **Yes** | Purchase GL Account UUID (`@NotNull`). |
| `inventoryAccountId` / `cogsAccountId` / `salesAccountId` | No | Optional GL Account UUIDs. |
| `hsnSacId` / `hsnSacCode` / `hsnSacName` | No | Optional HSN/SAC tax classification link. |
| `standardCost` / `sellingPrice` | No | Non-negative decimals (`>= 0`). |
| `barcode` / `alternateBarcode` / `description` / `status` | No | Barcodes, description, and `ProductStatus` (`ACTIVE`, `INACTIVE`, `BLOCKED`). |
| **List Filters** | No | `searchKey`, `productCode`, `sku`, `productName`, `productType`, `categoryId`, `baseUomId`, `hsnSacId`, `barcode`, `trackingType`, `valuationMethod`, `status`, stock thresholds (`minimumStock`, `maximumStock`, `reorderLevel`, `reorderQuantity`). |

### 1.3 Business, Validation & Automation Rules
- **Unique SKU & Code:** Duplicate `sku` or `productCode` within a company throws `BusinessValidationException`.
- **Workflows:** **0 built-in `workflow-service` templates** trigger directly on Product CRUD; downstream inventory movements trigger Inventory/Manufacturing workflows.

---

## 2. Categories
**Screen Route:** Inventory → **Categories** (API: `/api/inventory/product-categories`)

### 2.1 English Flowchart (`flowchart TD`) & Walkthrough

```mermaid
flowchart TD
    A["Create Category"] --> B["Select Parent Category, Enter Name, Description & isActive"]
    B --> C{"Name Unique & Not Self-Parent?"}
    C -- "Duplicate / Invalid Parent" --> X1["Blocked: BusinessValidationException"]
    C -- "Valid" --> D["Auto-Generate Unique Category Code (e.g. ELE001)"]
    D --> E["Save Category"]
    E --> F["Selectable When Creating Products"]
```

**Step-by-Step Flow Explanation:**
1. **Create Category:** Select a `parentCategoryId` (required by DTO), enter a unique `name` (max 100 chars), optional `description`, and `isActive` flag.
2. **Auto-Code & Uniqueness:** `ProductCategoryServiceImpl` auto-generates a unique `code` (`baseCode + "001"`, etc.) and prevents duplicate names/codes or self-parenting.

### 2.2 User Input & Filter Fields (`ProductCategoryRequest`)

| Field | Required? | Input Type, Defaults & Rules |
| :--- | :--- | :--- |
| `code` | Auto | Auto-generated uniquely per company from `name`. |
| `parentCategoryId` | **Yes** | Parent Category UUID (`@NotNull`). Cannot equal the category's own ID on update. |
| `name` | **Yes** | Text (`@NotBlank`, max 100 chars). Unique per company. |
| `description` / `isActive` | No | Description (max 500 chars) and active flag. |
| **List Filters** | No | `searchKey`, `parentCategoryId`, `code`, `name`, `description`, `isActive`, date ranges. |

### 2.3 Business, Validation & Automation Rules
- **Hierarchy & Uniqueness Guards:** Prevents self-parenting (`"Category cannot be its own parent."`) and duplicate category names/codes.
- **Workflows:** **0 built-in `workflow-service` templates** for Categories.

---

## 3. Units of Measure
**Screen Route:** Inventory → **Units of Measure** (API: `/api/inventory/units-of-measure` & `/api/inventory/product-uoms`)

### 3.1 English Flowchart (`flowchart TD`) & Walkthrough

```mermaid
flowchart TD
    A["Create Unit of Measure (UOM)"] --> B["Enter UOM Name & Decimal Places (>= 0)"]
    B --> C["Auto-Generate Unique UOM Code"]
    C --> D["Save UOM"]
    D --> E["Assign as Product Base UOM or Add ProductUom Conversion Factor (> 0)"]
    E --> F["Used in Purchase, Sales & Stock Quantity Conversions"]
```

**Step-by-Step Flow Explanation:**
1. **Create Global/Company UOM:** Enter the **UOM Name** (e.g., `Kilogram`, `Box`) and **Decimal Places** (`>= 0`). The backend auto-generates the unique `code`.
2. **Configure Alternate Product UOMs (`ProductUomRequest`):** Map additional UOMs to a product with a strict `conversionFactor > 0` and flags for `isPurchaseUom`, `isSalesUom`, and `isStockUom`.

### 3.2 User Input & Conversion Fields

| Entity / Field | Required? | Input Type, Defaults & Rules |
| :--- | :--- | :--- |
| **UOM: `code`** | Auto | Auto-generated per company (`generateUomCode`). |
| **UOM: `name`** | **Yes** | Text (`@NotBlank`, max 100 chars). |
| **UOM: `decimalPlaces`** | **Yes** | Integer (`@NotNull`, `>= 0`). |
| **ProductUom: `productId` & `uomId`** | **Yes** | Product UUID and UOM UUID (`@NotNull`). |
| **ProductUom: `conversionFactor`** | **Yes** | Decimal (`@NotNull`, strictly `> 0.0`). |
| **ProductUom: `isPurchaseUom` / `isSalesUom` / `isStockUom`** | No | Boolean role flags. |

### 3.3 Business, Validation & Automation Rules
- **Positive Conversion Rule:** Alternate UOM conversion factors must be strictly greater than zero (`> 0.0`).
- **Workflows:** **0 built-in `workflow-service` templates** for Units of Measure.

---

## 4. Product Prices
**Screen Route:** Inventory → **Product Prices** (API: `/api/inventory/product-prices`)

### 4.1 English Flowchart (`flowchart TD`) & Walkthrough

```mermaid
flowchart TD
    A["Create Product Price"] --> B["Select Product, Price Type, Price (>= 0), Currency, Min Qty & Effective Dates"]
    B --> C{"effectiveTo >= effectiveFrom?"}
    C -- "No" --> X1["Blocked: Effective to date cannot be before effective from date"]
    C -- "Yes" --> D{"Active Overlapping Price Exists for Same Product/Type/Currency/MinQty?"}
    D -- "Yes" --> X2["Blocked: Overlapping active price already exists"]
    D -- "No" --> E["Save Price (Default Status = ACTIVE)"]
    E -- "Edit Historical Price" --> F["Only effectiveTo, status & remarks Editable (Price/Product/Type Locked)"]
    E -- "Delete Historical Price" --> X3["Blocked: Deactivate or expire instead"]
```

**Step-by-Step Flow Explanation:**
1. **Create Price Rule:** Select the Product, **Price Type** (`PURCHASE`, `SELLING`, `MRP`, `WHOLESALE`, `RETAIL`, `STANDARD`), non-negative **Price**, **Currency Code**, **Minimum Quantity** (for tiered pricing), and **Effective From / To** dates.
2. **Overlap Guard:** If `status` is `ACTIVE` (default), the backend blocks overlapping active date ranges for the same `(product, priceType, currencyCode, minQuantity)`.
3. **Historical Price Protection:** Historical prices cannot be deleted and cannot have their `price`, `product`, `priceType`, `currencyCode`, `minQuantity`, or `effectiveFrom` modified—only `effectiveTo`, `status` (`ACTIVE`/`INACTIVE`), and `remarks` can be updated.

### 4.2 User Input Fields (`ProductPriceRequest`)

| Field | Required? | Input Type, Defaults & Rules |
| :--- | :--- | :--- |
| `productId` | **Yes** | Product UUID (`@NotNull`). |
| `priceType` | **Yes** | `PriceType` enum: `PURCHASE`, `SELLING`, `MRP`, `WHOLESALE`, `RETAIL`, `STANDARD`. |
| `price` | **Yes** | Decimal (`@NotNull`, `>= 0`). |
| `currencyCode` | **Yes** | Text (`@NotBlank`, e.g., `INR`). |
| `minQuantity` | **Yes** | Decimal (`@NotNull`, `>= 0`). |
| `effectiveFrom` / `effectiveTo` | No | `LocalDateTime`. `effectiveTo` cannot be before `effectiveFrom`. |
| `status` | No | `PriceStatus`: `ACTIVE` (default) or `INACTIVE`. |

### 4.3 Business, Validation & Automation Rules
- **Immutability of Historical Prices:** Protects audit accuracy on past transactions (`"Historical prices cannot have their value changed. Deactivate and create a new price."`).
- **Workflows:** **0 built-in `workflow-service` templates** for Product Prices.

---

## 5. Product Batches
**Screen Route:** Inventory → **Product Batches** (API: `/api/inventory/product-batches`)

### 5.1 English Flowchart (`flowchart TD`) & Walkthrough

```mermaid
flowchart TD
    A["Create Product Batch"] --> B["Select Product, Supplier, Mfg Date & Expiry Date"]
    B --> C{"Product Tracking = BATCH or BATCH_AND_SERIAL?"}
    C -- "No" --> X1["Blocked: Product is not batch tracked"]
    C -- "Yes" --> D{"expiryDate >= manufacturingDate?"}
    D -- "No" --> X2["Blocked: Expiry date cannot be before manufacturing date"]
    D -- "Yes" --> E["Auto-Generate Unique batchNumber & Save (Default Status = ACTIVE)"]
    E -- "Used in Inventory" --> F["Product, Mfg Date & Expiry Date Locked; Cannot Delete"]
```

**Step-by-Step Flow Explanation:**
1. **Create Batch:** Select a batch-tracked Product, Supplier (`supplierId`), Manufacturing Date, and Expiry Date. The backend auto-generates a unique `batchNumber` and defaults `status` to `ACTIVE` (`BatchStatus`: `ACTIVE`, `EXPIRED`, `BLOCKED`, `CLOSED`).
2. **Inventory Usage Lock:** Once a batch is used in inventory movements, its product, manufacturing date, and expiry date cannot be modified, and the batch cannot be deleted.

### 5.2 User Input Fields (`ProductBatchRequest`)

| Field | Required? | Input Type, Defaults & Rules |
| :--- | :--- | :--- |
| `productId` | **Yes** | Product UUID (`@NotNull`). Must have `BATCH` or `BATCH_AND_SERIAL` tracking. |
| `batchNumber` | **Yes** *(DTO)* | Text (`@NotBlank`, max 255 chars); service also auto-generates unique batch numbers (`baseCode001`). |
| `supplierId` | **Yes** | Supplier/Vendor UUID (`@NotNull`). |
| `manufacturingDate` / `expiryDate` | No | `LocalDate`. `expiryDate` cannot be before `manufacturingDate`. |
| `status` | No | `BatchStatus`: `ACTIVE` (default), `EXPIRED`, `BLOCKED`, `CLOSED`. |

### 5.3 Business, Validation & Automation Rules
- **Tracking & Usage Guards:** Blocked if product is not batch-tracked or if deleting/altering a batch already used in inventory.
- **Workflows:** **0 built-in `workflow-service` templates** on Batch CRUD itself; in Manufacturing, `MFG_BATCH_QUALITY_HOLD_ALERT` triggers when a production batch is placed on quality hold.

---

## 6. Product Serials
**Screen Route:** Inventory → **Product Serials** (API: `/api/inventory/product-serials`)

### 6.1 English Flowchart (`flowchart TD`) & Walkthrough

```mermaid
flowchart TD
    A["Create Product Serial"] --> B["Select Serial-Tracked Product, Batch, Purchase & Warranty Dates"]
    B --> C{"Product Serial-Tracked & Batch Belongs to Product?"}
    C -- "No" --> X1["Blocked: Validation Error"]
    C -- "Yes" --> D{"warrantyEndDate >= warrantyStartDate?"}
    D -- "No" --> X2["Blocked: Warranty end date cannot be before start date"]
    D -- "Yes" --> E["Auto-Generate serialNumber if Blank & Check Uniqueness"]
    E --> F["Save Serial (Default Status = AVAILABLE)"]
    F -- "Lifecycle" --> G["AVAILABLE -> RESERVED -> SOLD / IN_TRANSIT / DAMAGED / LOST"]
    F -- "Used in Inventory History" --> H["Product & Batch Locked; Cannot Delete"]
```

**Step-by-Step Flow Explanation:**
1. **Create Serial:** Select a serial-tracked Product, its linked Batch (`batchId` — mandatory for `BATCH_AND_SERIAL` products), optional custom `serialNumber` (auto-generated if blank), `purchaseDate`, `warrantyStartDate`, and `warrantyEndDate`.
2. **Track Status & Warranty:** New serials default to `AVAILABLE` (`SerialStatus`: `AVAILABLE`, `RESERVED`, `SOLD`, `DAMAGED`, `LOST`, `IN_TRANSIT`). Once referenced in inventory history, product/batch links are locked and deletion is blocked.

### 6.2 User Input Fields (`ProductSerialRequest`)

| Field | Required? | Input Type, Defaults & Rules |
| :--- | :--- | :--- |
| `productId` | **Yes** | Product UUID (`@NotNull`). Must have `SERIAL` or `BATCH_AND_SERIAL` tracking. |
| `batchId` | **Yes** | Batch UUID (`@NotNull`). Must belong to `productId` (required for `BATCH_AND_SERIAL`). |
| `serialNumber` | No | Text (max 255 chars). Auto-generated uniquely if omitted; duplicates blocked. |
| `status` | No | `SerialStatus`: `AVAILABLE` (default), `RESERVED`, `SOLD`, `DAMAGED`, `LOST`, `IN_TRANSIT`. |
| `purchaseDate` / `warrantyStartDate` / `warrantyEndDate` | No | `LocalDate`. `warrantyEndDate` cannot be before `warrantyStartDate`. |

### 6.3 Business, Validation & Automation Rules
- **Uniqueness & Inventory History Lock:** Duplicate `serialNumber` values are rejected; serials used in inventory history cannot be deleted or reassigned to another product/batch.
- **Workflows:** **0 built-in `workflow-service` templates** for Product Serial CRUD.
