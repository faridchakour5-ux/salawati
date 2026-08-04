/**
 * Screenshot harness.
 *
 * Drives the exported web build in a phone-sized Chromium viewport and writes
 * one PNG per screen into `screenshots/`. Because the app is React Native for
 * Web, what is captured here is the same component tree that runs on device —
 * only the renderer differs.
 *
 * Usage:  node tools/screenshot.js [--dark] [--tablet]
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const OUT = path.resolve(__dirname, '..', 'screenshots');

const args = process.argv.slice(2);
const DARK = args.includes('--dark');
const TABLET = args.includes('--tablet');

/** iPhone 15 Pro logical viewport; tablet run uses an iPad-ish canvas. */
const VIEWPORT = TABLET ? { width: 900, height: 1200 } : { width: 393, height: 852 };
const SCALE = TABLET ? 1.5 : 2;

/**
 * `setup` runs inside the page before the shot: it clicks through to the
 * state we actually want to document (a filled cart, an opened sheet, …).
 */
const SHOTS = [
  { name: '01-accueil', path: '/', wait: 2600 },
  { name: '02-categories', path: '/categories', wait: 1400 },
  { name: '03-recherche', path: '/search', wait: 1200, setup: typeInSearch },
  { name: '04-produit', path: '/product/prd-011', wait: 1600 },
  { name: '05-panier', path: '/cart', wait: 1400, setup: fillCart },
  { name: '06-favoris', path: '/favorites', wait: 1200, setup: fillFavorites },
  { name: '07-compte', path: '/account', wait: 1400 },
  { name: '08-connexion', path: '/login', wait: 1200 },
  { name: '09-dashboard', path: '/(admin)', wait: 2400, requiresStaff: true },
  { name: '10-admin-produits', path: '/(admin)/products', wait: 1600, requiresStaff: true },
  { name: '11-admin-stock', path: '/(admin)/stock', wait: 1600, requiresStaff: true },
  { name: '12-admin-commandes', path: '/(admin)/orders', wait: 1600, requiresStaff: true },
  { name: '13-admin-caisse', path: '/admin/pos', wait: 1600, requiresStaff: true },
  { name: '14-admin-rapports', path: '/admin/reports', wait: 2000, requiresStaff: true },
  { name: '15-admin-gestion', path: '/(admin)/more', wait: 1400, requiresStaff: true },
  { name: '16-scanner', path: '/scanner', wait: 1600 },
  { name: '17-notifications', path: '/notifications', wait: 1200 },
  { name: '18-fidelite', path: '/loyalty', wait: 1400 },
  { name: '19-commande', path: '/orders', wait: 1400 },
  { name: '20-chat', path: '/chat', wait: 1400 },
];

async function typeInSearch(page) {
  const input = page.locator('input').first();
  await input.click().catch(() => {});
  await input.fill('coran').catch(() => {});
  await page.waitForTimeout(700);
}

/** Seeds the persisted cart directly — faster and less brittle than clicking. */
async function fillCart(page) {
  await page.evaluate(() => {
    const now = new Date().toISOString();
    window.localStorage.setItem(
      '@salawati/cart',
      JSON.stringify({
        state: {
          lines: [
            { productId: 'prd-007', quantity: 1, unitPrice: 6500, addedAt: now },
            { productId: 'prd-011', quantity: 2, unitPrice: 18000, addedAt: now },
            { productId: 'prd-039', quantity: 3, unitPrice: 1800, addedAt: now },
          ],
          fulfilment: 'delivery',
          paymentMethod: 'cash-on-delivery',
          couponCode: null,
          pickupStoreId: null,
          addressId: null,
          note: '',
        },
        version: 1,
      }),
    );
  });
  await page.reload({ waitUntil: 'networkidle' });
}

