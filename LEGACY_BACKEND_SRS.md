# Software Requirements Specification (SRS)

## Legacy System Baseline and Rebuild Blueprint

Project: ecommerce-nestjs-backend (legacy)
Date: 2026-05-14
Purpose: Capture all implemented backend features and convert them into a requirements baseline for rebuilding a more efficient, secure, and maintainable system.

---

## 1. Scope

This SRS documents what is currently implemented in the legacy NestJS backend and defines what should be carried forward (or redesigned) in a new backend implementation.

Primary goals:

- Preserve complete feature coverage from the legacy system.
- Identify technical debt and security risks.
- Provide requirements for a modern, efficient replacement backend.

Out of scope:

- Frontend UX/UI requirements.
- Infrastructure deployment details beyond backend runtime needs.

---

## 2. Existing System Overview (As-Is)

### 2.1 Technology Stack

- Framework: NestJS (TypeScript)
- Database: MongoDB with Mongoose schemas
- Auth: JWT + Firebase token verification (Google/Facebook/email token flow)
- Payments: SSLCommerz (primary), COD, partial bKash handling
- Email: Mailgun service wrapper
- Upload: Multer + CSV/Excel ingestion pipeline

### 2.2 Architecture Pattern

- Modular NestJS structure: controller -> service -> Mongoose model.
- Data model uses slug-based identifiers heavily across entities.
- Most modules follow CRUD + custom list/filter endpoints.
- Search/sort/pagination implemented inconsistently across modules.

### 2.3 Cross-Cutting Behavior

- Global ValidationPipe enabled.
- CORS enabled globally (open configuration in legacy).
- No consistent guard enforcement on all sensitive endpoints.
- Limited centralized error handling/logging.

---

## 3. Actors and Roles

- Guest visitor
- Customer
- Seller
- Admin
- Payment gateway callback client (SSLCommerz)
- Internal service actor (bulk importer, email sender)

---

## 4. Functional Requirements (As-Is Coverage + To-Be Target)

### 4.1 Authentication and User Management

Legacy coverage:

- Sign up/login endpoints.
- Social token login verification via Firebase.
- Role-segmented user retrieval (admins/customers/sellers).
- Seller application and seller status update flow.
- Profile and shop information update.
- User lookup by slug/email and seller-with-products retrieval.

To-be requirements:

- R-USER-001: System shall support secure registration and login for customer/seller/admin.
- R-USER-002: System shall enforce JWT expiry and refresh token rotation.
- R-USER-003: System shall support OAuth/social login via external identity providers without hardcoded credentials.
- R-USER-004: System shall support seller onboarding workflow with approval statuses.
- R-USER-005: System shall support profile, address, and shop metadata updates with strict validation.
- R-USER-006: System shall support role-based authorization on all privileged operations.

### 4.2 Product Catalog

Legacy coverage:

- Product CRUD.
- Filtering by category/subcategory/brand/price/search.
- Seller-wise and admin-wise listings.
- Product flags: top/new/best/featured/popular.
- Related products endpoint.
- Inventory-oriented listing endpoints.

To-be requirements:

- R-PROD-001: System shall support full product lifecycle CRUD with audit metadata.
- R-PROD-002: System shall support advanced filtering, sorting, and pagination with typed constraints.
- R-PROD-003: System shall support seller-owned product management and admin moderation.
- R-PROD-004: System shall maintain approval workflow before product public visibility.
- R-PROD-005: System shall support SEO fields and merchandising tags/flags.

### 4.3 Categories, Subcategories, Brands, Navigation Blocks

Legacy coverage:

- Category/subcategory/brand CRUD.
- Featured categories, popular categories, mega menu categories CRUD.
- Header/menu-focused retrieval.

To-be requirements:

- R-TAX-001: System shall maintain category hierarchy and brand taxonomy.
- R-TAX-002: System shall support status-driven visibility (active/inactive).
- R-TAX-003: System shall support homepage/navigation content blocks with ordering.

