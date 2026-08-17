import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
  },
  transpilePackages: ['three'],
};

export default nextConfig;