async function fillFavorites(page) {
  await page.evaluate(() => {
    window.localStorage.setItem(
      '@salawati/user-data',
      JSON.stringify({
        state: {
          favorites: ['prd-001', 'prd-007', 'prd-017', 'prd-029'],
          wishlist: ['prd-011'],
          compare: ['prd-001', 'prd-004'],
          recentlyViewed: ['prd-011', 'prd-007'],
          searchHistory: ['coran', 'stylo bic', 'tahar ben jelloun'],
        },
        version: 1,
      }),
    );
  });
  await page.reload({ waitUntil: 'networkidle' });
}

/**
 * Demo identities.
 *
 * Shop screens are captured as a real customer and back-office screens as the
 * administrator — showing the admin's loyalty card or the customer's locked
 * dashboard would document a state no real user ever sees.
 */
const ACCOUNTS = {
  admin: {
    id: 'usr-admin',
    fullName: 'Farid Chakour',
    email: 'admin@salawati.ma',
    phone: '+212 661 22 45 08',
    role: 'admin',
    avatarSeed: 'farid',
    storeId: 'str-medina',
    ageDays: 720,
    loyaltyPoints: 0,
    loyaltyTier: 'platinum',
  },
  customer: {
    id: 'usr-client',
    fullName: 'Sanaa Idrissi',
    email: 'client@salawati.ma',
    phone: '+212 670 55 21 74',
    role: 'customer',
    avatarSeed: 'sanaa',
    storeId: undefined,
    ageDays: 260,
    loyaltyPoints: 1840,
    loyaltyTier: 'gold',
  },
};

async function signInAs(page, which) {
  const account = ACCOUNTS[which];
  await page.evaluate((acc) => {
    window.localStorage.setItem(
      '@salawati/auth',
      JSON.stringify({
        state: {
          user: {
            id: acc.id,
            fullName: acc.fullName,
            email: acc.email,
            phone: acc.phone,
            role: acc.role,
            avatarSeed: acc.avatarSeed,
            storeId: acc.storeId,
            createdAt: new Date(Date.now() - acc.ageDays * 86400000).toISOString(),
            loyaltyPoints: acc.loyaltyPoints,
            loyaltyTier: acc.loyaltyTier,
            addresses: [
              {
                id: 'adr-1',
                label: 'Domicile',
                line1: '18, rue Al Massira, appt 4',
                city: 'Casablanca',
                postalCode: '20250',
                country: 'Maroc',
                isDefault: true,
              },
            ],
            active: true,
          },
          activeStoreId: acc.storeId ?? 'str-medina',
        },
        version: 1,
      }),
    );
  }, account);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
    args: ['--no-sandbox', '--font-render-hinting=none', '--force-color-profile=srgb'],
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    isMobile: !TABLET,
    hasTouch: true,
    colorScheme: DARK ? 'dark' : 'light',
    locale: 'fr-FR',
    timezoneId: 'Africa/Casablanca',
  });

  const page = await context.newPage();
  page.on('pageerror', (error) => console.error('  ! page error:', error.message));

  /* Prime storage on the origin before any screen needs it. */
  await page.goto(BASE, { waitUntil: 'networkidle' });

  const suffix = `${DARK ? '-dark' : ''}${TABLET ? '-tablet' : ''}`;
  let signedInAs = null;

  for (const shot of SHOTS) {
    const url = `${BASE}${shot.path}`;
    process.stdout.write(`→ ${shot.name}${suffix} … `);
    try {
      /* The connexion screen is the one place we want a signed-out app. */
      const want = shot.path === '/login' ? null : shot.requiresStaff ? 'admin' : 'customer';
      if (want !== signedInAs) {
        if (want) await signInAs(page, want);
        else await page.evaluate(() => window.localStorage.removeItem('@salawati/auth'));
        signedInAs = want;
      }
      await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
      await page.waitForTimeout(shot.wait ?? 1200);
      if (shot.setup) await shot.setup(page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `${shot.name}${suffix}.png`) });
      console.log('ok');
    } catch (error) {
      console.log(`FAILED (${error.message.split('\n')[0]})`);
    }
  }

  await browser.close();
  console.log(`\nScreenshots written to ${OUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
