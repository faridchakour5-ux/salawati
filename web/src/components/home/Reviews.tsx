'use client';

import { motion } from 'framer-motion';
import { Quote, Star } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Avis clients.
 *
 * Trois avis, pas douze, et pas une note moyenne affichée en gros. Un avis qui
 * raconte une situation précise convainc ; une moyenne de 4,8 sur 2 400 avis ne
 * dit rien que le visiteur n'ait déjà lu ailleurs.
 */

const REVIEWS = [
  {
    quote:
      "J'ai déposé la liste de CM2 un mardi matin, tout était prêt à midi. Ils avaient même remplacé le cahier de brouillon en rupture par un équivalent, sans me faire payer la différence.",
    author: 'Nadia B.',
    detail: 'Cliente depuis 2019 · Casablanca',
    rating: 5,
  },
  {
    quote:
      "Je cherchais une édition précise du Pain nu depuis des mois. Le libraire l'a trouvée chez un confrère à Rabat et me l'a fait venir en quatre jours.",
    author: 'Youssef T.',
    detail: 'Achat en boutique · Maârif',
    rating: 5,
  },
  {
    quote:
      "Le stylo-plume que j'ai offert à ma fille pour son bac est encore celui qu'elle utilise en licence. On m'avait dit que ça tiendrait.",
    author: 'Samira E.',
    detail: 'Commande en ligne, retrait en magasin',
    rating: 5,
  },
];

export function Reviews() {
  const reduced = usePrefersReducedMotion();

  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-6 sm:py-32">
      <SectionHeading
        eyebrow="Ce qu'on nous dit"
        title="Trois clients, trois histoires."
        lede="Choisies parce qu'elles racontent quelque chose de précis — pas parce qu'elles sont flatteuses."
      />

      <div className="mt-12 grid gap-3 lg:grid-cols-3">
        {REVIEWS.map((review, index) => (
          <motion.figure
            key={review.author}
            initial={reduced ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.65, delay: index * 0.09, ease: [0.22, 1, 0.36, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-lg
              border border-ink-600/80 bg-ink-850 p-7 transition-colors duration-500
              hover:border-ink-500"
          >
            <Quote
              size={26}
              aria-hidden="true"
              className="mb-5 shrink-0 text-ink-500 transition-colors duration-500 group-hover:text-cloth-500/70"
            />

            <blockquote className="flex-1 text-[0.9375rem] leading-relaxed text-ivory-200">
              {review.quote}
            </blockquote>

            <figcaption className="mt-7 border-t border-ink-700 pt-5">
              <div className="mb-2 flex gap-0.5" aria-label={`Noté ${review.rating} sur 5`}>
                {Array.from({ length: review.rating }).map((_, star) => (
                  <Star key={star} size={12} aria-hidden="true" className="fill-kraft text-kraft" />
                ))}
              </div>
              <p className="text-sm text-ivory-100">{review.author}</p>
              <p className="mt-0.5 text-[0.75rem] text-ivory-500">{review.detail}</p>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
