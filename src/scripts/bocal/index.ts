// Point d'entrée du bocal. Ce fichier est minuscule : Matter.js et GSAP ne sont
// téléchargés que lorsque le bocal est visible à l'écran.
let arreter: (() => void) | null = null;
let observateur: IntersectionObserver | null = null;

function initialiser() {
  const scene = document.querySelector<HTMLElement>('[data-bocal]');
  if (!scene) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('statique');
    return;
  }

  observateur = new IntersectionObserver(
    async (entrees) => {
      if (!entrees.some((e) => e.isIntersecting)) return;
      observateur?.disconnect();
      try {
        const { lancerBocal } = await import('./physique');
        arreter = await lancerBocal(scene);
      } catch {
        // Si le chargement échoue, les bonbons restent posés et les liens marchent.
        scene.classList.add('statique');
      }
    },
    { threshold: 0.15 },
  );
  observateur.observe(scene);
}

document.addEventListener('astro:page-load', initialiser);
document.addEventListener('astro:before-swap', () => {
  observateur?.disconnect();
  arreter?.();
  arreter = null;
});

export {};
