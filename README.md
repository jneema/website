# SupplyCo storefront

Next.js 16 + Tailwind 4 shop with Nairobi delivery zones and M-Pesa (STK push) checkout.

## Run locally

```bash
npm install
cp .env.example .env.local   # then set MPESA_ENV=mock and ADMIN_PASSWORD
npm run dev
```

With `MPESA_ENV=mock` no real payment happens; every order is marked paid a few seconds after checkout. Orders are stored in an embedded database in `.data/`, so no database setup is needed. Delete that folder to start fresh.

Admin: http://localhost:3000/admin (sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`). It has a sales dashboard, orders (with CSV export), products (add, edit, upload photos, hide, set stock) and customers. To preview it with sample orders in development, sign in and run `fetch("/admin/demo", { method: "POST" })` in the browser console (about 4 months of orders). `{ method: "DELETE" }` removes only those sample orders.

## Where things live

| What | File |
|---|---|
| Products | Database, managed in `/admin/products`. The starter list in `lib/seed.ts` is loaded once into an empty database |
| Categories, store name/phone | `lib/data.ts` |
| Delivery zones and fees | `lib/delivery.ts` |
| Help and policy page text | `lib/pages.ts` |
| Brand colour | `app/globals.css` (`--color-accent`) |
| M-Pesa client | `lib/mpesa.ts` |
| Orders (database) | `lib/orders.ts`, `lib/db.ts` |

## Going live

1. **Database:** create a free Postgres database (Neon, Supabase or Railway) and set `DATABASE_URL`. The table is created automatically.
2. **M-Pesa:**
   - Create an app at https://developer.safaricom.co.ke and test with `MPESA_ENV=sandbox` and the sandbox shortcode/passkey in `.env.example`.
   - For real payments, apply for **Lipa na M-Pesa Online** on your paybill or till. Safaricom will give you the production passkey.
   - Then set `MPESA_ENV=production`, your consumer key and secret, `MPESA_SHORTCODE` and `MPESA_PASSKEY`.
   - For a till number, also set `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline` and `MPESA_PARTY_B=<till>`.
3. **Callback:** set `MPESA_CALLBACK_URL=https://<your-domain>/api/mpesa/callback` and a long random `MPESA_CALLBACK_SECRET`. If a callback is missed, the order page also checks the payment status with Safaricom directly.
4. **Admin and site:** set `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SITE_URL`.
5. **Deploy:** Vercel works out of the box. Add the environment variables in the project settings.

## Order flow

1. Checkout sends the cart to the server, which recalculates prices, checks stock and options, and creates an order with status **Awaiting payment**.
2. The server sends an STK push to the customer's phone.
3. The order page checks the status every few seconds. The Safaricom callback, or a direct status query, marks the order **Paid** or **Payment failed**. A failed payment can be retried up to 5 times.
   - A payment that lands late still counts, even if the order was marked failed or the customer has retried since.
   - If the callback is lost and the customer closed the page, opening admin asks Safaricom about orders stuck on **Awaiting payment** for over 2 minutes. Prompts unanswered after 15 minutes are marked failed.
   - If money arrives for an order that's already paid by another attempt, or was cancelled, the server logs `M-Pesa payment needs manual refund`. Refund it from the M-Pesa portal.
4. In admin you move the order to **Out for delivery** and then **Delivered**. The customer sees progress on their order page or through `/track`.

## Known limits

- Categories are fixed in `lib/data.ts` (each one has an icon in `components/CategoryIcon.tsx`). Products are managed in admin.
- Uploaded product photos are stored in the database. That's fine for a few hundred products. For a large catalogue, move them to object storage.
- Order notifications (SMS or email) aren't sent. The admin page is the source of truth.
