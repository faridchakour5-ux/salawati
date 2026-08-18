/**
 * Remplaçant de `next/dynamic` pour la page autonome.
 *
 * Même contrat côté composant — un rendu de repli pendant le chargement, puis
 * le vrai composant — sauf que le module est déjà dans le paquet : la promesse
 * se résout au premier rendu. On garde le passage par `useEffect` pour que la
 * scène 3D ne parte jamais avant que le DOM existe.
 */
import { useEffect, useState, type ComponentType } from 'react';

interface Options {
  ssr?: boolean;
  loading?: ComponentType;
}

export default function dynamic<P extends object>(
  loader: () => Promise<{ default: ComponentType<P> }>,
  options: Options = {},
): ComponentType<P> {
  const Loading = options.loading;

  return function Dynamic(props: P) {
    const [Loaded, setLoaded] = useState<ComponentType<P> | null>(null);

    useEffect(() => {
      let active = true;
      loader().then((module) => {
        if (active) setLoaded(() => module.default);
      });
      return () => {
        active = false;
      };
    }, []);

    if (Loaded) return <Loaded {...props} />;
    return Loading ? <Loading /> : null;
  };
}
