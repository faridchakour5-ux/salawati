import { Hero } from '@/components/hero/Hero';
import { Categories } from '@/components/home/Categories';
import { Featured } from '@/components/home/Featured';
import { Manifesto } from '@/components/home/Manifesto';
import { Promo } from '@/components/home/Promo';
import { Reviews } from '@/components/home/Reviews';

/**
 * Page d'accueil.
 *
 * L'ordre des sections suit une intention : on montre la marque (hero), puis
 * où aller (rayons), puis quoi acheter (sélection), puis pourquoi ici plutôt
 * qu'ailleurs (le manifeste et les avis), et enfin une seule offre datée.
 *
 * Le manifeste sépare volontairement les deux grilles de produits. Deux
 * grilles collées l'une à l'autre, c'est un catalogue ; séparées par une
 * respiration, ce sont deux propositions distinctes.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <Categories />
      <Featured />
      <Manifesto />
      <Promo />
      <Reviews />
    </>
  );
}
