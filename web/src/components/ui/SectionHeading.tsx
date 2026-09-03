'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '@/components/ui/Reveal';

/**
 * En-tête de section.
 *
 * Le même bloc pour toutes les rangées de la page d'accueil : un surtitre
 * discret, un titre en serif, une phrase, et un lien optionnel poussé à droite.
 * Réutiliser la même structure est ce qui donne au défilement son rythme —
 * l'œil sait à chaque fois où trouver l'information.
 */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Reveal>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="text-[0.6875rem] uppercase tracking-[0.2em] text-cloth-400">{eyebrow}</p>
          <h2 className="mt-3 font-serif text-3xl leading-[1.15] tracking-[-0.015em] text-ivory-50 sm:text-[2.6rem]">
            {title}
          </h2>
          {lede && (
            <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-ivory-400">{lede}</p>
          )}
        </div>

        {href && linkLabel && (
          <Link
            href={href}
            className="group inline-flex shrink-0 items-center gap-2 border-b border-ink-500 pb-1
              text-[0.8125rem] text-ivory-200 transition-colors duration-300
              hover:border-cloth-500 hover:text-cloth-400"
          >
            {linkLabel}
            <ArrowRight
              size={14}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        )}
      </div>
    </Reveal>
  );
}
