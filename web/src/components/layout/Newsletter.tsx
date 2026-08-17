'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';

/**
 * Bloc d'inscription à la lettre d'information.
 *
 * Pour l'instant l'envoi est simulé : il n'y a pas encore de backend. Le
 * composant est écrit pour que le branchement se limite à remplacer le corps
 * de `onSubmit` — la validation, les états et les messages sont déjà là.
 */
export function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.includes('@')) {
      setStatus('error');
      return;
    }
    setStatus('sending');
    await new Promise((resolve) => setTimeout(resolve, 700));
    setStatus('done');
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-ink-600/70 bg-ink-850 p-8 sm:p-10">
      {/* Lueur d'angle : la seule couleur d'un bloc autrement entièrement neutre. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full
          bg-crail-500/12 blur-3xl"
      />

      <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <p className="text-[0.6875rem] uppercase tracking-[0.18em] text-crail-400">
            Le carnet de Salawati
          </p>
          <h2 className="mt-3 font-serif text-2xl leading-snug text-ivory-50 sm:text-3xl">
            Une lettre par mois. Des livres, jamais de bruit.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory-400">
            Les arrivages, les coups de cœur des libraires et les dates de nos rencontres
            en magasin. Désinscription en un clic, adresse jamais revendue.
          </p>
        </div>

        {status === 'done' ? (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className="flex items-center gap-3 rounded-lg border border-crail-500/40
              bg-crail-500/10 px-5 py-4 text-sm text-ivory-100"
          >
            <Check size={18} aria-hidden="true" className="shrink-0 text-crail-400" />
            C&apos;est noté. Vous recevrez la prochaine lettre.
          </motion.p>
        ) : (
          <form onSubmit={onSubmit} noValidate className="w-full">
            <label htmlFor="newsletter-email" className="sr-only">
              Votre adresse e-mail
            </label>
            <div
              className="flex h-14 items-center gap-2 rounded-full border border-ink-500
                bg-ink-900 pl-5 pr-2 transition-colors duration-300 focus-within:border-crail-500/70"
            >
              <input
                id="newsletter-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="prenom@exemple.ma"
                aria-invalid={status === 'error'}
                aria-describedby={status === 'error' ? 'newsletter-error' : undefined}
                className="h-full w-full bg-transparent text-sm text-ivory-100
                  placeholder:text-ivory-500 outline-none"
              />
              <button
                type="submit"
                disabled={status === 'sending'}
                className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-crail-500 px-5
                  text-sm font-medium text-ink-950 transition-all duration-300
                  hover:bg-crail-400 disabled:opacity-60"
              >
                {status === 'sending' ? 'Envoi…' : "S'inscrire"}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>

            {status === 'error' && (
              <p id="newsletter-error" role="alert" className="mt-2 pl-5 text-xs text-crail-300">
                Cette adresse ne ressemble pas à un e-mail valide.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
