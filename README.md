# SupplyCo storefront

Next.js 16 + Tailwind 4 shop with Nairobi delivery zones and M-Pesa (STK push) checkout.

## Run locally

```bash
npm install
cp .env.example .env.local   # then set MPESA_ENV=mock and ADMIN_PASSWORD
npm run dev
```

With `MPESA_ENV=mock` no real payment happens; every order is marked paid a few seconds after checkout. Orders are stored in an embedded database in `.data/`, so no database setup is needed. Delete that folder to start fresh.

Admin: http://localhost:3000/admin (sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`). It has a sales dashboard, orders (with CSV export), payments (every M-Pesa prompt, failure reasons, refunds to make), products, categories, customers, reviews, coupons and email marketing.

Customers can sign in with a code sent to their email (no passwords) to see all their orders, save products and review what they bought. Without `RESEND_API_KEY`, emails (including sign-in codes) are printed in the terminal running `npm run dev`.

Checks: `npm run lint`, `npm run typecheck`, `npm test` (uses an in-memory database). GitHub Actions runs all three plus a build on every push, with the tests against a real Postgres. To preview it with sample orders in development, sign in and run `fetch("/admin/demo", { method: "POST" })` in the browser console (about 4 months of orders). `{ method: "DELETE" }` removes only those sample orders.

## Where things live

| What                      | File                                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Products                  | Database, managed in `/admin/products`. The starter list in `lib/seed.ts` is loaded once into an empty database |
| Categories                | Database, managed in `/admin/categories`                                                                        |
| Store name/phone          | `lib/data.ts`                                                                                                   |
| Delivery zones and fees   | `lib/delivery.ts`                                                                                               |
| Help and policy page text | `lib/pages.ts`                                                                                                  |
| Brand colour              | `app/globals.css` (`--color-accent`)                                                                            |
| M-Pesa client             | `lib/mpesa.ts`                                                                                                  |
| Orders (database)         | `lib/orders.ts`, `lib/db.ts`                                                                                    |

## Going live

1. **Database:** create a free Postgres database (Neon, Supabase or Railway) and set `DATABASE_URL`. The table is created automatically.
2. **M-Pesa:**
   - Create an app at https://developer.safaricom.co.ke and test with `MPESA_ENV=sandbox` and the sandbox shortcode/passkey in `.env.example`.
   - For real payments, apply for **Lipa na M-Pesa Online** on your paybill or till. Safaricom will give you the production passkey.
   - Then set `MPESA_ENV=production`, your consumer key and secret, `MPESA_SHORTCODE` and `MPESA_PASSKEY`.
   - For a till number, also set `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline` and `MPESA_PARTY_B=<till>`.
3. **Callback:** set `MPESA_CALLBACK_URL=https://<your-domain>/api/mpesa/callback` and a long random `MPESA_CALLBACK_SECRET`. If a callback is missed, the order page also checks the payment status with Safaricom directly.
4. **Admin and site:** set `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SITE_URL`.
5. **Email:** create a Resend account, verify your domain, then set `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_EMAIL`.
6. **Photos:** set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (the bucket is created on the first upload). Photos uploaded before that can be moved from the Products page.
7. **Cron:** set `CRON_SECRET`. `vercel.json` runs `/api/cron` daily (the most the Hobby plan allows). The same work also runs after every checkout and admin page view. On Pro, make it every 15 minutes.
8. **Deploy:** Vercel works out of the box. Add the environment variables in the project settings.

## Order flow

1. Checkout sends the cart to the server, which recalculates prices and any coupon, and creates an order with status **Awaiting payment**. The order **reserves its stock** in the same transaction, so two shoppers can't both buy the last one. Too many checkouts from one IP or phone are refused (rate limits are kept in Postgres).
2. The server sends an STK push to the customer's phone.
3. The order page checks the status every few seconds. The Safaricom callback, or a direct status query, marks the order **Paid** or **Payment failed**. A failed payment can be retried up to 5 times.
   - A payment that lands late still counts, even if the order was marked failed or the customer has retried since.
   - If the callback is lost and the customer closed the page, opening admin asks Safaricom about orders stuck on **Awaiting payment** for over 2 minutes. Prompts unanswered after 15 minutes are marked failed.
   - Unpaid orders expire 30 minutes after their last prompt (**Expired unpaid**) and their stock goes back on sale. Customers who opted in to emails get one "you left something in your cart" reminder.
   - A late payment on an expired order still counts if the stock is there. If money arrives for an order that's already paid, cancelled, or whose items sold out since, the payment is flagged **Refund needed** in Admin → Payments. Refund it from the M-Pesa portal, then mark it refunded.
4. In admin you move the order to **Out for delivery** and then **Delivered**. The customer sees progress on their order page or through `/track`.

## Known limits

- Notifications are email only (no SMS). Customers who don't give an email only see progress on the order page.
- Category icons come from a fixed set in `components/CategoryIcon.tsx`.
- Abandoned-cart reminders cover checkouts that weren't paid; carts never taken to checkout stay in the browser and aren't followed up.
