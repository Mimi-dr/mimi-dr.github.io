// Apparitions au scroll, remplissage des tubes de compétences et compteurs qui défilent.
// GSAP n'est téléchargé que si la page contient des éléments à animer.
let observateur: IntersectionObserver | null = null;

function reveler(cibles: Element[]) {
  cibles.forEach((el) => {
    const h = el as HTMLElement;
    h.style.opacity = '1';
    if (h.classList.contains('tube-remplissage')) h.style.width = 'var(--niveau)';
    if (h.dataset.compteur) h.textContent = h.dataset.compteur;
  });
}

function initialiser() {
  observateur?.disconnect();
  const cibles = [...document.querySelectorAll('[data-apparition], .tube-remplissage, [data-compteur]')];
  if (!cibles.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const gsapPret = import('gsap');
  observateur = new IntersectionObserver(
    (entrees, obs) => {
      const visibles = entrees.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      if (!visibles.length) return;
      visibles.forEach((el) => obs.unobserve(el));
      gsapPret
        .then(({ gsap }) => {
          const tubes = visibles.filter((el) => el.classList.contains('tube-remplissage'));
          const compteurs = visibles.filter((el) => el.dataset.compteur);
          const blocs = visibles.filter((el) => el.hasAttribute('data-apparition'));
          if (blocs.length) {
            gsap.fromTo(blocs, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' });
          }
          tubes.forEach((tube, i) => {
            const niveau = getComputedStyle(tube).getPropertyValue('--niveau');
            gsap.to(tube, { width: niveau, duration: 1.2, delay: i * 0.04, ease: 'power3.out' });
          });
          compteurs.forEach((el) => {
            const cible = Number(el.dataset.compteur);
            const etat = { v: 0 };
            gsap.to(etat, {
              v: cible,
              duration: 1.6,
              ease: 'power2.out',
              onUpdate: () => (el.textContent = String(Math.round(etat.v))),
            });
          });
        })
        .catch(() => reveler(visibles));
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  cibles.forEach((el) => observateur!.observe(el));
}

document.addEventListener('astro:page-load', initialiser);

export {};
