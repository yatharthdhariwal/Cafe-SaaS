# ☕ Cafe SaaS — Multi-Tenant Digital Menu & Table Ordering Platform

A production-grade, multi-tenant SaaS application for modern cafes and restaurants built with **Next.js 14 (App Router)**, **TypeScript**, **Prisma ORM**, **Zustand**, and **Razorpay Payments**.

Each cafe tenant receives its own dynamic branded storefront at `/c/[slug]` with custom CSS variables, phone OTP table-side ordering, server-authoritative integer currency calculations, and a real-time live staff dispatch board.

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph "Customer Experience (/c/[slug])"
        A[Scan Table QR Code] -->|?table=N| B[Phone + OTP Login]
        B -->|Issue JWT Cookie| C[Interactive Menu & Scoped Cart]
        C -->|Client submits item IDs + qty| D[Checkout & Authoritative Pricing]
        D -->|Cash / Counter Card| E[Dispatch to Kitchen]
        D -->|Online Payment| F[Razorpay Test Mode Checkout]
        F -->|HMAC SHA-256 Verification| G[Server markPaid Idempotent]
        G --> H[Live 5s Polling Stepper Tracking]
        E --> H
    end

    subgraph "Backend Engine & Multi-Tenancy"
        API_O[POST /api/orders] -->|Scope by cafeId| DB[(SQLite / PostgreSQL)]
        API_P[POST /api/payments/verify] -->|HMAC Signature Check| DB
        WH[POST /api/payments/webhook] -->|Backup capture reconciliation| DB
        PRICING[Pricing Engine] -->|Strict Integer Paise + Tax| DB
    end

    subgraph "Staff Operations (/dashboard)"
        S_AUTH[Staff Login bcrypt] -->|Staff JWT Session| S_BOARD[Live Kitchen Kanban Board]
        S_BOARD -->|5s Auto Refresh & Advance Status| DB
        S_MENU[Menu Catalog Editor] -->|Instant Stock & Price CRUD| DB
        S_QR[Table QR Generator] -->|Printable Table Stands| A
    end
