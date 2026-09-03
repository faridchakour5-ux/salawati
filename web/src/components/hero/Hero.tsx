'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { ArrowRight, MoveDown, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Hero de la page d'accueil.
 *
 * La scène 3D est chargée séparément (`dynamic` + `ssr: false`) : three.js pèse
 * plusieurs centaines de kilo-octets et n'a aucun sens à rendre côté serveur,
 * qui n'a pas de WebGL. Le texte, lui, est dans le HTML initial — la page reste
 * lisible et indexable même si la 3D n'arrive jamais.
 */
const HeroScene = dynamic(() => import('@/components/hero/HeroScene'), {
  ssr: false,
  loading: () => <SceneFallback />,
});

const TITLE_LINES = [
  ['Le', 'papier', 'mérite'],
  ['une', 'belle', 'vitrine.'],
];

export function Hero() {
  const reduced = usePrefersReducedMotion();

  return (
    <section
      id="contenu"
      className="relative flex min-h-[100svh] items-center overflow-hidden pt-28 pb-20 sm:pt-32"
    >
      {/* Halo de fond — un dégradé radial très large qui éclaire le centre de
          la composition sans jamais former de bord net. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(60% 55% at 62% 42%, rgba(217,119,87,0.16) 0%, rgba(217,119,87,0.05) 38%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64
          bg-gradient-to-b from-transparent to-ink-950"
      />

      {/* La scène occupe tout le bloc et passe derrière le texte. Sur mobile
          elle est décalée vers le bas pour ne pas passer sous l'accroche. */}
      <div className="absolute inset-0 -z-[5] translate-y-[22%] sm:translate-y-0 lg:left-[34%]">
        <HeroScene />
      </div>

      <div className="mx-auto w-full max-w-7xl px-5 sm:px-6">
        <div className="max-w-2xl">
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink-600/80
              bg-ink-850/60 px-3.5 py-1.5 text-[0.6875rem] uppercase tracking-[0.16em] text-ivory-300
              backdrop-blur-sm"
          >
            <Sparkles size={12} aria-hidden="true" className="text-cloth-400" />
            Librairie &amp; papeterie · Casablanca
          </motion.p>

          <h1 className="font-serif text-[2.6rem] leading-[1.06] tracking-[-0.02em] sm:text-6xl lg:text-7xl">
            {TITLE_LINES.map((line, lineIndex) => (
              <span key={lineIndex} className="block overflow-hidden">
                {line.map((word, wordIndex) => {
                  /* L'index global sert de décalage : les mots arrivent l'un
                     après l'autre, de gauche à droite, ligne après ligne. */
                  const order = lineIndex * 3 + wordIndex;
                  const isAccent = word === 'vitrine.';
                  return (
                    <motion.span
                      key={word + wordIndex}
                      initial={reduced ? false : { y: '110%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{
                        duration: 0.9,
                        delay: 0.15 + order * 0.075,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`mr-[0.28em] inline-block ${
                        isAccent ? 'italic text-cloth-500' : 'text-gradient'
                      }`}
                    >
                      {word}
                    </motion.span>
                  );
                })}
              </span>
            ))}
          </h1>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 max-w-lg text-[0.9375rem] leading-relaxed text-ivory-300 sm:text-base"
          >
            Des livres choisis un par un, des cahiers qu&apos;on a envie d&apos;ouvrir et des stylos
            qui tiennent dans la main. Salawati sélectionne depuis 1998 ce qui se garde,
            pas ce qui se solde.
          </motion.p>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.82, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <ButtonLink href="/catalogue" size="lg" glow className="w-full sm:w-auto">
              Explorer le catalogue
              <ArrowRight size={16} aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/a-propos" size="lg" variant="outline" className="w-full sm:w-auto">
              Notre histoire
            </ButtonLink>
          </motion.div>

          <motion.ul
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.05 }}
            className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-[0.75rem] text-ivory-400"
          >
            <li className="flex items-center gap-2">
              <PackageCheck size={14} aria-hidden="true" className="text-cloth-400" />
              Retrait en une heure
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck size={14} aria-hidden="true" className="text-cloth-400" />
              Paiement sécurisé
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-cloth-400">
                ·
              </span>
              4 200 références en stock
            </li>
          </motion.ul>
        </div>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.4 }}
        aria-hidden="true"
        className="absolute inset-x-0 bottom-7 flex justify-center"
      >
        <motion.span
          animate={reduced ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="flex items-center gap-2 text-[0.6875rem] uppercase tracking-[0.2em] text-ivory-500"
        >
          <MoveDown size={12} />
          Faire défiler
        </motion.span>
      </motion.div>
    </section>
  );
}

/**
 * Ce qu'on affiche pendant le chargement de three.js — et ce qui reste si
 * WebGL n'est pas disponible : une lueur, pas un carré vide.
 */
function SceneFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="h-56 w-56 animate-pulse rounded-full bg-cloth-500/10 blur-3xl sm:h-80 sm:w-80" />
    </div>
  );
}
