'use client';

import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface CommonProps {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  /** Lueur chaude au survol — réservée à l'action principale de la page. */
  glow?: boolean;
  className?: string;
}

const BASE =
  'relative inline-flex items-center justify-center gap-2 rounded-full font-medium ' +
  'transition-all duration-400 ease-[var(--ease-out-soft)] ' +
  'disabled:pointer-events-none disabled:opacity-50 select-none';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-cloth-500 text-ink-950 hover:bg-cloth-400 ' +
    'shadow-[0_2px_10px_-2px_rgba(217,119,87,0.5)] hover:-translate-y-0.5',
  outline:
    'border border-ink-500 text-ivory-100 hover:border-cloth-500/70 hover:text-cloth-300 ' +
    'bg-ink-850/40 hover:bg-ink-800/60',
  ghost: 'text-ivory-300 hover:text-ivory-50 hover:bg-ink-800/70',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-4 text-[0.8125rem]',
  md: 'h-11 px-6 text-sm',
  lg: 'h-14 px-8 text-[0.9375rem]',
};

function classesFor({ variant = 'primary', size = 'md', glow = false, className = '' }: CommonProps) {
  /* La lueur est un halo flou posé derrière le bouton via un pseudo-élément :
     aucune ombre dure, et elle ne participe pas au flux de la mise en page. */
  const glowClasses = glow
    ? 'before:absolute before:inset-0 before:-z-10 before:rounded-full ' +
      'before:bg-cloth-500/45 before:blur-xl before:opacity-0 ' +
      'before:transition-opacity before:duration-500 hover:before:opacity-100'
    : '';

  return [BASE, VARIANTS[variant], SIZES[size], glowClasses, className].filter(Boolean).join(' ');
}

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ children, variant, size, glow, className, ...rest }: ButtonProps) {
  return (
    <button className={classesFor({ children, variant, size, glow, className })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  children,
  variant,
  size,
  glow,
  className,
  ...rest
}: CommonProps & { href: string } & Omit<React.ComponentProps<typeof Link>, 'href' | 'className'>) {
  return (
    <Link href={href} className={classesFor({ children, variant, size, glow, className })} {...rest}>
      {children}
    </Link>
  );
}
