/**
 * Harnais de captures d'écran.
 *
 * Lance le site construit dans un Chromium sans interface, attend que la scène
 * WebGL ait réellement dessiné quelque chose, puis écrit un PNG par vue dans
 * `web/screenshots/`.
 *
 * Le rendu 3D passe par SwiftShader : il n'y a pas de carte graphique sur un
 * serveur de build, donc OpenGL est émulé en logiciel. C'est lent (quelques
 * secondes par image) mais le résultat est pixel pour pixel celui d'un
 * navigateur — pas une maquette.
 *
 * Usage :  node tools/screenshot.mjs
 *          BASE_URL=http://localhost:3000 node tools/screenshot.mjs   (serveur déjà lancé)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'screenshots');
const PORT = Number(process.env.PORT ?? 4321);
const BASE = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;
const OWN_SERVER = !process.env.BASE_URL;

/* Chromium fourni avec l'environnement. `--use-gl=swiftshader` active le
   rendu logiciel ; sans lui, `canvas.getContext('webgl')` renvoie null et la
   scène 3D n'apparaît pas sur les captures. */
const CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CHROME_ARGS = [
  '--no-sandbox',
  '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader',
  '--font-render-hinting=none',
  '--force-color-profile=srgb',
];

/* `scale` reste modeste sur le bureau : le rendu logiciel coûte au carré de la
   surface, et 1440 × 900 en 1,5× est déjà largement net à l'écran. */
const MOBILE = { width: 393, height: 852, scale: 2, isMobile: true };
const DESKTOP = { width: 1440, height: 900, scale: 1.5, isMobile: false };

/** Panier de démonstration, injecté avant le rendu du mini-aperçu. */
const DEMO_CART = {
  state: {
    lines: [
      {
        productId: 'prd-003',
        slug: 'coran-relie-cuir',
        name: 'Coran relié cuir, tranche dorée',
        brand: 'Dar Al Maarifa',
        unitPrice: 28000,
        quantity: 1,
      },
      {
        productId: 'prd-006',
        slug: 'carnet-pointille-a5',
        name: 'Carnet pointillé A5, couverture toilée',
        brand: 'Clairefontaine',
        unitPrice: 7500,
        quantity: 2,
      },
      {
        productId: 'prd-007',
        slug: 'stylo-bille-bic-cristal',
        name: 'Stylo bille BIC Cristal, boîte de 10',
        brand: 'BIC',
        unitPrice: 4500,
        quantity: 1,
      },
    ],
  },
  version: 0,
};

const SHOTS = [
  {
    name: '01-hero-mobile',
    viewport: MOBILE,
    async setup(page) {
      await settleScene(page);
    },
  },
  {
    name: '02-hero-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      /* On pousse le pointeur hors centre pour figer la parallaxe dans une
         pose légèrement tournée — plus parlant qu'une vue strictement de face. */
      await page.mouse.move(1050, 380);
      await page.waitForTimeout(900);
    },
  },
  {
    name: '03-hero-3d-plan-serre',
    viewport: DESKTOP,
    clip: { x: 640, y: 90, width: 800, height: 700 },
    async setup(page) {
      await settleScene(page);
      await page.mouse.move(980, 300);
      await page.waitForTimeout(1400);
    },
  },
  {
    name: '04-hero-3d-autre-instant',
    viewport: DESKTOP,
    clip: { x: 640, y: 90, width: 800, height: 700 },
    async setup(page) {
      await settleScene(page);
      /* Le livre tourne lentement : quelques secondes de plus suffisent à
         obtenir une pose franchement différente de la capture précédente. */
      await page.mouse.move(760, 620);
      await page.waitForTimeout(5200);
    },
  },
  {
    name: '05-header-au-scroll-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
      await page.waitForTimeout(900);
    },
  },
  {
    name: '06-mega-menu-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await page.getByRole('button', { name: 'Cahiers & Papeterie' }).hover();
      await page.waitForTimeout(700);
    },
  },
  {
    name: '07-recherche-autocompletion-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      const field = page.getByRole('combobox', { name: 'Rechercher dans le catalogue' });
      await field.click();
      await field.type('carnet', { delay: 60 });
      await page.waitForTimeout(600);
    },
  },
  {
    name: '08-mini-panier-desktop',
    viewport: DESKTOP,
    seedCart: true,
    async setup(page) {
      await settleScene(page);
      await page.getByRole('link', { name: /^Panier/ }).hover();
      await page.waitForTimeout(700);
    },
  },
  {
    name: '09-menu-mobile',
    viewport: MOBILE,
    async setup(page) {
      await settleScene(page);
      await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: 'Livres' }).click();
      await page.waitForTimeout(600);
    },
  },
  {
    name: '10-footer-mobile',
    viewport: MOBILE,
    async setup(page) {
      await settleScene(page);
      await page.evaluate(() => window.scrollTo({ top: 99999, behavior: 'instant' }));
      await page.waitForTimeout(1200);
    },
  },
  {
    name: '11-footer-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await page.evaluate(() => window.scrollTo({ top: 99999, behavior: 'instant' }));
      await page.waitForTimeout(1200);
    },
  },
  {
    name: '12-page-entiere-mobile',
    viewport: MOBILE,
    fullPage: true,
    async setup(page) {
      await settleScene(page);
      /* Un aller-retour de défilement déclenche les apparitions de toute la
         page avant la capture pleine hauteur, sinon elles restent à zéro
         opacité — elles n'ont jamais croisé le cadre. */
      await revealWholePage(page);
    },
  },
  {
    name: '13-categories-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Cinq rayons');
      /* On survole la grande carte pour documenter l'état actif : liseré qui
         s'allume, lueur d'angle, sous-rayons qui se déplient. */
      await page.getByRole('heading', { name: 'Livres', exact: true }).hover();
      await page.waitForTimeout(900);
    },
  },
  {
    name: '14-selection-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Ce qui sort le plus');
      /* Le survol d'une carte déclenche l'inclinaison 3D et le reflet.
         On vise la couverture : le titre du produit est désormais réservé aux
         lecteurs d'écran et n'a plus de surface à survoler. */
      await page.getByText('Coran relié cuir, tranche dorée').first().hover();
      await page.mouse.move(430, 620);
      await page.waitForTimeout(900);
    },
  },
  {
    name: '15-manifeste-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Une librairie ne vend pas');
      await page.waitForTimeout(1200);
    },
  },
  {
    name: '16-rentree-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'La liste de rentrée');
      await page.waitForTimeout(1100);
    },
  },
  {
    name: '17-avis-desktop',
    viewport: DESKTOP,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Trois clients, trois histoires');
      await page.waitForTimeout(1100);
    },
  },
  {
    name: '18-categories-mobile',
    viewport: MOBILE,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Cinq rayons');
      await page.waitForTimeout(900);
    },
  },
  {
    name: '19-selection-mobile',
    viewport: MOBILE,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Ce qui sort le plus');
      await page.waitForTimeout(900);
    },
  },
  {
    name: '20-manifeste-mobile',
    viewport: MOBILE,
    async setup(page) {
      await settleScene(page);
      await scrollToSection(page, 'Une librairie ne vend pas');
      await page.waitForTimeout(1100);
    },
  },
];

