# SupplyCo storefront

Next.js 16 + Tailwind 4 shop with Nairobi delivery zones and M-Pesa (STK push) checkout.

## Run locally

```bash
npm install
cp .env.example .env.local   # then set MPESA_ENV=mock and ADMIN_PASSWORD
npm run dev
```

With `MPESA_ENV=mock` no real payment happens; every order is marked paid a few seconds after checkout. Orders are stored in an embedded database in `.data/`, so no database setup is needed. Delete that folder to start fresh.

Admin: http://localhost:3000/admin (sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`).

## Where things live

| What | File |
|---|---|
| Products, categories, store name/phone | `lib/data.ts` |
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
4. In admin you move the order to **Out for delivery** and then **Delivered**. The customer sees progress on their order page or through `/track`.

## Known limits

- Stock levels are set in `lib/data.ts` and don't go down when orders are placed. Update them by hand, or move products into the database.
- Order notifications (SMS or email) aren't sent. The admin page is the source of truth.
