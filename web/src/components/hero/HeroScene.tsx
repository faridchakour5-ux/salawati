'use client';

import { useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeElements } from '@react-three/fiber';
import { ContactShadows, Float, RoundedBox } from '@react-three/drei';
import type { Group } from 'three';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Scène 3D du hero.
 *
 * Trois objets construits en géométrie primitive — un livre ouvert, un stylo,
 * un carnet — plutôt qu'un modèle importé : pas de fichier à télécharger, la
 * scène pèse quelques kilo-octets et se recolore depuis la palette.
 *
 * Le rendu se fait à la demande (`frameloop="demand"`) quand le système
 * réclame moins d'animation : la boucle s'arrête, les objets restent posés.
 */

/* Les couleurs de la scène. Elles reprennent les jetons de `globals.css` —
   trois.js ne lit pas les variables CSS, donc c'est la seule duplication
   assumée du projet, rassemblée ici pour rester repérable. */
const COLOR = {
  /* Un cran plus clair que le fond de page : une couverture à la couleur exacte
     du fond disparaît, et l'objet se lit alors comme un trou et non comme un
     volume. */
  cover: '#2c2c27',
  coverEdge: '#d97757',
  /* Légèrement en dessous de l'ivoire de l'interface : sous une lumière directe,
     un blanc pur se retrouve brûlé et la page perd tout son relief. */
  page: '#e6e3d8',
  pageShade: '#c2beb0',
  metal: '#b0aea6',
  kraft: '#d4a27f',
  ink: '#141413',
} as const;

export default function HeroScene() {
  const reduced = usePrefersReducedMotion();

  return (
    <Canvas
      /* dpr plafonné : sur un téléphone à écran très dense, rendre en 3× ne
         se voit pas et coûte trois fois plus de pixels à calculer. */
      dpr={[1, 1.6]}
      frameloop={reduced ? 'demand' : 'always'}
      camera={{ position: [0, 0.6, 6.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ pointerEvents: 'none' }}
    >
      {/* Éclairage : une clé chaude en haut à droite, un contre-jour orangé à
          gauche pour détacher les silhouettes du fond, et très peu d'ambiante
          pour garder des noirs profonds. */}
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 3]} intensity={1.9} color="#fff6ee" />
      <pointLight position={[-4, 1, 2]} intensity={22} distance={14} color={COLOR.coverEdge} />
      <pointLight position={[3, -2, 4]} intensity={10} distance={12} color={COLOR.kraft} />
      {/* Contre-jour : c'est lui qui dessine le liseré clair sur les arêtes et
          détache les objets sombres d'un fond tout aussi sombre. */}
      <directionalLight position={[-2, 3, -5]} intensity={1.6} color={COLOR.kraft} />

      <ParallaxRig disabled={reduced}>
        <ResponsiveRig>
          <Float speed={reduced ? 0 : 1.1} rotationIntensity={0.25} floatIntensity={0.5}>
            <OpenBook position={[0.55, 0.1, 0]} spin={!reduced} />
          </Float>

          <Float speed={reduced ? 0 : 1.6} rotationIntensity={0.4} floatIntensity={0.8}>
            <Pen position={[-2.2, 1.15, 0.9]} rotation={[0.2, -0.3, 0.75]} />
          </Float>

          <Float speed={reduced ? 0 : 1.35} rotationIntensity={0.3} floatIntensity={0.6}>
            <Notebook position={[-2.05, -1.35, 0.5]} rotation={[0.82, 0.45, 0.16]} />
          </Float>
        </ResponsiveRig>
      </ParallaxRig>

      {/* Ombre de contact : ce qui pose les objets dans l'espace au lieu de les
          laisser flotter dans le vide. Floue et faible, jamais une tache noire. */}
      <ContactShadows
        position={[0, -2.4, 0]}
        opacity={0.45}
        scale={12}
        blur={3.2}
        far={5}
        /* 256 px suffisent pour une ombre aussi floue, et c'est quatre fois
           moins de pixels à calculer que la valeur par défaut, à chaque image. */
        resolution={256}
        color="#000000"
      />
    </Canvas>
  );
}

/* ------------------------------------------------------------------ */
/* Mise à l'échelle selon la largeur                                   */
/* ------------------------------------------------------------------ */

