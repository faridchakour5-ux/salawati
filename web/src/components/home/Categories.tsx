'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Les cinq rayons.
 *
 * Le premier occupe deux colonnes : sans cette rupture, cinq cartes égales
 * font une grille de tableur. La hiérarchie visuelle dit ce que la librairie
 * vend d'abord — des livres.
 *
 * Les cartes apparaissent en cascade, décalées de 60 ms. C'est court : au-delà,
 * on attend la dernière au lieu de lire la première.
 */
export function Categories() {
  const reduced = usePrefersReducedMotion();

  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-6 sm:py-32">
      <SectionHeading
        eyebrow="Nos rayons"
        title="Cinq rayons, un même soin."
        lede="Chaque rayon est tenu par quelqu'un qui le connaît. C'est ce qui fait la différence entre un stock et un fonds."
        href="/catalogue"
        linkLabel="Tout le catalogue"
      />

      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category, index) => (
          <motion.div
            key={category.slug}
            initial={reduced ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.65, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
            className={index === 0 ? 'lg:col-span-2 lg:row-span-1' : ''}
          >
            <Link
              href={`/catalogue/${category.slug}`}
              className="group relative flex h-full min-h-[13rem] flex-col justify-between
                overflow-hidden rounded-lg border border-ink-600/80 bg-ink-850 p-6
                transition-colors duration-500 hover:border-cloth-500/45 sm:min-h-[15rem]"
            >
              {/* Lueur d'angle qui s'allume au survol. Elle grandit légèrement,
                  ce qui suffit à donner l'impression que la carte s'ouvre. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full
                  bg-cloth-500/0 blur-3xl transition-all duration-700
                  group-hover:scale-125 group-hover:bg-cloth-500/20"
              />

              <div className="relative flex items-start justify-between gap-4">
                <span className="font-mono text-[0.6875rem] tabular-nums text-ivory-500">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <ArrowUpRight
                  size={17}
                  aria-hidden="true"
                  className="shrink-0 text-ivory-500 transition-all duration-400
                    group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cloth-400"
                />
              </div>

              <div className="relative">
                <h3 className="font-serif text-xl text-ivory-50 sm:text-2xl">{category.name}</h3>
                <p className="mt-2 max-w-sm text-[0.8125rem] leading-relaxed text-ivory-400">
                  {category.tagline}
                </p>

                {/* Sur grand écran les sous-rayons ne se lisent qu'au survol :
                    la carte reste calme au repos et récompense l'attention.
                    En dessous, ils sont visibles d'emblée — au toucher, le
                    survol n'existe pas, et une information réservée à un geste
                    impossible est une information perdue. */}
                <p
                  className="mt-3 max-h-12 overflow-hidden text-[0.75rem] text-ivory-500 opacity-100
                    transition-all duration-500 ease-[var(--ease-out-soft)]
                    lg:max-h-0 lg:opacity-0 lg:group-hover:max-h-12 lg:group-hover:opacity-100"
                >
                  {category.children.map((child) => child.name).join(' · ')}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
