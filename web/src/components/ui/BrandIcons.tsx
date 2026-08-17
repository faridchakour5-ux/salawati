import type { SVGProps } from 'react';

/**
 * Marques des réseaux sociaux.
 *
 * Lucide (la bibliothèque d'icônes du site) ne fournit plus de logos de
 * marque depuis sa version 1 — un logo n'est pas une icône d'interface et
 * appartient à son propriétaire. On les redessine donc ici, sur la même
 * grille 24 × 24 et avec le même trait de 2 px, pour qu'ils restent visuellement
 * cohérents avec le reste des icônes.
 */

type IconProps = Omit<SVGProps<SVGSVGElement>, 'size'> & { size?: number };

function Frame({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function InstagramIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </Frame>
  );
}

export function FacebookIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </Frame>
  );
}

export function YoutubeIcon(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17Z" />
      <path d="m10 15 5-3-5-3z" />
    </Frame>
  );
}
