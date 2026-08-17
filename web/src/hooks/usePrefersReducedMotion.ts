'use client';

import { useEffect, useState } from 'react';

/**
 * Renvoie `true` quand le système demande de limiter les animations.
 *
 * Le CSS gère déjà les transitions (voir `globals.css`), mais la scène 3D et
 * les animations Framer Motion sont pilotées en JavaScript : elles ont besoin
 * de connaître la préférence pour se figer plutôt que de tourner en boucle.
 */
export function usePrefersReducedMotion(): boolean {
  /* On part de `false` pour que le rendu serveur et le premier rendu client
     concordent — sinon React signale une divergence d'hydratation. */
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);

    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
