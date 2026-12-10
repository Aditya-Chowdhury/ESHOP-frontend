# ESHOP React frontend

Modern, responsive marketplace UI for the exact `ESHOP_Completed_Backend.zip` API. React + Vite + React Router + plain CSS. No database changes, no mock products, no third-party UI framework. All product, account and dashboard data comes from the existing Express/MySQL API. The animated hero uses locally authored SVG artwork and CSS, not external image services.

## 1. Run locally on Windows

Requirements: Node.js 20.19+ or 22.12+ (Node.js 24 works), npm, your configured ESHOP backend, and running MySQL.

**Terminal 1 (backend)**

```cmd
cd /d E:\ESHOP_Completed_Backend\ESHOP
npm run dev
```

Check `http://localhost:4000/api/health` in your browser. The expected response is `{"status":"ok","database":"connected"}`.

**Terminal 2 (frontend)**

Extract `frontend.zip`. Open the extracted `frontend` folder (where `package.json` is). In Command Prompt:

```cmd
npm install
copy .env.example .env
npm run dev
```

Open **http://localhost:5173**. Keep both terminals running. PowerShell users can use `Copy-Item .env.example .env` instead. The `.env` file is optional for the default local backend; it is needed to change the backend URL or show mobile demo payments. If port 5173 is occupied, stop the other development server or run `npm run dev -- --port 5174`.

`npm install` creates the package-lock on your computer. The delivery environment could not access the npm registry, so no generated lockfile or `node_modules` is bundled. Run `npm audit` and check dependency updates before deployment. Do not use `npm ci` until a lockfile has been generated.

### API proxy (no CORS changes required)

`vite.config.js` proxies `/api/*` and `/uploads/*` to `http://localhost:4000`. The frontend uses relative paths. The browser talks to the Vite origin, and Vite forwards requests to Express. If your backend runs on a different port, edit `.env`:

```env
ESHOP_BACKEND_URL=http://localhost:4000
VITE_DEMO_PAYMENTS=false
```

Restart Vite after editing `.env`. Do not put MySQL credentials, JWT secrets, or other backend secrets in this frontend project. Environment variables prefixed with `VITE_` are public in the browser bundle.

## 2. Main screens

| URL | Access and features |
| --- | --- |
| `/` | Home: real categories, latest products, top-rated listings (when reviewed), animated hero |
| `/shop` | Search, exact category, brand, price range, stock, sorting, pagination |
| `/products/:id` | Product details, image gallery, quantity, cart, wishlist, product reviews |
| `/login`, `/register` | Sign in and create customer accounts |
| `/cart`, `/wishlist` | Manage own cart and saved products |
| `/checkout` | Select or create delivery address, review and place order |
| `/orders`, `/orders/:id` | Order history, details, progress, payment, unpaid cancellation |
| `/account` | Profile, recent orders and shortcuts |
| `/account/addresses` | Add, edit and delete unused addresses |
| `/account/password` | Change password |
| `/account/reviews` | Edit and delete own reviews |
| `/sell` | Seller onboarding instructions |
| `/seller` | Seller-only overview and real summary metrics |
| `/seller/products` | Seller catalog, activate/disable listings |
| `/seller/products/new`, `/seller/products/:id/edit` | Product creation and editing |
| `/seller/products/:id/images` | File or URL image upload and image removal |
| `/seller/orders` | Seller's own order line items |
| `/admin` | Admin-only summary |
| `/admin/users` | View customers and sellers; grant/revoke seller role |
| `/admin/categories` | Create, edit and remove categories/subcategories |
| `/admin/products` | View catalog, disable products, inspect visible listings/reviews |
| `/admin/orders`, `/admin/orders/:id` | Order detail, valid status transitions and unpaid cancellation |
| `/admin/payments` | Payment records and statuses |
| `/admin/reviews`, `/admin/reviews/:id` | Moderate reviews on visible products |

Login routes users to the correct dashboard by role (or the protected page they originally requested). The server remains the authority for permissions. Account Overview > Refresh can refresh the current role. JWT is held in browser sessionStorage (cleared on sign-out, invalidation and normal tab-session end); no token is stored in a frontend file. SessionStorage is still accessible to page JavaScript; use HTTPS, CSP and a stronger session architecture for public production deployments. Remote product images may make requests to their original host; use locally uploaded product images when possible.

## 3. Test your real marketplace

The database can be empty initially. An empty storefront is expected until a seller creates a product; the frontend never invents product listings or sales figures.

