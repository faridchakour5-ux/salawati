import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/**
 * `EXPORT_STATIC=1` bascule le projet en export statique : Next écrit un site
 * de fichiers plats dans `out/`, sans serveur. C'est ce qui alimente
 * `tools/inline-export.mjs`, qui replie ensuite tout le site en un seul
 * fichier HTML autonome — pratique pour faire relire la maquette par un lien.
 */
const staticExport = process.env.EXPORT_STATIC === '1';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(staticExport ? { output: 'export' } : {}),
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
