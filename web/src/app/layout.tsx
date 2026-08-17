import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import './globals.css';

/**
 * Typographie.
 *
 * `next/font` télécharge les fichiers au moment du build et les sert depuis
 * notre domaine : aucune requête vers Google au chargement de la page, donc
 * aucun saut de mise en page quand la police arrive.
 *
 * Fraunces pour les titres — une serif contemporaine, un peu chaude, qui
 * évoque le papier sans faire « vieux livre ». Inter pour tout le reste,
 * parce qu'elle reste lisible à 13 px sur un téléphone.
 */
const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-fraunces',
  axes: ['SOFT', 'WONK', 'opsz'],
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://salawati.ma';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Salawati — Librairie & papeterie à Casablanca',
    template: '%s · Salawati',
  },
  description:
    'Livres, cahiers, stylos et fournitures choisis un par un. Librairie et papeterie ' +
    'indépendante à Casablanca depuis 1998 — retrait en une heure, livraison au Maroc.',
  keywords: ['librairie', 'papeterie', 'Casablanca', 'livres', 'fournitures scolaires', 'Maroc'],
  openGraph: {
    type: 'website',
    locale: 'fr_MA',
    url: SITE_URL,
    siteName: 'Salawati',
    title: 'Salawati — Librairie & papeterie à Casablanca',
    description:
      'Des livres choisis un par un, des cahiers qu’on a envie d’ouvrir et des stylos qui ' +
      'tiennent dans la main.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Salawati — Librairie & papeterie à Casablanca',
    description: 'Livres, cahiers, stylos et fournitures choisis un par un.',
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
};

export const viewport: Viewport = {
  themeColor: '#0f0f0e',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/**
 * Données structurées.
 *
 * Décrire la librairie et la recherche du site permet aux moteurs d'afficher
 * l'adresse, les horaires et un champ de recherche directement dans leurs
 * résultats. Les fiches produits ajouteront leur propre bloc `Product`.
 */
const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BookStore',
      '@id': `${SITE_URL}/#boutique`,
      name: 'Librairie Salawati',
      description:
        'Librairie et papeterie indépendante à Casablanca : livres, cahiers, stylos et fournitures.',
      url: SITE_URL,
      telephone: '+212522000000',
      priceRange: 'DH',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Casablanca',
        addressCountry: 'MA',
      },
      currenciesAccepted: 'MAD',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#site`,
      url: SITE_URL,
      name: 'Salawati',
      inLanguage: 'fr-MA',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/recherche?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${inter.variable}`} suppressHydrationWarning>
      <body>
        <script
          type="application/ld+json"
          /* Contenu constant écrit par nous : aucune donnée utilisateur n'entre ici. */
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