/**
 * Amène une section dans le cadre puis laisse ses animations se jouer.
 *
 * Les apparitions se déclenchent à l'entrée dans le cadre : un saut direct en
 * bas de page les capturerait à mi-course, ou pas du tout. On vise donc le
 * titre, et on attend.
 */
async function scrollToSection(page, headingText) {
  const heading = page.getByText(headingText, { exact: false }).first();
  await heading.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy({ top: -120, behavior: 'instant' }));
  await page.waitForTimeout(1400);
}

/**
 * Attend que la scène 3D ait vraiment produit une image.
 *
 * Attendre un simple délai ne suffit pas : le rendu logiciel peut mettre
 * plusieurs secondes. On vérifie donc que le canevas existe, qu'il a une
 * taille, puis on laisse quelques images passer pour que l'apparition du
 * titre et les ombres de contact soient stabilisées.
 */
/**
 * Fait défiler la page de haut en bas pour déclencher toutes les apparitions,
 * puis remonte. Nécessaire avant une capture pleine hauteur.
 */
async function revealWholePage(page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  const step = 600;
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(180);
  }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(700);
}

async function settleScene(page) {
  await page
    .waitForFunction(
      () => {
        const canvas = document.querySelector('canvas');
        return Boolean(canvas && canvas.width > 0 && canvas.height > 0);
      },
      { timeout: 30000 },
    )
    .catch(() => console.log('    (pas de canevas WebGL — capture sans la 3D)'));
  await page.waitForTimeout(2600);
}

async function waitForServer(url, timeoutMs = 120000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { method: 'GET' });
      if (response.ok) return;
    } catch {
      /* le serveur n'écoute pas encore */
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`Le serveur n'a pas répondu sur ${url}`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });

  let server = null;
  if (OWN_SERVER) {
    console.log(`Démarrage de « next start » sur le port ${PORT}…`);
    server = spawn('npx', ['next', 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
      cwd: ROOT,
      stdio: 'ignore',
    });
    await waitForServer(BASE);
  }

  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });

  try {
    for (const shot of SHOTS) {
      process.stdout.write(`→ ${shot.name} … `);
      const context = await browser.newContext({
        viewport: { width: shot.viewport.width, height: shot.viewport.height },
        deviceScaleFactor: shot.viewport.scale,
        isMobile: shot.viewport.isMobile,
        hasTouch: shot.viewport.isMobile,
        colorScheme: 'dark',
        locale: 'fr-MA',
        timezoneId: 'Africa/Casablanca',
      });

      const page = await context.newPage();
      page.on('pageerror', (error) => console.error(`\n  ! erreur page : ${error.message}`));

      try {
        if (shot.seedCart) {
          await page.goto(BASE, { waitUntil: 'domcontentloaded' });
          await page.evaluate((cart) => {
            window.localStorage.setItem('salawati.cart', JSON.stringify(cart));
          }, DEMO_CART);
        }

        /* Surtout pas `networkidle` : le rendu WebGL logiciel monopolise le fil
           principal, la file de préchargement des liens Next se vide au
           compte-gouttes et la condition n'est jamais atteinte. On attend le
           DOM, puis explicitement la scène. */
        await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await shot.setup(page);

        await page.screenshot({
          path: path.join(OUT, `${shot.name}.png`),
          fullPage: Boolean(shot.fullPage),
          clip: shot.clip,
        });
        console.log('ok');
      } catch (error) {
        console.log(`ÉCHEC (${String(error.message).split('\n')[0]})`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
    if (server) server.kill('SIGTERM');
  }

  console.log(`\nCaptures écrites dans ${OUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
