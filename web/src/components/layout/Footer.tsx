import Link from 'next/link';
import { MapPin, Phone, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog';
import { FacebookIcon, InstagramIcon, YoutubeIcon } from '@/components/ui/BrandIcons';
import { Logo } from '@/components/ui/Logo';
import { Newsletter } from '@/components/layout/Newsletter';
import { Reveal } from '@/components/ui/Reveal';

/**
 * Pied de page.
 *
 * Fond plus sombre que le reste du site : c'est ce contraste qui referme la
 * page. Trois étages — la lettre d'information, les colonnes de liens, puis
 * la ligne légale — séparés par des filets qui s'éteignent sur les bords.
 */

const TRUST = [
  { icon: ShieldCheck, label: 'Paiement sécurisé', detail: 'CMI · Visa · Mastercard' },
  { icon: Truck, label: 'Livraison 48 h', detail: 'Offerte dès 300 DH' },
  { icon: RotateCcw, label: 'Retours gratuits', detail: '30 jours pour changer d’avis' },
  { icon: MapPin, label: 'Retrait en magasin', detail: 'Prêt en une heure' },
];

const HELP_LINKS = [
  { href: '/aide/livraison', label: 'Livraison et retrait' },
  { href: '/aide/retours', label: 'Retours et échanges' },
  { href: '/aide/paiement', label: 'Moyens de paiement' },
  { href: '/aide/commande', label: 'Suivre ma commande' },
  { href: '/contact', label: 'Nous contacter' },
];

const HOUSE_LINKS = [
  { href: '/a-propos', label: 'Notre histoire' },
  { href: '/librairies', label: 'Nos librairies' },
  { href: '/journal', label: 'Le journal' },
  { href: '/recrutement', label: 'Nous rejoindre' },
  { href: '/professionnels', label: 'Écoles et entreprises' },
];

const SOCIAL = [
  { href: 'https://instagram.com', label: 'Instagram', icon: InstagramIcon },
  { href: 'https://facebook.com', label: 'Facebook', icon: FacebookIcon },
  { href: 'https://youtube.com', label: 'YouTube', icon: YoutubeIcon },
];

export function Footer() {
  return (
    <footer className="relative border-t border-ink-700 bg-ink-950">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <Newsletter />
        </Reveal>

        {/* Bandeau de confiance */}
        <Reveal delay={0.08}>
          <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {TRUST.map(({ icon: Icon, label, detail }) => (
              <li key={label} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full
                    border border-ink-600 bg-ink-850 text-cloth-400"
                >
                  <Icon size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm text-ivory-100">{label}</span>
                  <span className="block text-xs text-ivory-500">{detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>

        <div className="rule-fade my-14" role="presentation" />

        {/* Colonnes */}
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ivory-400">
              Librairie et papeterie indépendante à Casablanca depuis 1998. Deux boutiques,
              un atelier de reliure et un fonds que nous connaissons livre par livre.
            </p>

            <a
              href="tel:+212522000000"
              className="mt-5 inline-flex items-center gap-2 text-sm text-ivory-300
                transition-colors hover:text-cloth-400"
            >
              <Phone size={14} aria-hidden="true" />
              +212 522 00 00 00
            </a>

            <ul className="mt-6 flex items-center gap-2">
              {SOCIAL.map(({ href, label, icon: Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border
                      border-ink-700 text-ivory-300 transition-all duration-300
                      hover:border-cloth-500/60 hover:text-cloth-400"
                  >
                    <Icon size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <FooterColumn title="Rayons">
            {CATEGORIES.map((category) => (
              <FooterLink key={category.slug} href={`/catalogue/${category.slug}`}>
                {category.name}
              </FooterLink>
            ))}
          </FooterColumn>

          <FooterColumn title="Aide & support">
            {HELP_LINKS.map((link) => (
              <FooterLink key={link.href} href={link.href}>
                {link.label}
              </FooterLink>
            ))}
          </FooterColumn>

          <FooterColumn title="La maison">
            {HOUSE_LINKS.map((link) => (
              <FooterLink key={link.href} href={link.href}>
                {link.label}
              </FooterLink>
            ))}
          </FooterColumn>
        </div>

        <div className="rule-fade my-12" role="presentation" />

        <div className="flex flex-col gap-4 text-xs text-ivory-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Librairie Salawati · Casablanca, Maroc</p>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <li>
              <Link href="/mentions-legales" className="transition-colors hover:text-ivory-200">
                Mentions légales
              </Link>
            </li>
            <li>
              <Link href="/confidentialite" className="transition-colors hover:text-ivory-200">
                Confidentialité
              </Link>
            </li>
            <li>
              <Link href="/cgv" className="transition-colors hover:text-ivory-200">
                CGV
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-[0.6875rem] uppercase tracking-[0.18em] text-ivory-500">{title}</h2>
      <ul className="mt-5 space-y-3">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="text-sm text-ivory-300 transition-colors duration-300 hover:text-cloth-400"
      >
        {children}
      </Link>
    </li>
  );
}
