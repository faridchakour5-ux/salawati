/**
 * Point d'entrée de la page autonome.
 *
 * Elle monte exactement les composants du site — `Header`, `Hero`, `Footer` —
 * sans rien recopier. Si le design change dans `src/`, il change ici au
 * prochain `npm run artifact`.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Header } from '@/components/layout/Header';
import { Hero } from '@/components/hero/Hero';
import { Footer } from '@/components/layout/Footer';

const container = document.getElementById('salawati-root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      <Header />
      <main>
        <Hero />
      </main>
      <Footer />
    </StrictMode>,
  );
}
