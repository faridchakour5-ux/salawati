import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';

/**
 * Page d'attente pour tout ce qui n'est pas encore construit.
 *
 * Le header, le hero et le footer pointent déjà vers le catalogue, les fiches
 * produit ou l'espace client. Tant que ces pages n'existent pas, cette route
 * fourre-tout évite de tomber sur un 404 brut quand on parcourt la maquette
 * depuis un téléphone. Chaque vraie page créée plus tard prendra
 * automatiquement le pas sur elle — Next.js donne toujours la priorité à la
 * route la plus précise.
 */
export const metadata: Metadata = {
  title: 'Bientôt disponible',
  /* Rien à indexer ici : ce sont des pages vides par construction. */
  robots: { index: false, follow: false },
};

export default async function EnConstruction({
  params,
}: {
  params: Promise<{ chemin: string[] }>;
}) {
  const { chemin } = await params;

  return (
    <section className="mx-auto flex min-h-[70svh] max-w-3xl flex-col justify-center px-5 py-32 sm:px-6">
      <p className="text-[0.6875rem] uppercase tracking-[0.18em] text-crail-400">
        /{chemin.join('/')}
      </p>
      <h1 className="mt-4 font-serif text-4xl leading-tight text-ivory-50 sm:text-5xl">
        Cette page arrive.
      </h1>
      <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-ivory-400">
        Nous construisons le site rayon par rayon. Pour l&apos;instant, seuls l&apos;en-tête,
        la scène d&apos;accueil et le pied de page sont posés — le reste suit.
      </p>
      <div className="mt-9">
        <ButtonLink href="/" variant="outline" size="lg">
          <ArrowLeft size={16} aria-hidden="true" />
          Revenir à l&apos;accueil
        </ButtonLink>
      </div>
    </section>
  );
}
