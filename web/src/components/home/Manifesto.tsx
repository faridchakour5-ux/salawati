'use client';

import { motion } from 'framer-motion';
import { useParallax } from '@/hooks/useParallax';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Le temps calme de la page.
 *
 * Entre deux grilles de produits, une respiration : une phrase, en grand, qui
 * se révèle ligne par ligne pendant qu'on descend. Rien à cliquer. C'est ce
 * vide assumé qui fait paraître le reste dense et choisi — supprimez-le et la
 * page redevient un catalogue.
 */

/**
 * La phrase, découpée aux endroits où elle doit se casser.
 *
 * `accent` isole le mot qui portera la seule couleur du bloc — on ne le
 * réécrit pas en dur dans le rendu, sinon modifier la phrase ici ne suffirait
 * plus à la changer à l'écran.
 */
const LINES: Array<{ text: string; accent?: string }> = [
  { text: 'Une librairie ne vend pas' },
  { text: 'des objets. Elle vend' },
  { text: 'du temps passé à ', accent: 'choisir.' },
];

const FACTS = [
  { value: '1998', label: 'Première boutique, rue Al Massira' },
  { value: '4 200', label: 'Références tenues en stock' },
  { value: '2', label: 'Librairies à Casablanca' },
  { value: '1 h', label: 'Entre la commande et le retrait' },
];

export function Manifesto() {
  const reduced = usePrefersReducedMotion();
  const { ref, y } = useParallax(70);

  return (
    <section ref={ref} className="relative overflow-hidden py-32 sm:py-44">
      {/* Halo en parallaxe : il monte plus lentement que la page, ce qui creuse
          l'arrière-plan sans qu'aucune image ne soit chargée. */}
      <motion.div
        aria-hidden="true"
        style={{ y }}
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-[36rem] -translate-y-1/2"
      >
        <div
          className="mx-auto h-full max-w-4xl"
          style={{
            background:
              'radial-gradient(50% 50% at 50% 50%, rgba(217,119,87,0.12) 0%, transparent 70%)',
          }}
        />
      </motion.div>

      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <h2 className="font-serif text-[2.1rem] leading-[1.16] tracking-[-0.02em] text-ivory-50 sm:text-5xl lg:text-6xl">
          {LINES.map((line, index) => (
            /* Le déclencheur est posé sur le masque, jamais sur la ligne
               elle-même.
               La ligne part 105 % plus bas : elle est alors intégralement
               découpée par ce parent `overflow-hidden`, et un élément
               entièrement rogné n'intersecte plus rien — l'observateur ne le
               voit pas entrer dans le cadre et l'animation ne part jamais. La
               ligne resterait cachée parce qu'elle est cachée. Le masque, lui,
               occupe toujours sa place : c'est lui qu'on observe, et l'état
               qu'il prend descend à l'enfant par les variantes. */
            <motion.span
              key={line.text}
              className="block overflow-hidden"
              initial={reduced ? false : 'masquee'}
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
            >
              <motion.span
                variants={{ masquee: { y: '105%' }, visible: { y: '0%' } }}
                transition={{ duration: 0.95, delay: index * 0.11, ease: [0.22, 1, 0.36, 1] }}
                className="block"
              >
                {line.text}
                {/* Une seule couleur dans tout le bloc, posée sur le mot qui compte. */}
                {line.accent && <em className="italic text-cloth-500">{line.accent}</em>}
              </motion.span>
            </motion.span>
          ))}
        </h2>

        <motion.p
          initial={reduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 max-w-xl text-[0.9375rem] leading-relaxed text-ivory-400 sm:text-base"
        >
          Nous lisons avant de commander. Nous écrivons avec les stylos que nous vendons.
          Quand un cahier ne tient pas l&apos;année scolaire, il quitte les rayons —
          même s&apos;il se vend bien.
        </motion.p>

        <div className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-ink-700 pt-10 lg:grid-cols-4">
          {FACTS.map((fact, index) => (
            <motion.div
              key={fact.value}
              initial={reduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="font-serif text-3xl tabular-nums text-ivory-50 sm:text-4xl">
                {fact.value}
              </p>
              <p className="mt-2 max-w-[14rem] text-[0.75rem] leading-relaxed text-ivory-500">
                {fact.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
