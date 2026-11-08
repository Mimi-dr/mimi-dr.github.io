// Filtre par catégorie et tri par date, pour les projets et la veille.
function initialiser() {
  document.querySelectorAll<HTMLElement>('[data-filtres]').forEach((bloc) => {
    const boutons = [...bloc.querySelectorAll<HTMLButtonElement>('[data-filtre]')];
    const liste = bloc.querySelector<HTMLElement>('[data-liste]')!;
    const compte = bloc.querySelector<HTMLElement>('[data-compte]');
    const tri = bloc.querySelector<HTMLSelectElement>('[data-tri]');
    const elements = [...liste.children] as HTMLElement[];

    const filtrer = (choix: string) => {
      let total = 0;
      for (const el of elements) {
        const garde = choix === 'tous' || (el.dataset.categories ?? '').split('|').includes(choix);
        el.hidden = !garde;
        if (garde) total++;
      }
      boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtre === choix)));
      if (compte) compte.textContent = `${total} résultat${total > 1 ? 's' : ''}`;
    };

    boutons.forEach((b) => b.addEventListener('click', () => filtrer(b.dataset.filtre!)));
    tri?.addEventListener('change', () => {
      const sens = tri.value === 'ancien' ? 1 : -1;
      elements
        .sort((a, b) => sens * (a.dataset.date ?? '').localeCompare(b.dataset.date ?? ''))
        .forEach((el) => liste.append(el));
    });
  });
}

document.addEventListener('astro:page-load', initialiser);

export {};
