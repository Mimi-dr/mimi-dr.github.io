// Confettis de sucre sur les boutons importants ([data-confettis]). Aucune bibliothèque.
const couleursBonbons = ['#ff7452', '#9a68f2', '#35cf9c', '#f0a136', '#ff7fb3', '#46aff0', '#8fd133'];

export function lancerConfettis(cible: Element, couleurs = couleursBonbons) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const zone = cible.getBoundingClientRect();
  for (let i = 0; i < 22; i++) {
    const grain = document.createElement('span');
    grain.className = 'confetti';
    grain.style.left = `${zone.left + zone.width / 2}px`;
    grain.style.top = `${zone.top + zone.height / 2}px`;
    grain.style.background = couleurs[i % couleurs.length]!;
    if (i % 3 === 0) grain.style.borderRadius = '50%';
    document.body.append(grain);
    const angle = Math.random() * Math.PI * 2;
    const distance = 50 + Math.random() * 90;
    grain
      .animate(
        [
          { transform: 'translate(0, 0) rotate(0)', opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance + 60}px) rotate(${Math.random() * 540}deg)`,
            opacity: 0,
          },
        ],
        { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)' },
      )
      .finished.finally(() => grain.remove());
  }
}

document.addEventListener('click', (e) => {
  const cible = (e.target as Element).closest?.('[data-confettis]');
  if (cible) lancerConfettis(cible);
});
