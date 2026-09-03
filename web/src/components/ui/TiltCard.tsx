'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Carte qui s'incline légèrement vers le pointeur.
 *
 * Trois règles tiennent cet effet du bon côté de l'élégance :
 *
 * 1. **Peu d'amplitude.** Six degrés au maximum. Au-delà, la carte se tord et
 *    le texte devient pénible à lire.
 * 2. **Un ressort, pas un suivi direct.** Collée au pointeur, la carte tremble ;
 *    amortie, elle « pèse » quelque chose.
 * 3. **Rien au toucher.** Sur un écran tactile il n'y a pas de survol : le
 *    premier appui déclencherait l'inclinaison au lieu d'ouvrir le lien.
 */
export function TiltCard({
  children,
  className = '',
  intensity = 6,
}: {
  children: ReactNode;
  className?: string;
  /** Inclinaison maximale, en degrés. */
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  /* Position du pointeur dans la carte, de -0,5 à 0,5 sur chaque axe. */
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  /* Position en pourcentage, pour placer le reflet. */
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);

  const spring = { stiffness: 220, damping: 22, mass: 0.5 };
  const rotateX = useSpring(useMotionValue(0), spring);
  const rotateY = useSpring(useMotionValue(0), spring);

  const glare = useMotionTemplate`radial-gradient(340px circle at ${gx}% ${gy}%, rgba(217,119,87,0.16), transparent 65%)`;

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    px.set(x - 0.5);
    py.set(y - 0.5);
    gx.set(x * 100);
    gy.set(y * 100);

    /* L'axe est croisé : bouger horizontalement fait tourner autour de Y. */
    rotateY.set((x - 0.5) * intensity * 2);
    rotateX.set(-(y - 0.5) * intensity * 2);
  }

  function reset() {
    rotateX.set(0);
    rotateY.set(0);
    gx.set(50);
    gy.set(50);
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      whileHover={reduced ? undefined : { y: -6 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className={`group relative [transform-style:preserve-3d] ${className}`}
    >
      {children}

      {/* Reflet qui suit le pointeur. Posé au-dessus mais transparent aux
          clics, sinon il avalerait les liens de la carte. */}
      <motion.span
        aria-hidden="true"
        style={{ background: glare }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0
          transition-opacity duration-500 group-hover:opacity-100"
      />
    </motion.div>
  );
}
