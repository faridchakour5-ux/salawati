'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, CornerDownLeft, X } from 'lucide-react';
import { searchProducts, suggestedCategories } from '@/lib/catalog';
import { formatMoney } from '@/lib/format';

/**
 * Recherche avec autocomplétion.
 *
 * Le clavier compte autant que la souris : flèches haut/bas pour parcourir,
 * Entrée pour valider, Échap pour fermer. Le champ porte les attributs ARIA
 * du motif « combobox » pour que les lecteurs d'écran annoncent le nombre de
 * résultats et l'élément actif.
 */
export function SearchBar({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const products = useMemo(() => searchProducts(query), [query]);
  const categories = useMemo(() => suggestedCategories(query), [query]);

  /* Une seule liste à plat pour la navigation clavier : les catégories
     d'abord, les produits ensuite, dans l'ordre où elles sont affichées. */
  const flat = useMemo(
    () => [
      ...categories.map((c) => ({ href: `/catalogue/${c.slug}`, label: c.name })),
      ...products.map((p) => ({ href: `/produit/${p.slug}`, label: p.name })),
    ],
    [categories, products],
  );

  const hasResults = flat.length > 0;

  /* Fermeture au clic extérieur. */
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => setActiveIndex(-1), [query]);

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!hasResults) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % flat.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? flat.length - 1 : index - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      window.location.href = flat[activeIndex].href;
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex items-center gap-2.5 rounded-full border border-ink-600/80 bg-ink-850/60
          px-4 transition-colors duration-300 focus-within:border-cloth-500/60
          focus-within:bg-ink-800/80 ${compact ? 'h-11' : 'h-10'}`}
      >
        <Search size={16} className="shrink-0 text-ivory-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Rechercher un livre, un stylo, une marque…"
          aria-label="Rechercher dans le catalogue"
          role="combobox"
          aria-expanded={open && hasResults}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined}
          className="w-full bg-transparent text-sm text-ivory-100 placeholder:text-ivory-500
            outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Effacer la recherche"
            className="shrink-0 rounded-full p-1 text-ivory-400 transition-colors hover:text-ivory-100"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && hasResults && (
          <motion.div
            id={listId}
            role="listbox"
            aria-label="Suggestions de recherche"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50
              overflow-hidden rounded-lg shadow-[var(--shadow-lift)]"
          >
            {categories.length > 0 && (
              <div className="border-b border-ink-600/70 p-2">
                <p className="px-3 py-1.5 text-[0.6875rem] uppercase tracking-[0.16em] text-ivory-500">
                  Rayons
                </p>
                {categories.map((category, index) => (
                  <Option
                    key={category.slug}
                    id={`${listId}-option-${index}`}
                    href={`/catalogue/${category.slug}`}
                    active={activeIndex === index}
                    onSelect={() => setOpen(false)}
                  >
                    <span className="text-sm text-ivory-100">{category.name}</span>
                    <span className="text-xs text-ivory-500">{category.tagline}</span>
                  </Option>
                ))}
              </div>
            )}

            {products.length > 0 && (
              <div className="p-2">
                <p className="px-3 py-1.5 text-[0.6875rem] uppercase tracking-[0.16em] text-ivory-500">
                  Articles
                </p>
                {products.map((product, index) => {
                  const flatIndex = categories.length + index;
                  return (
                    <Option
                      key={product.id}
                      id={`${listId}-option-${flatIndex}`}
                      href={`/produit/${product.slug}`}
                      active={activeIndex === flatIndex}
                      onSelect={() => setOpen(false)}
                    >
                      <span className="flex items-baseline justify-between gap-4">
                        <span className="truncate text-sm text-ivory-100">{product.name}</span>
                        <span className="shrink-0 text-sm tabular-nums text-cloth-400">
                          {formatMoney(product.price)}
                        </span>
                      </span>
                      <span className="text-xs text-ivory-500">{product.brand}</span>
                    </Option>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2 border-t border-ink-600/70 px-4 py-2.5 text-[0.6875rem] text-ivory-500">
              <CornerDownLeft size={12} aria-hidden="true" />
              Entrée pour ouvrir · flèches pour parcourir
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Option({
  id,
  href,
  active,
  onSelect,
  children,
}: {
  id: string;
  href: string;
  active: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      id={id}
      role="option"
      aria-selected={active}
      href={href}
      onClick={onSelect}
      className={`flex flex-col gap-0.5 rounded-sm px-3 py-2 transition-colors duration-200
        ${active ? 'bg-cloth-500/12' : 'hover:bg-ink-700/70'}`}
    >
      {children}
    </Link>
  );
}