/**
 * Adapte la taille de la composition à la largeur du canevas.
 *
 * Une caméra en perspective a un champ **vertical** fixe : à mesure que la
 * fenêtre se rétrécit, le champ horizontal se réduit avec elle et les objets
 * paraissent énormes. Sans cette correction, le livre déborde sur le texte
 * dès qu'on passe sur un téléphone.
 */
function ResponsiveRig({ children }: { children: React.ReactNode }) {
  const width = useThree((state) => state.size.width);

  const scale = width < 520 ? 0.44 : width < 768 ? 0.56 : width < 1100 ? 0.72 : 0.86;
  /* Sur les petites largeurs on descend aussi la composition : le texte occupe
     le haut de l'écran, les objets vivent dessous. */
  const offsetY = width < 768 ? -0.9 : 0;

  return (
    <group scale={scale} position={[0, offsetY, 0]}>
      {children}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Parallaxe à la souris                                               */
/* ------------------------------------------------------------------ */

/**
 * Fait pivoter légèrement toute la scène vers le pointeur.
 *
 * L'interpolation (`lerp`) est volontaire : sans elle, la scène colle au
 * curseur et le mouvement devient nerveux. Avec, elle « suit » avec une
 * inertie douce, ce qui donne l'impression de profondeur cinématique.
 */
function ParallaxRig({ children, disabled }: { children: React.ReactNode; disabled: boolean }) {
  const group = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!group.current || disabled) return;
    const { x, y } = state.pointer;
    const damping = 1 - Math.pow(0.001, delta);
    group.current.rotation.y += (x * 0.28 - group.current.rotation.y) * damping;
    group.current.rotation.x += (-y * 0.18 - group.current.rotation.x) * damping;
  });

  return <group ref={group}>{children}</group>;
}

/* ------------------------------------------------------------------ */
/* Objets                                                              */
/* ------------------------------------------------------------------ */

/**
 * Livre ouvert.
 *
 * Deux points comptent pour qu'il se lise comme un livre et non comme une
 * plaque :
 *
 * 1. **L'inclinaison.** Les deux moitiés sont à plat dans le plan XZ ; sans
 *    rotation, la caméra les voit par la tranche. Une rotation X **positive**
 *    d'environ un radian bascule la double page vers l'objectif — c'est ce qui
 *    donne la vue de trois quarts par laquelle on reconnaît un livre.
 * 2. **Le balancement plutôt que la rotation continue.** Un tour complet
 *    montre le dos de la couverture la moitié du temps. Un va-et-vient lent
 *    garde toujours les pages face à nous.
 */
function OpenBook({ spin, ...props }: ThreeElements['group'] & { spin: boolean }) {
  const group = useRef<Group>(null);

  useFrame((state) => {
    if (!group.current || !spin) return;
    group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.32) * 0.42;
  });

  return (
    <group rotation={[0.98, 0, -0.12]} {...props}>
      <group ref={group}>
        {[-1, 1].map((side) => (
          /* Chaque moitié pivote autour de l'axe du dos (Z) pour ouvrir le V. */
          <group key={side} position={[side * 1.0, 0, 0]} rotation={[0, 0, side * -0.2]}>
            {/* Couverture */}
            <RoundedBox args={[2.05, 0.1, 1.55]} radius={0.03} smoothness={4}>
              <meshStandardMaterial color={COLOR.cover} roughness={0.6} metalness={0.12} />
            </RoundedBox>

            {/* Bloc de pages, posé sur la couverture et un peu plus petit. */}
            <RoundedBox
              args={[1.94, 0.16, 1.44]}
              radius={0.012}
              smoothness={3}
              position={[0, 0.12, 0]}
            >
              <meshStandardMaterial color={COLOR.page} roughness={0.96} metalness={0} />
            </RoundedBox>

            {/* Tranche ombrée : la ligne qui suggère l'épaisseur du papier. */}
            <mesh position={[0, 0.045, 0]}>
              <boxGeometry args={[1.99, 0.03, 1.49]} />
              <meshStandardMaterial color={COLOR.pageShade} roughness={1} />
            </mesh>

            {/* Une feuille qui se soulève près du dos — le détail qui fait
                « livre qu'on est en train de lire » plutôt que « objet ».
                Étroite à dessein : une feuille large recouvre toute la page et
                le livre redevient une plaque blanche. */}
            <mesh
              position={[side * 0.42, 0.215, 0]}
              rotation={[0, 0, side * 0.1]}
            >
              <boxGeometry args={[0.62, 0.008, 1.38]} />
              <meshStandardMaterial color={COLOR.page} roughness={0.98} />
            </mesh>
          </group>
        ))}

        {/* Reliure. Elle monte au-dessus du bloc de pages, sinon les pages la
            recouvrent entièrement et il ne reste qu'un éclat orange en bas de
            l'image, qu'on prend pour un défaut de rendu. */}
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.13, 0.34, 1.58]} />
          <meshStandardMaterial color={COLOR.coverEdge} roughness={0.38} metalness={0.4} />
        </mesh>

        {/* Signet, posé à plat sur la page de droite et dépassant du bas. */}
        <mesh position={[0.55, 0.22, 0.3]}>
          <boxGeometry args={[0.07, 0.008, 1.62]} />
          <meshStandardMaterial color={COLOR.kraft} roughness={0.82} />
        </mesh>
      </group>
    </group>
  );
}

