<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- ProductGallery displays catalog video first, then ordered gallery images, with touch navigation and pauses the video when leaving it. Why: demonstrate games without changing single-media product pages.
- Direct and cart checkout share `PixPaymentInstructions` above their payment forms. Why: keep Pix Copia e Cola and download instructions consistent without modifying Stripe's embedded text.
- Product pages render the catalog's persisted video_url with native, inline video controls; demonstration videos use CDN asset pointers while paid ZIPs remain private. Why: customers can inspect materials without exposing paid downloads or duplicating products.
- Public catalog reads go through `getCatalog` (src/lib/catalog.functions.ts) with a publishable-key client; pages never use static product lists. Why: admin edits must show up in the store.
- Admin panel (/admin) writes directly via the browser client; RLS `has_role(admin)` is the real gate. Why: no duplicated server permission logic.
- Product deletion uses a confirmed browser-client action; products referenced by orders are deactivated instead of deleted. Why: preserve previous customers’ download access and order history.
- Product covers live in bucket `product-media` (private bucket with a public-read SELECT policy, served via `/api/public/media/$` because public buckets are blocked); paid files remain in private `product-files`. Account downloads use 5-minute signed links; payment-confirmation emails use personal 7-day signed links. Why: protect files while supporting guest purchases.
- Mega Combo Pedagógico Completo has its own private ZIP assembled from the four educational kits, while the source products and files stay independent. Why: existing one-file-per-order-item delivery works unchanged and later catalog edits do not alter the combo's delivered package.
- The return page (`/checkout/retorno`) delivers guest downloads through `getOrderDelivery` (src/lib/order-delivery.server.ts): keyed by the Stripe session id, it signs 1-hour links for every order item (main, bump, gift) only when the order is already paid. Why: instant download without an account, never before the verified webhook confirms payment.
- Purchase emails use the managed template sender only after signature-verified paid checkout events, with order-based idempotency and no email database infrastructure. Why: prevent premature or duplicate delivery and preserve webhook retries.
- Checkout: `createCheckout` (src/lib/checkout.functions.ts) recomputes totals from DB, creates a pending order, then a Stripe embedded session with one BRL `price_data` line; products are never synced to Stripe. Why: admin-managed catalog works without per-product Stripe setup.
- Direct product checkout lives at `/checkout/$slug`, does not modify the cart, and collects guest email inside Stripe; the verified webhook copies that email to the order before delivery. Why: remove extra purchase steps while retaining secure fulfillment.
- Orders become paid only in `/api/public/payments/webhook` (signature verified, `webhook_events` dedupe, only pending→paid). Why: never trust the return page.
- Checkout shares its accepted payment methods in `checkout-payment-options.ts`, disables the Link wallet and phone collection; keep async webhook handling for Pix and boleto. Why: the owner's payment choice applies consistently to direct and cart checkout, and delayed methods confirm later.
- Meta Pixel (`src/lib/meta-pixel.ts`) loads and sends only when `canTrack("advertising")` from `src/lib/consent.ts` allows; Purchase fires on the return page once per checkout session with the session id as event id. Why: consent rules and dedupe.
- Product reviews and guarantee live in `src/data/reviews.ts` and render only when filled with owner-supplied real data. Why: never show invented testimonials or policies.
- Order bump: `/checkout/$slug` offers one other deliverable product (related first) as an opt-in checkbox; `createPendingOrder` validates `bumpProductId` and prices it with `applyOrderBump` in `pricing.ts`, adding a second order item. Why: server-side price, and one order delivers both files by the existing email/download paths.
- Unpaid-Pix reminders run from the managed schedule hitting `/api/public/jobs/pix-reminders`; `selectReminders` (src/lib/pix-reminder.ts) holds the rules, guest e-mails come from the Stripe session list, and `orders.reminder_sent_at` is claimed before sending. Why: one factual reminder per person, never to payers, without email queue tables.

- Sitemap uses router staticData decisions and paginated, session-free public catalog queries; never include checkout, accounts, drafts or private file paths. Why: keep search discovery current without exposing customer data.
- Product JSON-LD uses the displayed catalog price and real product fields, with no invented reviews or ratings. Why: search metadata must match the storefront.
