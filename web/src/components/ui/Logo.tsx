'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Logo Salawati.
 *
 * La micro-animation d'entrée se joue une fois au chargement : le trait du
 * livre se dessine, puis le mot apparaît lettre par lettre. C'est court
 * (moins d'une seconde au total) — une animation de logo qui se remarque est
 * une animation ratée.
 */
export function Logo({ className = '' }: { className?: string }) {
  const reduced = usePrefersReducedMotion();
  const word = 'SALAWATI';

  return (
    <Link
      href="/"
      aria-label="Salawati — retour à l'accueil"
      className={`group flex items-center gap-2.5 ${className}`}
    >
      <motion.svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-crail-500 transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-110"
      >
        {/* Un livre ouvert : deux pages qui se rejoignent sur une reliure. */}
        <motion.path
          d="M16 9.2C13.4 7 10.3 6.2 6.5 6.6a1 1 0 0 0-.9 1v15.2a1 1 0 0 0 1.1 1c3.4-.4 6.2.3 8.5 2.2a1.2 1.2 0 0 0 1.6 0c2.3-1.9 5.1-2.6 8.5-2.2a1 1 0 0 0 1.1-1V7.6a1 1 0 0 0-.9-1c-3.8-.4-6.9.4-9.5 2.6Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          initial={reduced ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M16 9.2V26"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </motion.svg>

      <span className="flex font-serif text-[1.0625rem] font-semibold tracking-[0.22em] text-ivory-50">
        {word.split('').map((letter, index) => (
          <motion.span
            key={`${letter}-${index}`}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 + index * 0.035, ease: [0.22, 1, 0.36, 1] }}
          >
            {letter}
          </motion.span>
        ))}
      </span>
    </Link>
  );
}