### 4.4 Cart and Wishlist

Legacy coverage:

- Add/update/remove cart items.
- Per-user cart fetch and clear cart.
- Wishlist add/remove/list and clear wishlist.
- Cart service uses product lookup aggregation.

To-be requirements:

- R-SHOP-001: System shall support per-user cart CRUD with quantity and stock checks.
- R-SHOP-002: System shall support wishlist CRUD and optional move-to-cart behavior.
- R-SHOP-003: System shall prevent duplicate item semantics using unique compound indexes.
- R-SHOP-004: System shall ensure data consistency when product details change.

### 4.5 Orders and Checkout

Legacy coverage:

- Order creation endpoint branches by payment method.
- SSLCommerz callback endpoints: success/fail/cancel.
- COD flow.
- Seller/admin/user order views.
- Order status and payment status updates.
- Coupon references in order flow.

To-be requirements:

- R-ORD-001: System shall support checkout for payment methods: gateway and COD.
- R-ORD-002: System shall keep atomic order write operations with transaction support.
- R-ORD-003: System shall separate order intent creation from payment confirmation.
- R-ORD-004: System shall update inventory only after successful payment or approved COD policy.
- R-ORD-005: System shall expose role-based order views: customer, seller, admin.
- R-ORD-006: System shall maintain order timeline and status history.

### 4.6 Payments

Legacy coverage:

- Payment schema and basic payments module endpoints.
- Most gateway behavior is handled in orders service.

To-be requirements:

- R-PAY-001: System shall standardize payment records for all methods.
- R-PAY-002: System shall verify callback signatures and idempotency.
- R-PAY-003: System shall support retry-safe callback processing and reconciliation.

### 4.7 Inventory

Legacy coverage:

- Inventory records with stockIn/stockOut types.
- Product inventory related endpoints through product module.
- Stock reduction performed during order flow.

To-be requirements:

- R-INV-001: System shall maintain inventory ledger per product.
- R-INV-002: System shall enforce non-negative stock and concurrency-safe decrements.
- R-INV-003: System shall support stock reservation and release mechanics for pending payment.

### 4.8 Reviews and Ratings

Legacy coverage:

- Review CRUD.
- Product review list, admin/seller filtered lists.
- Auto recalculation of product ratings and seller shop ratings.

To-be requirements:

- R-REV-001: System shall allow verified purchasers to submit reviews.
- R-REV-002: System shall maintain moderation statuses.
- R-REV-003: System shall recalculate aggregate ratings safely and consistently.

### 4.9 Address Book

Legacy coverage:

- Address CRUD by user email/slug.
- Region fields reflect Bangladesh-centric structure.

To-be requirements:

- R-ADDR-001: System shall maintain per-user multiple shipping addresses.
- R-ADDR-002: System shall support locale-agnostic address schema (country/state/city/area).
- R-ADDR-003: System shall validate phone and location fields.

### 4.10 Coupons

Legacy coverage:

- Coupon CRUD and apply endpoint.
- Role-aware discount structure and usage count fields.

To-be requirements:

- R-CPN-001: System shall support fixed/percentage discount types with validity windows.
- R-CPN-002: System shall support usage limits per user and global cap.
- R-CPN-003: System shall enforce minimum order value and scope rules.

### 4.11 CMS and Marketing Content

Legacy coverage:

- Blogs CRUD and category filtering.
- Blog comments CRUD + status edit.
- Sliders CRUD.
- Advertisements CRUD.
- Flash sale CRUD and content endpoints.
- SEO entity CRUD by topic.

To-be requirements:

- R-CMS-001: System shall support blog publishing lifecycle (draft/review/published).
- R-CMS-002: System shall support comment moderation and anti-spam controls.
- R-CMS-003: System shall support homepage banners/ads/flash campaigns with schedule windows.
- R-CMS-004: System shall support per-page SEO metadata management.

### 4.12 Seller Finance

Legacy coverage:

- Withdraw method CRUD.
- Withdraw request CRUD.

