'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog';

/**
 * Méga-menu du header (bureau).
 *
 * Il s'ouvre au survol **et** au clavier : chaque entrée est un vrai bouton
 * avec `aria-expanded`, Échap referme, et le panneau reste ouvert tant que le
 * focus est dedans. Un menu qui ne s'ouvre qu'au survol est inaccessible à
 * qui navigue à la tabulation.
 */
export function MegaMenu() {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openSlug) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenSlug(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openSlug]);

  function open(slug: string) {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenSlug(slug);
  }

  function scheduleClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenSlug(null), 160);
  }

  const active = CATEGORIES.find((category) => category.slug === openSlug) ?? null;

  return (
    <div
      ref={rootRef}
      className="hidden lg:block"
      onMouseLeave={scheduleClose}
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node)) setOpenSlug(null);
      }}
    >
      <nav aria-label="Rayons">
        <ul className="flex items-center gap-1">
          {CATEGORIES.map((category) => {
            const isOpen = openSlug === category.slug;
            return (
              <li key={category.slug}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onMouseEnter={() => open(category.slug)}
                  onFocus={() => open(category.slug)}
                  onClick={() => setOpenSlug(isOpen ? null : category.slug)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.8125rem]
                    transition-colors duration-300
                    ${isOpen ? 'bg-ink-800/80 text-ivory-50' : 'text-ivory-300 hover:text-ivory-50'}`}
                >
                  {category.name}
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <AnimatePresence>
        {active && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => open(active.slug)}
            className="absolute inset-x-0 top-full z-40 px-6"
          >
            <div className="glass-panel mx-auto mt-2 max-w-6xl overflow-hidden rounded-xl shadow-[var(--shadow-lift)]">
              <div className="grid gap-8 p-8 md:grid-cols-[1.6fr_1fr]">
                <div>
                  <p className="text-[0.6875rem] uppercase tracking-[0.18em] text-crail-400">
                    {active.name}
                  </p>
                  <p className="mt-1.5 font-serif text-lg text-ivory-100">{active.tagline}</p>

                  <ul className="mt-6 grid grid-cols-2 gap-x-8 gap-y-1">
                    {active.children.map((child) => (
                      <li key={child.slug}>
                        <Link
                          href={`/catalogue/${active.slug}/${child.slug}`}
                          onClick={() => setOpenSlug(null)}
                          className="group flex items-center justify-between rounded-sm px-3 py-2.5
                            text-sm text-ivory-300 transition-colors duration-300
                            hover:bg-ink-700/60 hover:text-ivory-50"
                        >
                          {child.name}
                          <ArrowRight
                            size={14}
                            aria-hidden="true"
                            className="-translate-x-1 opacity-0 transition-all duration-300
                              group-hover:translate-x-0 group-hover:opacity-100"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={`/catalogue/${active.slug}`}
                    onClick={() => setOpenSlug(null)}
                    className="mt-5 inline-flex items-center gap-2 px-3 text-[0.8125rem]
                      text-crail-400 transition-colors hover:text-crail-300"
                  >
                    Tout voir dans {active.name}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>

                {/* Encart éditorial — ce qui distingue un méga-menu d'une simple
                    liste de liens : on y met une intention, pas un lien de plus. */}
                <Link
                  href={`/catalogue/${active.slug}`}
                  onClick={() => setOpenSlug(null)}
                  className="group relative flex flex-col justify-end overflow-hidden rounded-lg
                    border border-ink-600/80 bg-gradient-to-br from-ink-800 to-ink-900 p-6"
                >
                  <div
                    aria-hidden="true"
                    className="absolute -right-16 -top-16 h-48 w-48 rounded-full
                      bg-crail-500/12 blur-3xl transition-all duration-700
                      group-hover:bg-crail-500/20"
                  />
                  <p className="relative text-[0.6875rem] uppercase tracking-[0.18em] text-kraft">
                    Sélection de la maison
                  </p>
                  <p className="relative mt-2 font-serif text-xl leading-snug text-ivory-50">
                    Ce que nos libraires gardent près de la caisse.
                  </p>
                  <span className="relative mt-4 inline-flex items-center gap-2 text-[0.8125rem] text-crail-400">
                    Découvrir
                    <ArrowRight
                      size={14}
                      aria-hidden="true"
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
