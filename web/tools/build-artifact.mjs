/**
 * Fabrique une page autonome à partir du site.
 *
 * Sortie : `artifact/salawati.html`, un fichier unique qui contient la feuille
 * de style, le JavaScript et la scène 3D. Aucune requête réseau à part les
 * polices Google. C'est ce qu'on envoie pour faire relire la maquette sans
 * demander à personne d'installer Node.
 *
 * Ce n'est pas une copie du site : le paquet importe `Header`, `Hero` et
 * `Footer` depuis `src/`. Deux modules de Next sont remplacés par des versions
 * minimales (`tools/artifact/`), parce qu'une page sans serveur n'a ni routeur
 * ni découpage de paquet.
 *
 * Usage :  node tools/build-artifact.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = path.join(ROOT, 'artifact', 'salawati.html');
const CSS_TMP = path.join(ROOT, '.artifact-cache', 'tailwind.css');

/* Les polices : next/font ne tourne pas ici, donc on les prend chez Google et
   on branche les deux variables que `globals.css` attend. C'est le seul hôte
   externe autorisé par la politique de sécurité des pages publiées. */
const FONT_LINK =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?' +
  'family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&' +
  'family=Inter:wght@300..700&display=swap">';

const FONT_VARS = `:root{--font-fraunces:'Fraunces';--font-inter:'Inter';}`;

async function main() {
  fs.mkdirSync(path.dirname(CSS_TMP), { recursive: true });

  console.log('→ feuille de style (Tailwind)');
  execFileSync(
    'npx',
    ['@tailwindcss/cli', '-i', 'src/app/globals.css', '-o', CSS_TMP, '--minify'],
    { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const css = fs.readFileSync(CSS_TMP, 'utf8');

  console.log('→ paquet JavaScript (esbuild)');
  const bundle = await esbuild.build({
    entryPoints: [path.join(ROOT, 'tools', 'artifact', 'main.tsx')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    jsx: 'automatic',
    tsconfig: path.join(ROOT, 'tsconfig.json'),
    define: { 'process.env.NODE_ENV': '"production"' },
    alias: {
      'next/link': path.join(ROOT, 'tools', 'artifact', 'next-link.tsx'),
      'next/dynamic': path.join(ROOT, 'tools', 'artifact', 'next-dynamic.tsx'),
    },
    logLevel: 'warning',
    write: false,
  });

  const js = bundle.outputFiles[0].text;

  /* `</script>` à l'intérieur d'une chaîne JavaScript fermerait la balise et
     casserait la page. On coupe la séquence en deux, ce qui ne change rien à
     la valeur de la chaîne côté moteur. */
  const safeJs = js.replace(/<\/script/gi, '<\\/script');

  const page = `<title>Salawati</title>
${FONT_LINK}
<style>${FONT_VARS}</style>
<style>${css}</style>
<div id="salawati-root"></div>
<noscript>
  <p style="padding:6rem 1.5rem;text-align:center;color:#b0aea6;font-family:system-ui,sans-serif">
    Cette page est une maquette interactive : elle a besoin de JavaScript pour s'afficher.
  </p>
</noscript>
<script>${safeJs}</script>
`;

  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, page);

  const size = (n) => `${(n / 1024).toFixed(0)} Ko`;
  console.log(`\n${path.relative(ROOT, TARGET)} — ${size(fs.statSync(TARGET).size)}`);
  console.log(`  style ${size(css.length)} · script ${size(js.length)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
