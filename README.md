# Ieva Essentials / Ieva Vending

A three-language storefront preview and personal-care vending showcase.

## Local preview

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. For a production build, run `npm run build`.

## Vending-only version and deployment

`VITE_SHOP=off npm run build` builds the site with the vending page only. Without
the variable, the site includes the Essentials shop.

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the
vending-only version and uploads it to the hosting for ievavending.eu. It needs
the repository secrets `FTP_SERVER`, `FTP_USERNAME` and `FTP_PASSWORD`. The FTP
account must open directly in `public_html`. To publish the shop, set `VITE_SHOP`
to `'on'` in that file, once prices and payments are ready.

## Content

- `src/catalog.js` holds the online and vending assortments.
- `src/copy.js` holds the English, Latvian and Russian interface text.
- `public/images` contains illustrative photography. Replace these images with approved supplier photography when available.
- Locations, contact and support values are placeholders in the footer.
- The bag is stored in the browser for preview. Prices, orders, payments and supplier feeds are pending.

## Stripe test checkout

The preview shows demo prices and lets you simulate checkout without credentials.
To open the Stripe sandbox checkout instead, add two server-side environment
variables and restart Vite:

- `STRIPE_SECRET_KEY` — a Stripe sandbox secret beginning with `sk_test_`.
- `IEVA_CHECKOUT_ORIGIN` — the exact browser origin of the preview, e.g.
  `http://localhost:5173` or the HTTPS URL shown under Ports in Codespaces.

Use Codespaces secrets or a local `.env.local` file ignored by Git. Checkout uses
illustrative EUR prices and accepts EU delivery addresses for test input. Use
fictional checkout details. It does not quote shipping, confirm production orders
or send them to a supplier. This endpoint is for Vite dev and preview only. The
static build does not contain a server.

## Save paid test orders

In Codespaces, install the [Stripe CLI](https://docs.stripe.com/cli/install).
Run `stripe login` and authorize **Ieva Vending SIA sandbox**. In a separate
terminal, start the listener:

```sh
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded --forward-to http://localhost:5173/api/stripe/webhook
```

Add its `whsec_…` signing secret as `STRIPE_WEBHOOK_SECRET` in `.env.local`
and restart Vite while leaving the listener running. Use the port printed by Vite
if it differs from 5173. Keep the Stripe CLI and the checkout API key on the same
sandbox. Complete a new test checkout from Ieva, then run
`ls -la .ieva-orders`. Each paid session creates one JSON record with product
IDs, quantities, amount and Stripe IDs. Repeated deliveries leave that record
intact. The folder is local to the workspace, excluded from Git and blocked from
web access. Records omit customer contact and address details. Older checkouts
lack the Ieva metadata and are skipped.

## Test WooCommerce for Syncee

This uses a separate Docker Compose stack and port **8081**. The Ieva storefront
and its Stripe sandbox continue to use port 5173.

1. Run `bash tools/syncee-preview/run.sh` in Codespaces. Enable forwarding for
   8081 from **Ports** if it does not appear automatically. Keep it **Private**
   during setup.
2. Run `bash tools/syncee-preview/run.sh setup`. If WordPress is not installed,
   the script prompts for an email and a strong password for the `ieva_admin`
   account. It then installs and activates WooCommerce and Syncee. Open the
   WordPress admin link printed at the end.
3. To allow Syncee to reach the test WordPress, set only port **8081** to
   **Public** in Codespaces, then open **Syncee** in the WordPress admin and
   follow the [retailer connection guide](https://help.syncee.com/en/articles/8885881-how-to-install-syncee-to-your-wordpress-store-woocommerce-integration).
   Keep port 5173 private. Use this store only with test data.
4. When done, switch port 8081 back to **Private** and run
   `bash tools/syncee-preview/run.sh stop`. The Docker volumes preserve the
   test store across stops within the same Codespace.

If the Codespaces forwarded URL returns 404 but WordPress works locally, use a
temporary public [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).
Keep GitHub port 8081 private. Run `bash tools/syncee-preview/run.sh tunnel`
and open the WordPress admin link it prints. The command starts the tunnel in
the background and sets the WordPress origin to its HTTPS address. The public
tunnel exposes only the installed test WordPress. When finished, run
`bash tools/syncee-preview/run.sh tunnel-stop`.