To-be requirements:

- R-FIN-001: System shall allow sellers to request withdrawals subject to limits/fees.
- R-FIN-002: System shall maintain withdrawal status workflow (requested/approved/paid/rejected).
- R-FIN-003: System shall keep immutable finance audit trails.

### 4.13 Reported Items and Trust/Safety

Legacy coverage:

- Reported item CRUD + admin/seller list views.

To-be requirements:

- R-TRUST-001: System shall support issue reporting for products/content.
- R-TRUST-002: System shall provide moderation queue by role.
- R-TRUST-003: System shall store resolution actions and timestamps.

### 4.14 Subscriber and Email Operations

Legacy coverage:

- Subscriber CRUD.
- Send-email endpoint integrated with Mailgun service wrapper.

To-be requirements:

- R-MKT-001: System shall support newsletter subscriptions and verification states.
- R-MKT-002: System shall send bulk/segment emails via queued jobs.
- R-MKT-003: System shall track delivery, bounce, and failure status.

### 4.15 Bulk Import

Legacy coverage:

- File upload endpoint for CSV/Excel-like product ingestion.
- Product mapping from file rows with highlight flags.

To-be requirements:

- R-IMP-001: System shall import product data from validated templates.
- R-IMP-002: System shall process imports asynchronously with progress reporting.
- R-IMP-003: System shall produce row-level error reports and rollback options.

---

## 5. API Surface Summary (Legacy)

Module count: 30 controllers
Estimated endpoint count from decorators: 200+ declarations (including duplicate/overloaded routes)

High-level endpoint groups:

- Users/Auth
- Products/Catalog
- Orders/Payments
- Cart/Wishlist
- Reviews
- Categories/Subcategories/Brands
- CMS (Blogs/Comments/Sliders/Ads/Flash Sale/SEO)
- Seller/Withdraws/Withdraw Methods
- Addresses/Coupons/Subscribers/Reported Items
- File Upload

Important legacy observation:

- Several controllers contain overlapping or duplicate route signatures, which must be normalized in the new design.

---

## 6. Data Requirements and Domain Model (Legacy)

### 6.1 Core Entities

- User
- Product
- Order
- Payment
- Inventory
- Cart
- Wishlist
- Review
- Address
- Category
- SubCategory
- Brand
- Coupon
- Seller
- Withdraw
- WithdrawMethod
- Blog
- BlogCategory
- BlogComment
- Slider
- Advertisement
- FlashSale
- FeaturedCategory
- PopularCategory
- MegaCategories
- Seo
- Subscriber
- ReportedItem

### 6.2 Identity Strategy

- Slug-based identity is used broadly for entity-level references.
- Email and slug are both used as lookup keys in multiple flows.

### 6.3 Relationship Patterns

- Product references taxonomy slugs and seller/user ownership.
- Order embeds product list and address payload.
- Review references product, user, seller, order.
- Inventory references product slug with movement type.

### 6.4 Data Quality Risks in Legacy

- Denormalized wishlist/product snapshots can go stale.
- Seller profile appears in both user shop object and separate seller entity.
- Inconsistent uniqueness and indexing across slug fields.

---

## 7. Non-Functional Requirements for New System

### 7.1 Security

- NFR-SEC-001: No secrets in source code; use environment secret store.
- NFR-SEC-002: JWT access tokens shall expire; refresh token lifecycle required.
- NFR-SEC-003: CORS shall be allowlist-based per environment.
- NFR-SEC-004: Sensitive endpoints shall enforce auth + role guards.
- NFR-SEC-005: Payment callbacks shall be authenticated, idempotent, and logged.
- NFR-SEC-006: File upload shall enforce type/size/virus checks.

### 7.2 Performance and Scalability

- NFR-PERF-001: Paginated list endpoints shall enforce max page size.
- NFR-PERF-002: Frequently read catalog/navigation data shall be cacheable.
- NFR-PERF-003: Search shall use indexed strategy (text index/search service).
- NFR-PERF-004: Bulk import and email operations shall run via queue workers.