```

---

## ✨ Core Features

1. **Multi-Tenant Scoping & Custom CSS Variable Theming**:
   - Dynamic routing at `/c/[slug]` with zero tenant bleed.
   - Dynamic brand styling via CSS variables (`--primary`, `--bg`, `--text`, `--font`, `--radius`).
   - Dynamic floating badges and micro-interactions inspired by modern live dining experiences.

2. **Mobile-First Phone + OTP Authentication**:
   - 3-step friction-free onboarding: 10-digit Phone → 6-digit OTP → Table Selection.
   - Abstracted behind `OtpProvider` interface with SHA-256 hashed storage (raw OTPs are never stored).
   - 30-second rate limiting cooldown and brute-force lockout (max 3 attempts).
   - Automatic table field locking when accessed via QR code (`?table=N`).

3. **Strict Integer Currency (Paise) & Server-Authoritative Pricing**:
   - Prevents JavaScript floating-point rounding errors by calculating and storing all currency in **integer Paise** (e.g. ₹250.00 = `25000` paise).
   - Server recomputes all lines and taxes from the database snapshot; clients send only `{ menuItemId, quantity }`.

4. **Multi-Channel Checkout & Razorpay Integration**:
   - **Cash at Counter**: Instantly dispatches ticket with `PENDING` payment.
   - **Card at Counter (POS)**: Customer pays via cafe physical card terminal.
   - **Online Payments (Razorpay Test Mode)**: Server-side HMAC-SHA256 signature verification and asynchronous webhook fallback (`payment.captured`) with idempotent `markPaid()` state transitions.

5. **Live Order Tracking**:
   - Customer progress stepper: `PLACED` → `ACCEPTED` → `PREPARING` → `READY` → `SERVED`.
   - 5-second polling interval with automatic termination on `SERVED` or `CANCELLED`.
   - Tenant-isolated owner authorization (returns 404 for unauthorized sessions).

6. **Staff Operations Portal (`/dashboard`)**:
   - Password-protected with bcrypt password hashing and dedicated staff JWT cookies.
   - Live ticket board with auto-refresh and quick status transition buttons.
   - Instant "Mark as Paid" settlement for counter cash/card transactions.
   - Menu item CRUD with instant stock availability toggles.
   - Printable per-table QR standee generator with `@media print` layout.

---

## 🔑 Demo Credentials

### 1. Customer Demo Flow
- Visit: [http://localhost:3000/c/brew-bros](http://localhost:3000/c/brew-bros) or [http://localhost:3000/c/neon-nights](http://localhost:3000/c/neon-nights)
- **Demo Mobile**: `9999999999`
- **Demo OTP**: `123456` (Auto-filled via dev banner)

### 2. Staff Portals
- Portal URL: [http://localhost:3000/dashboard/login](http://localhost:3000/dashboard/login)

| Cafe Tenant | Staff Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Brew Bros Artisan Roastery** | `brew.owner@cafesaas.dev` | `CafePassword@123` | `OWNER` |
| **Neon Nights Cyber Diner** | `neon.owner@cafesaas.dev` | `CafePassword@123` | `OWNER` |

---

## 🚀 Getting Started Locally

### 1. Clone and Install
```bash
git clone <repository-url>
cd "Cafe SaaS"
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Initialize & Seed Database
```bash
# Push schema to local SQLite database
npm run db:push

# Seed demo cafes and staff accounts
npm run db:seed
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Running Automated Tests

The test suite runs with **Vitest** covering tenant isolation, payment signature verification, idempotency, and OTP rate limiting:

```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch
```

---

## 🔒 Security & Engineering Design Notes

- **Paise Integer Representation**: JavaScript's `Number` type uses IEEE 754 floating-point format, creating rounding anomalies (e.g. `0.1 + 0.2 = 0.30000000000000004`). All calculations (subtotal, GST tax, final total) are performed in integer Paise and formatted to `₹` only at the UI boundary.
- **Tenant Isolation**: Every database operation (`findMany`, `create`, `update`) is scoped with `where: { cafeId }` derived strictly from authenticated session cookies or validated slug parameters. A customer or staff token from Cafe A cannot access or mutate records from Cafe B.
- **Payment Signature Verification & Idempotency**: Payment success is never trusted from client browser callbacks. The server calculates an HMAC-SHA256 hash using the secret key and matches it against `razorpay_signature`. The `markPaid()` function is completely idempotent, preventing double fulfillment from concurrent webhook and client verifications.
- **Abstracted OTP Interface**: Hashing OTPs via SHA-256 prevents database administrators or leaked DB dumps from exposing active customer OTPs.

---

## 📋 Environment Variables

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `DATABASE_URL` | Prisma SQLite / PostgreSQL connection URI | `file:./dev.db` |
| `JWT_SECRET` | Secret key for customer JWT sessions | `32+ character random string` |
| `STAFF_JWT_SECRET` | Secret key for staff RBAC JWT sessions | `32+ character random string` |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID (Test Mode) | `rzp_test_placeholder_id` |
| `RAZORPAY_KEY_SECRET` | Razorpay API Secret (Test Mode) | `rzp_test_placeholder_secret` |
| `RAZORPAY_WEBHOOK_SECRET` | Secret for Razorpay webhook validation | `rzp_test_webhook_secret` |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public Key ID for Razorpay Checkout JS | `rzp_test_placeholder_id` |
| `NEXT_PUBLIC_APP_URL` | Application root domain | `http://localhost:3000` |

> **Webhook Configuration**: In the Razorpay Dashboard, configure the webhook URL to point to `https://<your-domain>/api/payments/webhook` for the `payment.captured` and `order.paid` events.

---

## 🚢 Vercel Deployment

1. Push this repository to GitHub / GitLab.
2. Import the project in Vercel.
3. Configure PostgreSQL (e.g. Vercel Postgres, Supabase, Neon) by updating `provider = "postgresql"` in `prisma/schema.prisma` and adding `DATABASE_URL`.
4. Set the environment variables listed above in Vercel Project Settings.
5. Deploy!

---

## 🔮 Future Roadmap

- **Inventory Stock Deduction**: Real-time ingredient tracking with automatic item auto-sold-out triggers.
- **Promotions & Coupons**: Time-limited promo codes (percentage and flat discounts in Paise) with tenant-specific usage limits.
- **Analytics & Revenue Reports**: Daily sales summaries, average order value (AOV), and peak dining hours breakdown.
- **Live SMS Provider**: Production adapter for `OtpProvider` using Twilio or Fast2SMS.
- **SaaS Subscription Billing**: Automated Stripe / Razorpay Subscriptions for cafe owners to subscribe to monthly SaaS plans.
