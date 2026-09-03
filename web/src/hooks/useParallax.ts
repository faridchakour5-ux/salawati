'use client';

import { useRef } from 'react';
import { useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * Parallaxe liée au défilement.
 *
 * Renvoie une référence à poser sur l'élément conteneur et une valeur animée à
 * brancher sur `style={{ y }}`. L'élément se décale pendant qu'il traverse le
 * cadre, ce qui creuse la profondeur sans qu'aucune image ne bouge vraiment.
 *
 * Le ressort est là pour une raison : lié directement au défilement, le
 * mouvement colle au doigt et devient saccadé sur mobile. Amorti, il retarde
 * d'un souffle — c'est ce décalage qui fait l'effet « cinéma ».
 *
 * @param distance Amplitude du décalage, en pixels. Négatif = monte plus vite
 *                 que la page, ce qui éloigne l'élément.
 */
export function useParallax(distance = 60) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    /* De « le haut de l'élément touche le bas du cadre » à « son bas touche le
       haut du cadre » : la course couvre exactement sa traversée de l'écran. */
    offset: ['start end', 'end start'],
  });

  const raw = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  const smooth = useSpring(raw, { stiffness: 90, damping: 26, mass: 0.4 });

  /* Mouvement réduit : on renvoie une valeur figée plutôt que de retirer le
     style, pour que le composant appelant n'ait pas à traiter deux cas. */
  const still = useTransform(scrollYProgress, () => 0);

  return { ref, y: (reduced ? still : smooth) as MotionValue<number> };
}
