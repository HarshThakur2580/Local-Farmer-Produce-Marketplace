<p align="center">
  <img src="./public/images/readme-banner.jpg" alt="Connecting Families & Farmers — Know Your Food, Know Your Farmer" width="100%" />
</p>

# Farm Fresh Market — Local Farmer Product Marketplace

A full-stack **Next.js 16 (App Router) + MongoDB** marketplace that connects local farmers directly with customers — featuring role-based workspaces for **Customers**, **Farmers**, and a **Super Admin Console** backed by real MongoDB persistence.

![Next.js](https://img.shields.io/badge/Next.js-16.4-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)

---

## Key Features

### Customer Experience
- **Live Product Marketplace (`/products`)**: Search, category filtering, organic-only toggle, sorting (price, rating, A–Z), live stock badges, and out-of-stock protection.
- **Interactive Product Ratings & Reviews**: Rate products (1–5 stars), write customer reviews, and report suspicious reviews right from any product card. Ratings automatically update both the **Product** and the **Farmer's** average rating.
- **Persistent Cart & Live Checkout (`/cart`)**: Per-user shopping cart with stock limits, dynamic free-delivery threshold, delivery address/phone/slot capture, and atomic stock deduction on order placement.
- **Order Tracking & Issue Reporting (`/`)**: Track placed orders (`Pending → Confirmed → Shipped → Delivered`) and report order issues directly to the admin resolution queue.
- **Growers Directory & Contact Farmer (`/farmers`, `/farmers/[id]`)**: Browse local farms by specialty and contact farmers via a real persisted **Inquiry Form** (saved to the farmer's inbox), **WhatsApp**, **Phone**, or **Gmail**.

### Farmer Workspace
- **Farm Profile Management (`/farmers/new`)**: Create a public storefront with farm bio, specialties, location, and experience.
- **Product Publishing & Cloud Image Storage (`/products/new`)**: Upload product photos (JPEG, PNG, WebP, GIF up to 5MB) directly to **ImageKit.io Cloud CDN**, paste an image URL, or pick a quick preset.
- **Customer Inquiries Inbox (`/`)**: Receive inquiries sent via "Contact Farmer", view customer contact details, and reply or mark inquiries as handled.
- **Incoming Farm Orders (`/`)**: View real-time customer orders containing the farmer's listings along with live stock counts.

### Super Admin Console (`/admin`)
Protected by environment-configured administrator credentials and HTTP-only session cookies, with full MongoDB persistence across all 12 console views:
- **Overview Dashboard (`/admin`)**: Live entity counts, gross revenue, category breakdown, pending approvals queue, and one-click **Sync** button.
- **Approvals Hub (`/admin/approvals`)**: Verify/reject new farmer applications and quality-audit product listings.
- **Product Catalogue (`/admin/products`)**: Edit product price & stock (including `0`), approve/reject, or permanently delete listings.
- **Category Taxonomy (`/admin/categories`)**: Create, edit (automatically syncing linked products), and delete product categories.
- **Farmer & Customer Oversight (`/admin/farmers`, `/admin/customers`)**: View live revenue, order counts, lifetime spend, edit customer addresses, and suspend/reactivate accounts (suspending a farmer pauses their listings; suspending a customer blocks login and checkout).
- **Order Fulfillment & Complaints (`/admin/orders`)**: Transition order stages (`Pending`, `Confirmed`, `Shipped`, `Delivered`, `Cancelled` with automatic stock restoration), inspect delivery details, and arbitrate customer complaints.
- **Financial Ledger & Payouts (`/admin/payments`)**: Live transaction ledger with gross sales, configurable platform commission, net farmer payouts, payout release/hold, full refunds (with stock restoration), and **CSV export**.
- **Review Moderation (`/admin/reviews`)**: Approve, flag, or delete customer reviews with automatic rating recalculation.
- **Broadcast Notifications (`/admin/notifications`)**: Publish site-wide or role-targeted (`Everyone`, `Buyers Only`, `Farmers Only`) banners rendered live across the marketplace.
- **Analytics & Reports (`/admin/reports`)**: Real-time sales leaderboards, producer incomes, completion & refund telemetry, period filtering (`All Time`, `30D`, `7D`), and **CSV report download**.
- **Platform Settings & Audit Logs (`/admin/settings`)**: Dynamically configure commission rate, delivery fees, free-delivery threshold, auto-approval rules, and Maintenance Mode, plus filter immutable server-side security audit logs.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router) |
| **UI Library** | React 19 |
| **Styling** | Tailwind CSS 3.4 |
| **Database & ODM** | MongoDB + Mongoose 9 |
| **Authentication** | `bcryptjs` password hashing + HTTP-only database-backed session cookies |
| **Image Uploads** | **ImageKit.io Cloud CDN** (`/farm-fresh-products`) via `/api/upload` |
| **Payments** | **Razorpay Checkout (Test Mode)** with HMAC-SHA256 verification + Cash on Delivery |
| **Linting** | ESLint 9 (`eslint-config-next`) |

---

## Project Structure

```text
NextJS-Project/
├── app/
│   ├── page.js                    # Role-aware Home (Guest / Customer / Farmer workspaces)
│   ├── products/                  # Marketplace catalog & New Product form
│   ├── farmers/                   # Growers directory, Farmer profile & Create Farm form
│   ├── cart/                      # Shopping cart & live checkout modal
│   ├── login/ & register/         # Customer & Farmer authentication
│   ├── about/                     # Marketplace story page
│   ├── admin/                     # 12-page Super Admin console & protected layout
│   └── api/
│       ├── auth/                  # Register, login, session
│       ├── products/              # Product listing & publishing
│       ├── farmers/               # Farmer directory & detail
│       ├── orders/                # Order placement, atomic stock updates & complaints
│       ├── reviews/               # Product ratings, reviews & flagging
│       ├── inquiries/             # Contact Farmer messages & farmer replies
│       ├── upload/                # Multipart product image upload -> public/uploads/products/
│       ├── announcements/         # Public broadcast banners & delivery/maintenance settings
│       ├── account/overview/      # Customer & Farmer dashboard data
│       └── admin/                 # Admin auth, live data aggregation, mutations & audit logs
├── components/                    # Navbar, ProductCard, ContactFarmerModal, AnnouncementBanner, Admin UI
├── context/                       # AuthContext, CartContext, AdminAuthContext, AdminContext
├── lib/                           # MongoDB connector, server sessions, rating & settings helpers
├── models/                        # User, Farmer, Product, Order, Review, Inquiry, Category, Notification, PlatformSettings, AuditLog, Session, AdminSession
└── public/uploads/products/       # Uploaded product image storage (created automatically on first upload)
```

---

## Core API Endpoints

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/auth/register`, `/api/auth/login`, `/api/auth/session` | `POST`, `GET`, `DELETE` | Customer & Farmer authentication and sessions |
| `/api/products` | `GET`, `POST` | List active products; publish new product listings |
| `/api/upload` | `POST` | Upload product images to `public/uploads/products/` |
| `/api/farmers`, `/api/farmers/[id]` | `GET`, `POST` | List growers, create farm profile, load storefront & listings |
| `/api/orders` | `GET`, `POST`, `PATCH` | Fetch user/farm orders, place orders with stock deduction, report issues |
| `/api/reviews` | `GET`, `POST`, `PATCH` | Read reviews, submit/update star ratings, flag suspicious reviews |
| `/api/inquiries` | `GET`, `POST`, `PATCH` | Send Contact Farmer inquiries, load inbox, mark replied |
| `/api/announcements` | `GET` | Load active broadcast announcements & live checkout settings |
| `/api/admin/data`, `/api/admin/actions` | `GET`, `POST` | Full Super Admin state sync and MongoDB-persisted admin mutations |

---

## Getting Started

### 1. Prerequisites
- **Node.js 18+** (Node 20+ recommended)
- **MongoDB** (MongoDB Atlas or local MongoDB server)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:

```env
# MongoDB connection string
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.example.mongodb.net/<database>?retryWrites=true&w=majority

# Super Admin credentials (used at /admin)
SUPER_ADMIN_EMAIL=admin@farmfresh.local
SUPER_ADMIN_PASSWORD=your_secure_password

# Razorpay Test Mode credentials (for online checkout)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret

# ImageKit.io Cloud Image Storage (for product photo uploads)
IMAGEKIT_PUBLIC_KEY=public_xxxxxxxxxxxxxxxxxxxxxxxxx
IMAGEKIT_PRIVATE_KEY=private_xxxxxxxxxxxxxxxxxxxxxxxxx
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_imagekit_id
```

### 4. Run Locally
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the marketplace, or [http://localhost:3000/admin](http://localhost:3000/admin) for the Super Admin console.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the entire project |

---

## Demo Walkthrough

1. **Register a Farmer** at `/register` → create a farm profile at `/farmers/new` → upload a product photo and publish a listing at `/products/new`.
2. **Register a Customer** at `/register` → browse `/products`, rate a product, add items to `/cart`, and place an order (stock updates immediately).
3. **Contact a Farmer** from `/farmers` or `/farmers/[id]` → submit an inquiry, then sign back into the farmer account to view and reply from the **Customer Inquiries Inbox** on `/`.
4. **Open `/admin`** with your configured `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` → manage approvals, orders, payments, reviews, broadcasts, reports, and live settings.
