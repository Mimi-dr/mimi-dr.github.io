// L'ENTRÉE ET LA SORTIE DU CONTENU DES PAGES, et le défilement doux.
// - Les grands titres ([data-split]) arrivent lettre par lettre, comme sortant d'une fente.
// - Les éléments [data-hero] du haut de page montent en fondu, l'un après l'autre.
// - En quittant une page, tout le contenu glisse vers le haut et s'efface.
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(SplitText);
const html = document.documentElement;
const calmer = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Défilement doux ----------
let lenis: Lenis | null = null;
if (!calmer.matches) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('astro:after-swap', () => {
  // La balise <html> reprend les attributs de la nouvelle page : on remet nos classes.
  html.classList.add('js');
  if (!html.classList.contains('sans-monde')) html.classList.remove('contenu-visible');
  lenis?.scrollTo(0, { immediate: true, force: true });
  lenis?.resize();
});
document.addEventListener('menu:ouvert', (e) => ((e as CustomEvent<boolean>).detail ? lenis?.stop() : lenis?.start()));

// ---------- Entrée ----------
let dejaEntre = false;
export function entrerContenu() {
  if (dejaEntre && html.classList.contains('contenu-visible')) return;
  dejaEntre = true;
  html.classList.add('contenu-visible');
  if (calmer.matches) return;
  const titres = [...document.querySelectorAll<HTMLElement>('#contenu [data-split]')];
  titres.forEach((el) => {
    const coupe = SplitText.create(el, { type: 'lines,chars', mask: 'lines', linesClass: 'ligne-split' });
    gsap.from(coupe.chars, {
      yPercent: 115,
      rotate: 6,
      duration: 1.3,
      stagger: 0.028,
      ease: 'expo.out',
      onComplete: () => coupe.revert(),
    });
  });
  const blocs = document.querySelectorAll('#contenu [data-hero], .entete');
  gsap.fromTo(blocs, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.07, delay: 0.25, ease: 'expo.out', clearProps: 'transform,opacity' });
}

// ---------- Sortie ----------
export function sortirContenu(): Promise<void> {
  dejaEntre = false;
  if (calmer.matches) {
    html.classList.remove('contenu-visible');
    return Promise.resolve();
  }
  return new Promise((fini) => {
    const elements = document.querySelectorAll('#contenu > *, .pied');
    gsap.to(elements, {
      opacity: 0,
      y: -40,
      duration: 0.55,
      stagger: 0.04,
      ease: 'power3.in',
      onComplete: () => {
        html.classList.remove('contenu-visible');
        fini();
      },
    });
  });
}

// Pages sans univers 3D (WebGL absent) : le contenu s'affiche quand même.
document.addEventListener('astro:page-load', () => {
  dejaEntre = false;
  if (html.classList.contains('sans-monde')) entrerContenu();
});
setTimeout(() => html.classList.add('contenu-visible'), 9000);
