// Les 7 bonbons du bocal. Chaque bonbon correspond à une page.
// x, y, r : position de repos dans le bocal (sans animation), sur une scène de 400 x 480.
// L'ordre de cette liste donne l'ordre du menu et le numéro de chaque page.
export type Forme = 'papillote' | 'rond' | 'sucette' | 'berlingot';
export type Couleur =
  | 'framboise' | 'corail' | 'violet' | 'menthe' | 'caramel' | 'rose' | 'ciel' | 'pomme' | 'or';

export interface Bonbon {
  id: string;
  nom: string;
  href: string;
  forme: Forme;
  couleur: Couleur;
  detail: string;
  x: number;
  y: number;
  r: number;
}

export const bonbons: Bonbon[] = [
  { id: 'presentation', nom: 'Présentation', href: '/presentation/', forme: 'papillote', couleur: 'corail', detail: 'Qui je suis, mon parcours', x: 104, y: 418, r: -12 },
  { id: 'projets', nom: 'Projets', href: '/projets/', forme: 'sucette', couleur: 'violet', detail: 'Mes réalisations', x: 200, y: 404, r: 18 },
  { id: 'competences', nom: 'Compétences', href: '/competences/', forme: 'papillote', couleur: 'rose', detail: 'Ce que je sais faire', x: 252, y: 320, r: 24 },
  { id: 'entreprise', nom: 'Entreprise', href: '/entreprise/', forme: 'berlingot', couleur: 'menthe', detail: 'Mon alternance', x: 296, y: 412, r: -8 },
  { id: 'veille', nom: 'Veille', href: '/veille/', forme: 'rond', couleur: 'caramel', detail: "L'IA dans le développement", x: 148, y: 326, r: 10 },
  { id: 'documents', nom: 'Documents', href: '/documents/', forme: 'berlingot', couleur: 'pomme', detail: 'CV et dossiers du BTS', x: 214, y: 238, r: 14 },
  { id: 'contact', nom: 'Contact', href: '/contact/', forme: 'rond', couleur: 'ciel', detail: 'Pour échanger avec moi', x: 100, y: 240, r: -20 },
];

// Bonbons de décor : ils remplissent le bocal et bougent avec les autres, sans être des liens.
export const bonbonsDecor: { forme: Forme; couleur: Couleur; x: number; y: number; taille: number; r: number }[] = [
  { forme: 'rond', couleur: 'framboise', x: 88, y: 356, taille: 66, r: 20 },
  { forme: 'papillote', couleur: 'ciel', x: 306, y: 352, taille: 74, r: -30 },
  { forme: 'berlingot', couleur: 'corail', x: 196, y: 320, taille: 66, r: 40 },
  { forme: 'rond', couleur: 'violet', x: 312, y: 270, taille: 64, r: 0 },
  { forme: 'papillote', couleur: 'menthe', x: 96, y: 300, taille: 74, r: 34 },
  { forme: 'berlingot', couleur: 'caramel', x: 150, y: 196, taille: 60, r: -24 },
  { forme: 'rond', couleur: 'rose', x: 286, y: 196, taille: 58, r: 12 },
];

export const numero = (id: string) => String(bonbons.findIndex((b) => b.id === id) + 1).padStart(2, '0');
