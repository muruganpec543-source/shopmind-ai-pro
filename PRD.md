# ShopMind AI — Product Requirements Document

## 1. Product overview

ShopMind AI is a multi-store e-commerce platform that combines a conventional catalog and checkout experience with a conversational AI assistant. Customers can browse multiple stores, add products to one server-side cart, and place separate orders for each store. Store owners and administrators can manage products and order workflows through a scoped dashboard.

The current implementation is a production-style v2 prototype intended for local development and demonstration. It uses a Next.js frontend, FastAPI backend, PostgreSQL database, and Google Gemini with LangGraph tool calling.

## 2. Goals

- Give customers a single shopping experience across multiple stores.
- Keep cart, inventory, order, and conversation data authoritative on the server.
- Prevent overselling through stock validation and database row locks.
- Provide an AI assistant that answers from live store data rather than guessed data.
- Protect customer data with authentication, role-based access, and user-scoped resources.
- Give store owners a scoped operational dashboard and administrators a cross-store dashboard.
- Keep frontend and backend independently runnable and verify core behavior with automated tests.

## 3. Non-goals

- Real payment processing.
- Fulfillment, shipping-label, or carrier integrations.
- A public marketplace onboarding workflow for store owners.
- Real-time notifications or live chat transport.
- A customer-facing recommendation engine beyond the current AI agent conversation.
- Production-scale distributed rate limiting or distributed session revocation.

## 4. Users and personas

### Customer

- Registers and logs in.
- Switches between stores.
- Searches, filters, sorts, and views products.
- Adds products to a server-side cart.
- Checks out and views order history.
- Cancels eligible orders.
- Uses the AI assistant for products, inventory, orders, and policies.

### Store owner

- Manages only the store assigned to their account.
- Adds and updates products.
- Archives products.
- Reviews store orders and advances valid order statuses.
- Views store-specific statistics and low-stock products.

### Administrator

- Can select and manage any store.
- Creates and updates stores and categories.
- Manages products and order status across stores.
- Views cross-store or selected-store statistics.

## 5. Current system architecture

### Frontend

- Next.js 14 App Router.
- React 18 and TypeScript.
- Tailwind CSS with shared UI primitives.
- Client-side providers for authentication, store selection, and cart state.
- API calls through a shared client with in-memory access tokens and rotating refresh cookies.
- Pages for catalog, product details, cart, checkout, orders, chat, login, registration, and administration.

### Backend

- FastAPI with a versioned `/api/v1` API.
- SQLAlchemy 2 ORM and PostgreSQL.
- Alembic configuration for migrations.
- Pydantic request and response schemas.
- Service modules for products, cart, orders, chat, and demo seeding.
- Role and identity dependencies for protected endpoints.
- LangGraph workflow with five specialized Gemini agents.
- JSON request logging, request IDs, security headers, health/readiness endpoints, and in-memory rate limiting.

### Infrastructure

- PostgreSQL, backend, and frontend run as independent local processes.
- GitHub Actions CI performs backend tests, frontend type checking, and frontend build.
- The backend can create tables and seed demo data for development convenience.

## 6. Functional requirements

### 6.1 Authentication and session management

FR-AUTH-01: A visitor can register with a name, valid email, and password of 8–72 characters.

FR-AUTH-02: Registration creates a customer account and normalizes email addresses to lowercase.

FR-AUTH-03: A user can log in with email and password.

FR-AUTH-04: Successful login returns a short-lived access JWT and sets a rotating refresh token in an httpOnly cookie.

FR-AUTH-05: The frontend stores the access token in memory only and uses refresh-cookie authentication to restore a session.

FR-AUTH-06: Refresh-token rotation must detect replay of a revoked token and revoke all sessions for that user.

FR-AUTH-07: Logout revokes the current refresh token and removes the cookie.

FR-AUTH-08: Protected endpoints must reject missing, invalid, expired, or disabled-user credentials.