### 7.3 Reliability

- NFR-REL-001: Critical flows (order, payment, inventory) shall be transactional.
- NFR-REL-002: Retry-safe processing with idempotency keys.
- NFR-REL-003: Structured error model and centralized exception handling.

### 7.4 Maintainability

- NFR-MNT-001: Unified API naming/versioning conventions.
- NFR-MNT-002: Strict DTO validation and typed query contracts.
- NFR-MNT-003: OpenAPI/Swagger documentation required.
- NFR-MNT-004: Unit/integration tests for all critical modules.

### 7.5 Observability

- NFR-OBS-001: Structured logs with correlation IDs.
- NFR-OBS-002: Metrics/tracing for checkout and payment pipelines.
- NFR-OBS-003: Audit logs for admin moderation and financial actions.

---

## 8. Legacy Risks and Mandatory Refactoring Backlog

### P0 (Must fix before production)

- Exposed credentials risk (Firebase/Mailgun pattern in legacy).
- Open CORS and weak token expiry posture.
- Inventory mutation before payment finalization.
- Missing robust transactional boundary around checkout.

### P1 (First implementation phase)

- Route normalization to remove ambiguity and duplicates.
- Schema/index hardening (unique + compound indexes).
- Seller data model consolidation.
- Proper soft-delete and audit strategy.
- Pagination/search consistency.

### P2 (Optimization phase)

- Caching layer for hot reads.
- Async job system for email/import.
- Enhanced analytics/reporting.
- Advanced search engine integration if catalog scales.

---

## 9. Migration and Rebuild Guidance

### 9.1 Suggested New Architecture

- Keep modular domain boundaries but add clear bounded contexts:
  - Identity and Access
  - Catalog and Taxonomy
  - Cart and Checkout
  - Orders and Payments
  - Inventory
  - CMS and Marketing
  - Seller Finance
  - Notifications
- Add infrastructure modules:
  - Auth/Guard package
  - Logging/Tracing
  - Queue workers
  - Cache provider
  - Config and secret management

### 9.2 Data Migration Principles

- Preserve slug compatibility where practical.
- Add UUID/internal IDs for stable FK references in new design.
- Build migration scripts with validation reports.
- Recompute derived values (ratings, inventory snapshots) post-migration.

### 9.3 API Compatibility Strategy

- Provide v1 compatibility adapter for existing frontends.
- Introduce v2 clean contracts with deprecation timeline.
- Maintain endpoint mapping matrix during transition.

---

## 10. Acceptance Criteria for New Backend (Based on Legacy Coverage)

- AC-001: All legacy business domains listed in Section 4 are supported.
- AC-002: Security NFRs in Section 7.1 pass review.
- AC-003: Checkout/payment/inventory consistency is transaction-safe.
- AC-004: API docs cover all public and protected endpoints.
- AC-005: Regression test suite validates critical user journeys:
  - login -> browse -> cart -> checkout -> payment callback -> order state
  - seller onboarding -> product publish -> review aggregation -> withdraw request
  - admin moderation across users/products/reports/comments

---

## 11. Legacy Backend Module Inventory (Implemented)

- addresses
- advertisements
- auth (service/strategy/guard files present)
- blog-category
- blog_comments
- blogs
- brands
- cart
- categories
- coupon
- dashboard
- featured_categories
- file-upload
- flash_sale
- inventories
- mailgun
- mega_menu_categories
- orders
- payments
- popular_categories
- products
- reporteditems
- reviews
- seller
- seo
- slider
- sub-categories
- subscriber
- users
- wishlist
- withdraw_methods
- withdraws

---

## 12. Notes for Implementation Team

- Treat this document as a baseline SRS derived from existing behavior.
- During rebuild, any removal/change to legacy behavior must be tracked in a deliberate change log with stakeholder sign-off.
- Prioritize correctness and security first, then performance optimization.
