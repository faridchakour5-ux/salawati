import { familyOf, type Product } from '@/lib/catalog';

/**
 * Visuel d'un article, dessiné plutôt que photographié.
 *
 * Le catalogue n'a pas encore de photos. Plutôt que d'afficher des rectangles
 * gris — ou pire, des images d'agence sans rapport avec le fonds — on compose
 * une couverture à partir de ce qu'on sait déjà : le titre, la marque, le
 * rayon. C'est honnête, ça se recolore depuis la palette, et ça pèse zéro
 * octet à télécharger.
 *
 * Quand les vraies photos arriveront de Firebase, seul ce composant change.
 */

/** Un ruban de teinte par grande famille : la grille se lit d'un coup d'œil. */
const FAMILY_TINT: Record<string, { from: string; to: string; band: string }> = {
  livres: { from: '#2a2621', to: '#15130f', band: 'var(--color-cloth-600)' },
  'cahiers-papeterie': { from: '#23262a', to: '#111315', band: 'var(--color-kraft)' },
  'stylos-ecriture': { from: '#282320', to: '#141110', band: 'var(--color-cloth-500)' },
  'fournitures-scolaires': { from: '#25281f', to: '#131510', band: 'var(--color-manilla)' },
  'bureau-rangement': { from: '#212429', to: '#101214', band: 'var(--color-ivory-300)' },
};

const FALLBACK = { from: '#26262200', to: '#131313', band: 'var(--color-cloth-500)' };

export function ProductCover({ product }: { product: Product }) {
  const family = familyOf(product.categorySlug);
  const tint = (family && FAMILY_TINT[family.slug]) || FALLBACK;

  /* Un seul format pour tous les articles.
     Un livre est plus haut qu'une boîte de stylos, mais lui donner un format
     différent casse l'alignement des cartes d'une même ligne : les voisines
     s'étirent, et il reste un trou sous les plus courtes. Le 4/5 convient aux
     deux — assez vertical pour évoquer une couverture, assez large pour un
     objet de papeterie. */
  return (
    <div
      className="relative isolate w-full overflow-hidden rounded-md"
      style={{
        aspectRatio: '4 / 5',
        backgroundImage: `linear-gradient(150deg, ${tint.from} 0%, ${tint.to} 70%)`,
      }}
    >
      {/* Dos de reliure, à gauche — le détail qui fait « objet imprimé ». */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[6%] min-w-[5px]"
        style={{ background: tint.band, opacity: 0.85 }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-[6%] w-px bg-ivory-50/10"
      />

      {/* Reflet oblique fixe : c'est ce qui empêche l'aplat de paraître plat. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(115deg, transparent 30%, #ffffff 45%, transparent 60%)',
        }}
      />

      {/* Le rayon en haut, le titre et l'auteur groupés en bas. Répartir les
          trois à égale distance laisserait un grand vide au milieu — c'est ce
          qui fait qu'une couverture paraît inachevée. */}
      <div className="relative flex h-full flex-col justify-end p-4 pl-[14%] sm:p-5 sm:pl-[14%]">
        <p className="absolute left-[14%] right-4 top-4 text-[0.5625rem] uppercase tracking-[0.18em] text-ivory-400 sm:top-5">
          {family?.name ?? 'Salawati'}
        </p>

        <p className="font-serif text-[0.9375rem] leading-[1.2] text-ivory-50 sm:text-base">
          {product.name}
        </p>
        <p className="mt-2 text-[0.6875rem] text-ivory-400">{product.brand}</p>
      </div>
    </div>
  );
}