1. Sign in with the admin account you already created. Go to **Users & sellers**. Categories should have the seeded Electronics, Fashion, Books and Home & Living; add more if desired.
2. Sign out and register a different user to be a seller, then sign in as admin and approve that user's seller access. (You can use another browser profile for the admin to avoid switching sessions.)
3. Sign in as the seller. Add a product with a category, e.g. wireless headphones at 2500 BDT with stock 10. Upload a JPG, PNG or WebP image (up to 5 MB). Confirm the product appears on the homepage and in the shop.
4. Register another account as a buyer. Search for the product, save it to the wishlist, open details and add 2 units to the cart. Test changing quantity, removing items and adding again.
5. Open checkout. Add an address; select it; place the order. On the order detail page, confirm cash on delivery. Stock should decrease, the cart should clear, the order should become confirmed, and payment should be pending.
6. As admin, open the order and mark it shipped. Mark delivered only after checking the explicit cash-collected checkbox. The payment status should become paid.
7. As buyer, check order history and details, submit a review for the delivered product, then edit/delete it via My Reviews. Use a separate unpaid order to test cancellation and stock restoration.
8. Test seller editing and disabling a product; check seller stats and orders. Verify admin and seller access is denied for a customer. Test small screens via browser responsive mode.

### Payment modes

Cash on delivery is enabled by default. bKash, Nagad and Rocket are **simulations**, not payment gateway integrations. To show the demo wallet choices, set `VITE_DEMO_PAYMENTS=true` in the frontend `.env` and `DEMO_PAYMENTS=true` in the backend `.env`, with backend `NODE_ENV=development`, then restart both servers. Do not enter real wallet details, PINs or OTPs. Demo transactions transfer no money. The checkout creates the order before payment; if payment fails, use My Orders to reopen the pending order and choose COD. No refunds or independent seller shipments are implemented by the backend.

### Database limits respected

No schema or Express changes are needed. This UI supports the existing backend's 12-table MVP. It intentionally does not invent an API for password reset, email/phone verification, shipping fees/taxes, real online payment, seller application requests, shipping companies, commissions, coupons, or refund workflows. Seller revenue is the gross delivered COD item value, not seller profit. The admin handles order fulfillment. Existing backend soft deletion can be reversed by the owner; inactive product images and reviews are not readable through the public API. The UI explains reactivation or visible-product limitations rather than attempting nonexistent endpoints. An address attached to an order cannot be edited or deleted. Some list pages use server-side pages of 20 because the API does not return a total count.

## 4. Build and test

```cmd
npm test
npm run build
npm run preview
```

Preview is at `http://localhost:4173` and uses the same Vite proxy. `npm test` tests the API client without MySQL or React installed. The build output is `dist/`. To deploy, serve `dist/` over HTTPS, route `/api` and `/uploads` to Express at the same origin, and configure an SPA fallback to `index.html` for frontend routes. The Vite development and preview servers are not production servers. Keep API paths excluded from the SPA fallback. A production reverse proxy must handle request upload limits, access controls and appropriate security headers. Run a full live integration and browser test before publishing.

## 5. Project files

```text
frontend/
  package.json
  vite.config.js
  .env.example
  .gitignore
  index.html
  public/favicon.svg
  src/
    main.jsx                  React Router and role guards
    styles.css                storefront, forms, dashboards, responsive CSS
    lib/api.js                Fetch API wrapper, currency and image helpers
    lib/state.jsx             session, cart/wishlist state, resource/action hooks
    components/
      Icon.jsx                local SVG icon system
      UI.jsx                  reusable cards, forms, dialog, status and toast UI
      Layout.jsx              header/footer, responsive navigation, workspace
    pages/
      Shop.jsx                homepage, catalog, product details, seller intro
      Account.jsx             authentication, profile, addresses, saved items, reviews
      Checkout.jsx            cart, order placement, payment and order tracking
      Workspace.jsx           admin and seller screens
  tests/api.test.js           API helper unit tests
```

## 6. Verification at delivery

- Reviewed actual backend route and controller implementations, not only the table schema.
- Nine API-client tests passed using mocked network responses on Node.js 22.
- All 10 source JavaScript/JSX files passed TypeScript transpile syntax and local-import existence checks.
- The npm registry was unreachable from the delivery environment (`EAI_AGAIN`), so dependencies could not be installed, `vite build` could not be executed, and live end-to-end React/Express/MySQL testing was not possible. Run the above commands on your computer. Source implementation is provided; successful local build and live browser verification remain necessary.