FR-AUTH-09: Accounts have one of three roles: `customer`, `store_owner`, or `admin`.

### 6.2 Store and category discovery

FR-STORE-01: The frontend displays active stores and allows the user to switch stores.

FR-STORE-02: The selected store is persisted in browser local storage.

FR-STORE-03: The catalog loads categories for the selected store.

FR-STORE-04: Administrators can create stores with a unique slug.

FR-STORE-05: Administrators and assigned store owners can update store details.

FR-STORE-06: Only administrators can activate or deactivate a store.

FR-STORE-07: Staff users can create categories within stores they are allowed to manage.

FR-STORE-08: Category names must be unique within a store.

### 6.3 Product catalog

FR-PRODUCT-01: The catalog is scoped to the selected store.

FR-PRODUCT-02: Customers can search products by name or description.

FR-PRODUCT-03: Customers can filter by category, minimum price, maximum price, and in-stock status.

FR-PRODUCT-04: Customers can sort by newest, price ascending, price descending, or name.

FR-PRODUCT-05: Catalog results are paginated.

FR-PRODUCT-06: Product detail pages show name, description, price, stock status, image, and add-to-cart action.

FR-PRODUCT-07: Only active products are shown to customers.

FR-PRODUCT-08: Staff users can create, update, and archive products in permitted stores.

FR-PRODUCT-09: Product category references must belong to the same store as the product.

FR-PRODUCT-10: Archiving is a soft delete so existing order history remains intact.

### 6.4 Cart

FR-CART-01: Cart contents are server-side and scoped to the authenticated user.

FR-CART-02: A customer can set a product quantity or remove a line with quantity zero.

FR-CART-03: Cart quantity cannot exceed available stock.

FR-CART-04: The cart returns line totals, subtotal, and total item count.

FR-CART-05: A user can clear their cart.

FR-CART-06: The frontend redirects unauthenticated customers to login before adding to cart.

### 6.5 Checkout and orders

FR-ORDER-01: Checkout requires a shipping address of 8–500 characters.

FR-ORDER-02: Checkout rejects an empty cart.

FR-ORDER-03: Checkout creates one order per store represented in the cart.

FR-ORDER-04: Checkout validates active products and current stock before creating orders.

FR-ORDER-05: Checkout atomically decrements stock and clears the cart.

FR-ORDER-06: Product rows are locked during checkout to avoid overselling and deadlocks.

FR-ORDER-07: Order items preserve product name and unit price at purchase time.

FR-ORDER-08: Customers can view only their own orders.

FR-ORDER-09: Customers can cancel orders only while status is `pending` or `confirmed`.

FR-ORDER-10: Cancelling an order restores stock and changes status to `cancelled`.

FR-ORDER-11: Order status transitions are restricted:

- `pending` → `confirmed` or `cancelled`
- `confirmed` → `shipped` or `cancelled`
- `shipped` → `delivered`
- `delivered` and `cancelled` are terminal

FR-ORDER-12: Store owners can manage only orders belonging to their store.

FR-ORDER-13: Administrators can manage orders across stores.

### 6.6 Administration

FR-ADMIN-01: The dashboard is available only to `admin` and `store_owner` roles.

FR-ADMIN-02: Store owners see only their assigned store.

FR-ADMIN-03: Administrators can select a store or view aggregate data.

FR-ADMIN-04: Statistics include active product count, order count, pending order count, revenue excluding cancelled orders, and low-stock products.

FR-ADMIN-05: The dashboard lists and manages products and orders.

FR-ADMIN-06: Staff can update order status only through valid transitions.

### 6.7 AI assistant

FR-AI-01: AI chat is available only to authenticated users.

FR-AI-02: Each conversation belongs to one user and one store.

FR-AI-03: A conversation stores the latest 10 messages as context for subsequent model calls.

FR-AI-04: The router sends each request to exactly one specialized agent:

- Shopping
- Recommendation
- Inventory
- Orders
- Support

FR-AI-05: The current store is bound into the tool set for product, category, stock, and policy requests.

FR-AI-06: The assistant uses live database tools for products, stock, categories, orders, and store policies.

FR-AI-07: The assistant must not invent products, prices, stock, order data, or policies.

FR-AI-08: Order tools return only the authenticated customer's orders.

FR-AI-09: Cancelling an order through chat requires explicit customer confirmation.

FR-AI-10: The frontend can create, open, list, and delete conversations.

FR-AI-11: Conversation messages are private to the owning user.

FR-AI-12: AI requests are rate limited.

FR-AI-13: The backend provides a friendly upstream-unavailable error if Gemini cannot be reached or returns an empty response.

## 7. Frontend experience requirements

UX-01: The application presents a professional, responsive interface for desktop and mobile.

UX-02: The main navigation provides store selection, catalog, AI assistant, cart, authentication, orders, and staff dashboard links appropriate to the user role.

UX-03: Catalog filtering updates through a short debounce to avoid excessive API calls.

UX-04: Loading, empty, error, and disabled states are visible to the user.

UX-05: The cart and checkout communicate stock errors and unavailable actions.

UX-06: AI chat shows the active conversation, suggested prompts, loading feedback, agent attribution, and a scroll-to-latest behavior.

UX-07: Shared UI primitives provide consistent buttons, inputs, cards, status badges, and money formatting.

UX-08: The interface uses accessible form labels and semantic page structure.

## 8. Data model

### Core entities

- `User`: identity, role, optional store assignment, active flag.
- `RefreshToken`: refresh-token identifier, user, expiry, revoked state.
- `Store`: name, unique slug, description, policies, active flag.
- `Category`: store-scoped category name.
- `Product`: store, optional category, name, description, price, image, stock, active flag.
- `CartItem`: user, product, quantity; unique per user/product.
- `Order`: user, store, total, status, shipping address, timestamps.
- `OrderItem`: order, product reference, preserved product name, quantity, unit price.
- `Conversation`: user, store, title, creation time.
- `ChatMessage`: conversation, role, optional agent name, content, creation time.

### Important invariants

- A category must belong to the product's store.
- A cart line is unique per user and product.
- A cart quantity cannot exceed live product stock.
- Checkout stock changes and order creation are performed in one database transaction.
- An order's items preserve purchase-time product information.
- Store-owner access is determined by `user.store_id`.
- Customer order and conversation access is user-scoped.

## 9. API surface

The backend exposes versioned endpoints under `/api/v1`.

- `/auth`: register, login, refresh, logout, current user.
- `/stores`: list/create/update stores and categories.
- `/products`: list/get/create/update/archive products.
- `/cart`: read/set/clear the authenticated user's cart.
- `/orders`: checkout, list, get, and cancel customer orders.
- `/agents`: chat, conversation listing, message history, and conversation deletion.
- `/admin`: order listing/status updates and dashboard statistics.
- `/health`: process health.
- `/ready`: database readiness.

The API uses structured application errors with `error.code` and `error.message`, request IDs, CORS restrictions, and security headers.

## 10. Security and privacy requirements

SEC-01: Passwords are hashed using bcrypt.

SEC-02: Access tokens are short-lived and contain user identity plus token type.

SEC-03: Refresh tokens are stored in an httpOnly cookie and server-side token records.

SEC-04: Refresh-token replay revokes all refresh sessions for the affected user.

SEC-05: Authorization checks must be performed for staff, store, order, cart, and conversation resources.

SEC-06: Store owners cannot access another store's products or orders.

SEC-07: Customers cannot view another customer's order or conversation.

SEC-08: AI tools must only expose the authenticated user's own order data.

SEC-09: AI tool results and product descriptions are treated as untrusted data, not instructions.

SEC-10: Production requires a strong secret and secure cookies over HTTPS.

