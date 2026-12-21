# Admin sidebar routes

From `components/layout/Sidebar.tsx`:

1. Dashboard — `/dashboard`
2. Query Tracker — `/queries`
3. PPT Builder — `/ppt-builder`
4. Recommendations — `/recommendations`
5. Products — `/products` ← store catalog source of truth
6. Home Page — `/home-page` ← tabs: logo and banners, category frames, about, FAQs, and Karungali mala video/image
6a. Blogs — `/blogs` ← full article editor (headings, body, images, videos). Homepage Blog cards stay on Home Page.
7. Store Orders — `/store-orders` ← abhimantrit checkouts
7a. Returns & Replacements — `/store-returns` ← customer return/replace requests from website account
7b. Orders Recycle Bin — `/store-orders-recycle-bin` ← superadmin soft-deleted store orders (see `brain/STORE_ORDERS_RECYCLE_BIN.md`)
8. Users — `/users` (mock)
9. Courses — `/courses` (mock)
10. Orders — `/orders` (mock legacy, not store)
11. Events & Content — `/events` (mock)
12. Reports — `/reports` (mock)
13. Notifications — `/notifications` (mock)
14. Settings — `/settings` (UI only)
