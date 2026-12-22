import { readdir, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { stripeOrdersMiddleware } from './server/stripe-orders.js'
import { defineConfig, loadEnv } from 'vite'
import { checkoutMiddleware } from './server/checkout.js'

function checkoutOrigin(value) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
      return url.origin
    }
  } catch {}
  return ''
}

const vendingImages = new Set(['machine.webp', 'ieva-icon.svg', 'ieva-logo.svg'])

// With VITE_SHOP=off, keep shop wording and product photos out of the build.
function vendingOnly() {
  let outDir
  return {
    name: 'ieva-vending-only',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    transformIndexHtml: html => html
      .replace(/<title>.*?<\/title>/, '<title>Ieva Vending</title>')
      .replace(/(<meta name="description" content=")[^"]*/, '$1Ieva Vending. Self-service vending machines with personal-care and everyday essentials.'),
    async writeBundle() {
      const directory = join(outDir, 'images')
      for (const name of await readdir(directory)) {
        if (!vendingImages.has(name)) await unlink(join(directory, name))
      }
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const shop = env.VITE_SHOP !== 'off'
  const origin = checkoutOrigin(env.IEVA_CHECKOUT_ORIGIN || env.RENDER_EXTERNAL_URL)
  const checkout = checkoutMiddleware({ key: env.STRIPE_SECRET_KEY ?? '', origin })
  const ordersDirectory = resolve('.ieva-orders')
  const orders = stripeOrdersMiddleware({ secret: env.STRIPE_WEBHOOK_SECRET ?? '', directory: ordersDirectory })
  return {
    server: {
      allowedHosts: origin ? [new URL(origin).hostname] : [],
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.ieva-orders/**'] }
    },
    plugins: [!shop && vendingOnly(), {
      name: 'ieva-test-checkout',
      configureServer(server) {
        server.middlewares.use(checkout)
        server.middlewares.use(orders)
      },
      configurePreviewServer(server) {
        server.middlewares.use(checkout)
        server.middlewares.use(orders)
      }
    }]
  }
})
