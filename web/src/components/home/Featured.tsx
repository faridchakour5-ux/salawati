'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, Plus, Star } from 'lucide-react';
import { PRODUCTS } from '@/lib/catalog';
import { formatMoney } from '@/lib/format';
import { useCart } from '@/store/cart';
import { ProductCover } from '@/components/ui/ProductCover';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { TiltCard } from '@/components/ui/TiltCard';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/** Une sélection courte : huit articles se parcourent, vingt se subissent. */
const SELECTION = PRODUCTS.filter((product) =>
  ['prd-003', 'prd-008', 'prd-006', 'prd-004', 'prd-009', 'prd-011', 'prd-001', 'prd-010'].includes(
    product.id,
  ),
);

export function Featured() {
  const reduced = usePrefersReducedMotion();

  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-6 sm:py-32">
      <SectionHeading
        eyebrow="Choisis par nos libraires"
        title="Ce qui sort le plus, et ce qu'on aurait choisi quand même."
        lede="Huit articles qui tournent en magasin comme en ligne. Aucun n'est là parce qu'une marque a payé pour."
        href="/catalogue"
        linkLabel="Voir les 4 200 références"
      />

      <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {SELECTION.map((product, index) => (
          <motion.div
            key={product.id}
            initial={reduced ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}
          >
            <ProductCard product={product} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function ProductCard({ product }: { product: (typeof PRODUCTS)[number] }) {
  const add = useCart((state) => state.add);
  const inCart = useCart((state) => state.lines.some((line) => line.productId === product.id));

  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : null;

  return (
    <TiltCard className="h-full rounded-lg">
      <article
        className="flex h-full flex-col overflow-hidden rounded-lg border border-ink-600/80
          bg-ink-850 transition-colors duration-500 hover:border-ink-500"
      >
        <Link href={`/produit/${product.slug}`} className="relative block">
          <ProductCover product={product} />

          {discount && (
            <span
              /* Grenat, pas l'orange de la marque : une étiquette de promotion
                 ne doit pas crier aussi fort qu'un bouton d'achat. */
              className="absolute right-2.5 top-2.5 rounded-full bg-garnet-500 px-2 py-0.5
                text-[0.625rem] font-semibold tabular-nums text-ivory-50"
            >
              −{discount}%
            </span>
          )}
          {!product.inStock && (
            <span
              className="absolute inset-x-0 bottom-0 bg-ink-950/80 py-1.5 text-center
                text-[0.6875rem] tracking-wide text-ivory-300 backdrop-blur-sm"
            >
              Bientôt de retour
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          {/* Le titre est imprimé sur la couverture, comme sur un vrai livre :
              le répéter juste en dessous double le texte sans rien apprendre.
              Il reste dans le document pour la structure et les lecteurs
              d'écran, qui n'ont pas la couverture sous les yeux. */}
          <h3 className="sr-only">{product.name}</h3>
          <p className="truncate text-[0.8125rem] text-ivory-100 sm:text-sm">{product.brand}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-ivory-400">
            <span className="flex items-center gap-1.5">
              <Star size={11} aria-hidden="true" className="fill-kraft text-kraft" />
              <span className="tabular-nums">{product.rating.toFixed(1)}</span>
              <span className="text-ivory-500">({product.reviewCount})</span>
            </span>

            {product.inStock && (
              <span className="flex items-center gap-1.5 text-sage-400">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sage-400" />
                En stock
              </span>
            )}
          </div>

          <div className="mt-auto flex items-end justify-between gap-2 pt-4">
            <div className="min-w-0">
              {product.compareAtPrice && (
                <p className="text-[0.6875rem] tabular-nums text-garnet-400/70 line-through">
                  {formatMoney(product.compareAtPrice)}
                </p>
              )}
              <p className="font-serif text-base tabular-nums text-ivory-50">
                {formatMoney(product.price)}
              </p>
            </div>

            {/* Le bouton d'ajout ne se montre qu'au survol sur grand écran, et
                reste visible au toucher — où le survol n'existe pas. */}
            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => add(product)}
              aria-label={`Ajouter ${product.name} au panier`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border
                border-ink-500 text-ivory-200 transition-all duration-400
                hover:border-cloth-500 hover:bg-cloth-500 hover:text-ink-950
                disabled:pointer-events-none disabled:opacity-40
                sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              {inCart ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Plus size={15} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </article>
    </TiltCard>
  );
}
