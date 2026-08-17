'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { cartCount, cartSubtotal, useCart } from '@/store/cart';
import { formatMoney, pluralise } from '@/lib/format';
import { ButtonLink } from '@/components/ui/Button';

/**
 * Icône du panier : badge animé + mini-aperçu.
 *
 * L'aperçu s'ouvre au survol sur les pointeurs précis (souris) et au clic
 * partout ailleurs — sur un écran tactile, « survoler » n'existe pas, et un
 * menu qui s'ouvre au premier effleurement rend le bouton inutilisable.
 */
export function CartButton() {
  const lines = useCart((state) => state.lines);
  const lastAdded = useCart((state) => state.lastAdded);
  const clearLastAdded = useCart((state) => state.clearLastAdded);
  const remove = useCart((state) => state.remove);

  const [open, setOpen] = useState(false);
  /* Le panier vient du localStorage : tant que l'hydratation n'a pas eu lieu,
     on affiche l'état vide du serveur pour éviter une divergence React. */
  const [mounted, setMounted] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setMounted(true), []);

  /* Le rebond du badge dure le temps de l'animation, puis on remet le
     marqueur à zéro pour qu'un réajout du même article rejoue l'effet. */
  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(clearLastAdded, 700);
    return () => clearTimeout(timer);
  }, [lastAdded, clearLastAdded]);

  const count = mounted ? cartCount(lines) : 0;
  const subtotal = cartSubtotal(lines);

  function onEnter() {
    if (!window.matchMedia('(hover: hover)').matches) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function onLeave() {
    if (!window.matchMedia('(hover: hover)').matches) return;
    /* Petit délai : sans lui, traverser l'espace entre le bouton et le
       panneau referme l'aperçu au milieu du geste. */
    closeTimer.current = setTimeout(() => setOpen(false), 180);
  }

  return (
    <div className="relative" onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <Link
        href="/panier"
        aria-label={`Panier, ${count} ${pluralise(count || 1, 'article')}`}
        onClick={(event) => {
          /* Sur tactile, le premier appui ouvre l'aperçu ; le second suit le lien. */
          if (!window.matchMedia('(hover: hover)').matches && !open && count > 0) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-full
          text-ivory-200 transition-colors duration-300 hover:bg-ink-800/70 hover:text-ivory-50"
      >
        <ShoppingBag size={19} aria-hidden="true" />

        <AnimatePresence>
          {count > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0, opacity: 0 }}
              animate={
                lastAdded
                  ? { scale: [1, 1.45, 1], opacity: 1 }
                  : { scale: 1, opacity: 1 }
              }
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: lastAdded ? 0.55 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute -right-0.5 -top-0.5 flex h-[1.125rem] min-w-[1.125rem]
                items-center justify-center rounded-full bg-crail-500 px-1
                text-[0.625rem] font-semibold tabular-nums text-ink-950"
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[22rem]
              origin-top-right rounded-lg p-4 shadow-[var(--shadow-lift)]"
          >
            <p className="mb-3 font-serif text-base text-ivory-50">
              {count > 0 ? `Votre panier · ${count} ${pluralise(count, 'article')}` : 'Votre panier'}
            </p>

            {count === 0 ? (
              <p className="py-6 text-center text-sm text-ivory-400">
                Il est encore vide. Le catalogue vous attend.
              </p>
            ) : (
              <>
                <ul className="max-h-64 space-y-1 overflow-y-auto">
                  {lines.map((line) => (
                    <li
                      key={line.productId}
                      className="flex items-start gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-ink-700/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ivory-100">{line.name}</p>
                        <p className="text-xs text-ivory-500">
                          {line.quantity} × {formatMoney(line.unitPrice)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm tabular-nums text-ivory-200">
                        {formatMoney(line.unitPrice * line.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(line.productId)}
                        aria-label={`Retirer ${line.name} du panier`}
                        className="shrink-0 rounded-full p-1 text-ivory-500 transition-colors hover:text-crail-400"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-baseline justify-between border-t border-ink-600/70 pt-3">
                  <span className="text-sm text-ivory-300">Sous-total</span>
                  <span className="font-serif text-lg tabular-nums text-ivory-50">
                    {formatMoney(subtotal)}
                  </span>
                </div>

                <ButtonLink href="/panier" size="md" glow className="mt-3 w-full">
                  Voir le panier
                </ButtonLink>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
