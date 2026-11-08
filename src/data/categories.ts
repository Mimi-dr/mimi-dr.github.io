// Chaque catégorie de projet a son bonbon : sa forme et sa couleur.
import type { Couleur, Forme } from './bonbons';

export const categories = ['Développement', 'Data et BI', 'Cybersécurité', 'Créatif'] as const;
export type Categorie = (typeof categories)[number];

export const styleCategorie: Record<Categorie, { forme: Forme; couleur: Couleur; hex: string }> = {
  'Développement': { forme: 'sucette', couleur: 'violet', hex: '#9a68f2' },
  'Data et BI': { forme: 'berlingot', couleur: 'menthe', hex: '#35cf9c' },
  'Cybersécurité': { forme: 'rond', couleur: 'ciel', hex: '#46aff0' },
  'Créatif': { forme: 'papillote', couleur: 'rose', hex: '#ff7fb3' },
};
