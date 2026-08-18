/**
 * Remplaçant de `next/link` pour la page autonome.
 *
 * La version publiée n'a pas de routeur : elle tient dans un fichier. Les
 * liens restent de vraies balises `<a>` — cliquables, focalisables, lisibles
 * par un lecteur d'écran — mais ils ne naviguent nulle part.
 */
import type { AnchorHTMLAttributes, ReactNode } from 'react';

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  children: ReactNode;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
}

export default function Link({ href, children, prefetch, replace, scroll, ...rest }: LinkProps) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
