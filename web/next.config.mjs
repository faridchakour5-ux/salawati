import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/**
 * `EXPORT_STATIC=1` bascule le projet en export statique : Next écrit un site
 * de fichiers plats dans `out/`, sans serveur — de quoi l'héberger n'importe
 * où, GitHub Pages compris.
 */
const staticExport = process.env.EXPORT_STATIC === '1';

/**
 * Préfixe d'adresse, pour les hébergeurs qui servent le site dans un
 * sous-dossier plutôt qu'à la racine d'un domaine.
 *
 * GitHub Pages publie un dépôt sous `https://<compte>.github.io/<dépôt>/`.
 * Sans ce préfixe, chaque lien et chaque fichier partirait de `/` et
 * renverrait un 404 : la page s'afficherait sans style et sans 3D.
 */
const basePath = process.env.PAGES_BASE_PATH ?? '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(staticExport ? { output: 'export' } : {}),
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  /**
   * Le dépôt contient aussi l'application mobile Expo à la racine, donc deux
   * `package-lock.json`. On désigne explicitement `web/` comme racine, sinon
   * Turbopack remonte d'un cran et surveille tout le dépôt.
   */
  turbopack: {
    root: projectRoot,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    /* L'export statique n'a pas de serveur pour redimensionner les images. */
    unoptimized: staticExport,
  },
  transpilePackages: ['three'],
};

export default nextConfig;
