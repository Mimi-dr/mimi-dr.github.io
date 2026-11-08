// La chasse aux bonbons dorés. La récolte est gardée dans le navigateur (localStorage).
// Si le stockage est bloqué, le jeu marche quand même le temps de la visite.
import { lancerConfettis } from './confettis';

const CLE = 'myriam:bonbons-dores';
const TOTAL = 7;
let memoire = new Set<string>();

function lire() {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) ?? '[]');
    if (Array.isArray(brut)) memoire = new Set(brut.filter((x) => typeof x === 'string'));
  } catch {
    // On garde la récolte en mémoire seulement.
  }
  return memoire;
}

function ecrire(trouves: Set<string>) {
  memoire = trouves;
  try {
    localStorage.setItem(CLE, JSON.stringify([...trouves]));
  } catch {
    // Le stockage est bloqué : rien de grave.
  }
}

function afficher(trouves: Set<string>) {
  document.querySelectorAll('[data-chasse-compte]').forEach((el) => (el.textContent = String(trouves.size)));
  document.querySelectorAll<HTMLElement>('[data-dore]').forEach((b) => b.classList.toggle('trouve', trouves.has(b.dataset.dore!)));
  document.querySelectorAll<HTMLElement>('[data-recolte]').forEach((li) => {
    const ok = trouves.has(li.dataset.recolte!);
    li.classList.toggle('trouve', ok);
    const etat = li.querySelector('[data-recolte-etat]');
    if (etat) etat.textContent = ok ? 'trouvé' : 'pas encore trouvé';
  });
  const fini = trouves.size >= TOTAL;
  document.querySelector<HTMLElement>('[data-chasse-encours]')!.hidden = fini;
  document.querySelector<HTMLElement>('[data-chasse-fini]')!.hidden = !fini;
}

function initialiser() {
  const dialogue = document.querySelector<HTMLDialogElement>('[data-chasse]');
  if (!dialogue) return;
  const annonce = document.querySelector<HTMLElement>('[data-chasse-annonce]');
  const compteur = document.querySelector<HTMLElement>('[data-chasse-ouvrir]');
  afficher(lire());

  document.querySelectorAll('[data-chasse-ouvrir]').forEach((b) => b.addEventListener('click', () => dialogue.showModal()));
  dialogue.querySelector('[data-chasse-fermer]')?.addEventListener('click', () => dialogue.close());
  dialogue.addEventListener('click', (e) => {
    if (e.target === dialogue) dialogue.close();
  });
  dialogue.querySelector('[data-chasse-raz]')?.addEventListener('click', () => {
    ecrire(new Set());
    afficher(memoire);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-dore]').forEach((bouton) => {
    bouton.addEventListener('click', () => {
      const trouves = new Set(lire());
      trouves.add(bouton.dataset.dore!);
      ecrire(trouves);
      lancerConfettis(bouton, ['#f4c430', '#ffe08a', '#fff6cf', '#e8397f']);
      compteur?.classList.remove('pop');
      void compteur?.offsetWidth;
      compteur?.classList.add('pop');
      afficher(trouves);
      if (annonce) annonce.textContent = `Bonbon doré trouvé : ${trouves.size} sur ${TOTAL}.`;
      if (trouves.size >= TOTAL) setTimeout(() => dialogue.showModal(), 700);
    });
  });
}

document.addEventListener('astro:page-load', initialiser);

export {};
