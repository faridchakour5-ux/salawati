'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ChevronDown, Menu, Search, Truck, User, X } from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog';
import { Logo } from '@/components/ui/Logo';
import { MegaMenu } from '@/components/layout/MegaMenu';
import { SearchBar } from '@/components/layout/SearchBar';
import { CartButton } from '@/components/layout/CartButton';

/**
 * Header fixe en glassmorphism.
 *
 * Deux états : posé sur le hero (très transparent, bandeau d'annonce visible)
 * et « décollé » dès qu'on descend (plus opaque, plus compact, ombre douce).
 * Le passage de l'un à l'autre est une transition CSS, pas un remontage de
 * composant — c'est ce qui le rend fluide.
 */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (value) => setScrolled(value > 24));

  /* Quand le tiroir est ouvert, la page derrière ne doit pas défiler. */
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  return (
    <>
      {/* Lien d'évitement : premier arrêt de tabulation de la page. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200]
          focus:rounded-full focus:bg-crail-500 focus:px-5 focus:py-2.5 focus:text-sm
          focus:font-medium focus:text-ink-950"
      >
        Aller au contenu
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-[var(--ease-out-soft)]
          ${scrolled ? 'glass shadow-[var(--shadow-soft)]' : 'border-b border-transparent bg-transparent'}`}
      >
        {/* Bandeau d'annonce — se replie dès qu'on commence à lire la page. */}
        <div
          className={`overflow-hidden border-b border-ink-600/40 bg-ink-950/40
            transition-all duration-500 ease-[var(--ease-out-soft)]
            ${scrolled ? 'max-h-0 opacity-0' : 'max-h-10 opacity-100'}`}
        >
          <p className="flex items-center justify-center gap-2 px-4 py-2 text-center text-[0.6875rem]
            tracking-[0.08em] text-ivory-300">
            <Truck size={13} aria-hidden="true" className="text-crail-400" />
            Livraison offerte dès 300 DH · Retrait en une heure à Casablanca
          </p>
        </div>

        <div
          className={`mx-auto flex max-w-7xl items-center gap-4 px-4 transition-all duration-500
            ease-[var(--ease-out-soft)] sm:px-6 ${scrolled ? 'h-16' : 'h-[4.5rem]'}`}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Ouvrir le menu"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ivory-200
              transition-colors hover:bg-ink-800/70 hover:text-ivory-50 lg:hidden"
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <Logo />

          <div className="flex-1" />

          <MegaMenu />

          <div className="flex-1" />

          {/* Recherche : champ inline à partir du grand écran, icône avant. */}
          <div className="hidden w-full max-w-xs xl:block">
            <SearchBar />
          </div>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((open) => !open)}
            aria-label="Rechercher"
            aria-expanded={mobileSearchOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ivory-200
              transition-colors hover:bg-ink-800/70 hover:text-ivory-50 xl:hidden"
          >
            <Search size={19} aria-hidden="true" />
          </button>

          <Link
            href="/compte"
            aria-label="Mon compte"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ivory-200
              transition-colors hover:bg-ink-800/70 hover:text-ivory-50"
          >
            <User size={19} aria-hidden="true" />
          </Link>

          <CartButton />
        </div>

        {/* Champ de recherche déplié sous la barre, sur mobile et tablette. */}
        <AnimatePresence>
          {mobileSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-visible border-t border-ink-600/50 bg-ink-900/70 xl:hidden"
            >
              <div className="px-4 py-3 sm:px-6">
                <SearchBar compact />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Tiroir mobile                                                       */
/* ------------------------------------------------------------------ */

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-ink-950/70 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 left-0 z-[70] flex w-[88%] max-w-sm flex-col
              border-r border-ink-600/70 bg-ink-900 lg:hidden"
          >
            <div className="flex h-[4.5rem] shrink-0 items-center justify-between border-b border-ink-600/70 px-5">
              <Logo />
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer le menu"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ivory-200
                  transition-colors hover:bg-ink-800 hover:text-ivory-50"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Rayons" className="flex-1 overflow-y-auto px-3 py-4">
              {CATEGORIES.map((category) => {
                const isExpanded = expanded === category.slug;
                return (
                  <div key={category.slug} className="border-b border-ink-800 last:border-0">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpanded(isExpanded ? null : category.slug)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-4 text-left"
                    >
                      <span className="font-serif text-base text-ivory-50">{category.name}</span>
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className={`shrink-0 text-ivory-400 transition-transform duration-300
                          ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.ul
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden pb-2"
                        >
                          {category.children.map((child) => (
                            <li key={child.slug}>
                              <Link
                                href={`/catalogue/${category.slug}/${child.slug}`}
                                onClick={onClose}
                                className="block rounded-sm px-3 py-3 text-sm text-ivory-300
                                  transition-colors hover:bg-ink-800 hover:text-ivory-50"
                              >
                                {child.name}
                              </Link>
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </nav>

            <div className="shrink-0 border-t border-ink-600/70 p-5">
              <Link
                href="/compte"
                onClick={onClose}
                className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-ivory-200
                  transition-colors hover:bg-ink-800"
              >
                <User size={18} aria-hidden="true" className="text-crail-400" />
                Mon compte
              </Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