/** Stylo : corps, bague d'accent, cône de préhension et pointe. */
function Pen(props: ThreeElements['group']) {
  return (
    <group {...props}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.062, 0.062, 1.5, 32]} />
        <meshStandardMaterial color={COLOR.cover} roughness={0.3} metalness={0.55} />
      </mesh>

      {/* Bague d'accent — le seul endroit orangé de l'objet. */}
      <mesh position={[0, -0.62, 0]}>
        <cylinderGeometry args={[0.068, 0.068, 0.1, 32]} />
        <meshStandardMaterial color={COLOR.coverEdge} roughness={0.25} metalness={0.7} />
      </mesh>

      <mesh position={[0, -0.79, 0]}>
        <cylinderGeometry args={[0.062, 0.024, 0.26, 32]} />
        <meshStandardMaterial color={COLOR.metal} roughness={0.22} metalness={0.9} />
      </mesh>

      <mesh position={[0, -0.95, 0]}>
        <coneGeometry args={[0.022, 0.09, 20]} />
        <meshStandardMaterial color={COLOR.metal} roughness={0.2} metalness={0.95} />
      </mesh>

      {/* Clip */}
      <mesh position={[0.07, 0.62, 0]} rotation={[0, 0, 0.04]}>
        <boxGeometry args={[0.026, 0.44, 0.07]} />
        <meshStandardMaterial color={COLOR.metal} roughness={0.24} metalness={0.9} />
      </mesh>

      <mesh position={[0, 0.93, 0]}>
        <cylinderGeometry args={[0.066, 0.066, 0.14, 32]} />
        <meshStandardMaterial color={COLOR.coverEdge} roughness={0.25} metalness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * Carnet fermé, avec son élastique de fermeture.
 *
 * Le bloc de papier est un peu **plus haut** que la couverture inférieure et
 * un peu moins large : c'est cette tranche ivoire qui déborde sur les côtés
 * qui fait reconnaître un carnet, sinon on ne voit qu'une boîte sombre.
 */
function Notebook(props: ThreeElements['group']) {
  return (
    <group {...props}>
      {/* Couverture inférieure */}
      <RoundedBox args={[1.3, 0.06, 1.7]} radius={0.05} smoothness={4} position={[0, -0.11, 0]}>
        <meshStandardMaterial color={COLOR.cover} roughness={0.68} metalness={0.1} />
      </RoundedBox>

      {/* Tranche de papier */}
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[1.22, 0.14, 1.62]} />
        <meshStandardMaterial color={COLOR.page} roughness={0.98} />
      </mesh>

      {/* Couverture supérieure, en léger débord */}
      <RoundedBox args={[1.3, 0.07, 1.7]} radius={0.05} smoothness={4} position={[0, 0.06, 0]}>
        <meshStandardMaterial color={COLOR.cover} roughness={0.68} metalness={0.1} />
      </RoundedBox>

      {/* Élastique */}
      <mesh position={[0.44, -0.02, 0]}>
        <boxGeometry args={[0.055, 0.24, 1.74]} />
        <meshStandardMaterial color={COLOR.coverEdge} roughness={0.85} />
      </mesh>
    </group>
  );
}
