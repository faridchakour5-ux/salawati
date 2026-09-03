'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Clock } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { useParallax } from '@/hooks/useParallax';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Bandeau promotionnel — la rentrée scolaire.
 *
 * Pleine largeur et fond plus sombre : la rupture de registre signale qu'on
 * change de ton, du fonds permanent à l'offre du moment. Une seule offre à la
 * fois — un bandeau qui en empile trois ne fait plus événement.
 */
export function Promo() {
  const reduced = usePrefersReducedMotion();
  const { ref, y } = useParallax(40);

  return (
    <section ref={ref} className="relative overflow-hidden border-y border-ink-700 bg-ink-950">
      {/* Deux traînées obliques, décalées en parallaxe. Elles ne représentent
          rien — elles donnent juste au bandeau une direction. */}
      <motion.div aria-hidden="true" style={{ y }} className="pointer-events-none absolute inset-0">
        <div
          className="absolute -right-40 top-0 h-[130%] w-[70%] opacity-60"
          style={{
            background:
              'linear-gradient(115deg, transparent 40%, rgba(217,119,87,0.14) 60%, transparent 78%)',
          }}
        />
        <div
          className="absolute -left-32 bottom-0 h-[120%] w-[55%] opacity-50"
          style={{
            background:
              'linear-gradient(115deg, transparent 45%, rgba(212,162,127,0.10) 62%, transparent 80%)',
          }}
        />
      </motion.div>

      <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 py-20 sm:px-6 sm:py-28 lg:flex-row lg:items-center lg:justify-between">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-cloth-500/30
            bg-cloth-500/10 px-3 py-1 text-[0.6875rem] uppercase tracking-[0.16em] text-cloth-300">
            <Clock size={12} aria-hidden="true" />
            Jusqu&apos;au 30 septembre
          </p>

          <h2 className="mt-6 font-serif text-[2rem] leading-[1.13] tracking-[-0.02em] text-ivory-50 sm:text-5xl">
            La liste de rentrée,
            <br />
            préparée pendant que
            <br />
            vous faites autre chose.
          </h2>

          <p className="mt-6 max-w-lg text-[0.9375rem] leading-relaxed text-ivory-400">
            Déposez la liste de l&apos;école, nous rassemblons tout. Prêt en une heure,
            vérifié article par article, et vous ne payez que ce que vous emportez.
          </p>
        </motion.div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col"
        >
          <ButtonLink href="/catalogue/fournitures-scolaires" size="lg" glow>
            Déposer une liste
            <ArrowRight size={16} aria-hidden="true" />
          </ButtonLink>
          <ButtonLink href="/catalogue/fournitures-scolaires" size="lg" variant="outline">
            Voir les packs
          </ButtonLink>
        </motion.div>
      </div>
    </section>
  );
}