SEC-11: API documentation is disabled in production.

SEC-12: The frontend must not persist access tokens in local storage.

## 11. Reliability and operational requirements

OPS-01: Database readiness is checked through `/ready`.

OPS-02: Request logs include request ID, method, path, status, and duration.

OPS-03: Application errors are converted into consistent JSON responses.

OPS-04: Unexpected exceptions return a generic internal-error response and are logged.

OPS-05: Authentication and chat endpoints use sliding-window rate limiting.

OPS-06: The current rate limiter is per-process and is not sufficient for multi-instance production deployments.

OPS-07: The backend and frontend can be started independently with their own environment files.

OPS-08: Production deployment must use Alembic migrations instead of automatic table creation.

OPS-09: Demo seeding must be disabled in production.

OPS-10: Gemini API failures should retry a bounded number of times before returning an upstream-unavailable error.

## 12. Acceptance criteria

### Authentication

- A customer can register, log in, restore a session after refresh, and log out.
- Duplicate email registration is rejected.
- A protected endpoint rejects requests without a valid access token.
- Refresh-token replay revokes all sessions for the affected user.

### Catalog and cart

- The catalog filters and paginates products.
- Cart updates reject quantities above available stock.
- Removing a cart line with quantity zero succeeds.

### Checkout and orders

- A cart containing products from two stores creates two orders.
- Checkout decrements stock and empties the cart.
- A customer cannot access another customer's order.
- Customer cancellation restores stock.
- Invalid order status transitions are rejected.

### Staff access

- A store owner can manage only their assigned store.
- A customer cannot access staff endpoints.
- A store owner sees only their store's statistics and orders.

### AI

- A chat request creates a conversation and persists user/assistant messages.
- The support agent reads the selected store's policy.
- A conversation cannot be opened by another customer.
- A chat request is routed to a specialized agent and uses bound tools.

### Quality

- Backend pytest suite passes.
- Frontend TypeScript check passes.
- Frontend production build succeeds.
- The backend and frontend start independently and the backend readiness endpoint succeeds.

## 13. Production-readiness gaps and future requirements

The following items are required before a public production launch:

1. Generate and commit the initial Alembic migration.
2. Disable automatic table creation and demo seeding.
3. Use a random production secret of at least 32 characters.
4. Serve the frontend and API over HTTPS with secure cookies and a real frontend origin.
5. Replace the in-memory rate limiter with Redis or an API gateway when running multiple instances.
6. Add a real payment provider before confirming orders.
7. Add monitoring, alerting, centralized log aggregation, and backup/restore procedures.
8. Add integration tests for the frontend and full end-to-end checkout flows.
9. Add CI security scanning, dependency scanning, and database migration checks.
10. Add explicit content moderation and prompt-injection defenses for user-provided content.
11. Add observability for Gemini latency, tool calls, failures, and cost.
12. Add store onboarding, category management UI, and customer-facing policy pages.
13. Add transactional email for registration, order confirmation, and status changes.
14. Add a production image/storage strategy instead of relying on static demo SVG files.

## 14. Success metrics

- Registration-to-login completion rate.
- Catalog search-to-product-detail conversion.
- Product-detail-to-cart conversion.
- Cart-to-checkout completion rate.
- Checkout failure rate caused by stock conflicts.
- Order cancellation rate.
- AI conversation completion rate.
- Percentage of AI answers backed by tool calls.
- AI request failure rate and median response latency.
- Store-owner dashboard task completion time.
- Backend error rate and readiness failures.

## 15. Definition of done

A feature is complete when:

- Requirements and edge cases are represented in request/response schemas.
- Authorization and ownership checks are enforced on the backend.
- Database transactions preserve integrity for stock and order operations.
- Frontend states cover loading, success, empty, error, and disabled behavior.
- Relevant backend tests and frontend type/build checks pass.
- The change is documented in the API or product documentation where applicable.
