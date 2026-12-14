# T&B Liquid Gold

Online shop and admin console for T&B Liquid Gold — flavored creamed honey, handcrafted in Israel.

- **Shop** (`/`) — Israel (₪) and USA ($) storefronts, cart, checkout with Stripe.
- **Admin** (`/admin`) — orders, products, stock, delivery prices, promo codes, collections, messages, settings.

Built with Next.js (App Router), Postgres + Drizzle, Tailwind CSS, Stripe Checkout and Resend.

## Run locally

```bash
cp .env.example .env        # set DATABASE_URL and AUTH_SECRET at minimum
npm install
npm run db:migrate          # create the tables
npm run db:seed -- --demo   # catalog + practice orders + demo login (batya@tandbee.test / liquidgold-demo)
npm run dev
```

Without Stripe keys the checkout runs in a clearly labelled **practice mode** (orders are saved as practice orders, nothing is charged). Practice mode is impossible in production. Without a Resend key, emails are printed to the server log instead of sent.

## Going live (checklist)

1. Create a Postgres database (Neon / Vercel Postgres / Supabase) and set `DATABASE_URL`.
2. Set `AUTH_SECRET` (`openssl rand -hex 32`). The existing Stripe, Resend and AWS variables are reused as they are; `PERSONAL_EMAIL` / `US_PERSONAL_EMAIL` still work as the default order-notification addresses.
3. `npm run db:migrate`, then `npm run db:seed` (catalog only — no demo data).
4. `npm run db:import-sheet -- --dry`, check the output, then run it without `--dry` to copy the live prices, sold-out flags, delivery options and promo codes from the old Google Sheet.
5. `npm run admin:create -- <email> "Batya" "<strong password>"`.
6. In Vercel, set the framework preset to **Next.js** (the old site was Create React App).
7. The Stripe webhook URL is unchanged (`/api/webhook`, event `checkout.session.completed`).
8. In the admin → Settings, confirm notification emails and that online checkout is switched on.

Old URLs (`/honeyCollection`, `/giftPackages`, …) redirect to the new pages.

## How things work

- **Prices are never trusted from the browser.** The browser sends product IDs, quantities, flavors, a delivery code and a promo code; `src/lib/quote.ts` rebuilds every price from the database.
- An order is saved as *unpaid* when checkout starts and is marked paid by the Stripe webhook (`src/lib/orders.ts`), which also reduces counted stock and sends the confirmation emails. The webhook is safe to receive twice.
- Money is stored in minor units (agorot / cents).
- Seasonal collections (Purim, Sponsor a Honey Board) are in the database, hidden; switch them on in admin → Collections.
