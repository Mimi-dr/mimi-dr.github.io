// LES ÎLES FLOTTANTES : une île par page.
// - modele : le fichier 3D dans public/iles/ (s'il manque, une île provisoire est dessinée).
// - couleur : la couleur vive de l'île, utilisée pour son halo et l'accent de la page.
// - encre : une version claire de la couleur, lisible sur fond sombre.
// L'ordre de la liste donne l'ordre des pages (« île suivante ») et l'ordre du cercle de l'accueil.

export interface Ile {
  id: string;
  nom: string;
  href: string;
  detail: string;
  couleur: string;
  encre: string;
  modele: string;
}

// L'île de l'accueil, au centre du cercle.
export const ileAccueil: Ile = {
  id: 'accueil',
  nom: 'Accueil',
  href: '/',
  detail: "Le cœur de l'archipel",
  couleur: '#b25cff',
  encre: '#dcb8ff',
  modele: '/iles/violette.glb',
};

export const iles: Ile[] = [
  { id: 'presentation', nom: 'Présentation', href: '/presentation/', detail: 'Qui je suis, mon parcours', couleur: '#ff5fa8', encre: '#ffb3d6', modele: '/iles/rose.glb' },
  { id: 'projets', nom: 'Projets', href: '/projets/', detail: 'Mes réalisations', couleur: '#ff3d55', encre: '#ff9daa', modele: '/iles/rouge.glb' },
  { id: 'competences', nom: 'Compétences', href: '/competences/', detail: 'Ce que je sais faire', couleur: '#36d98a', encre: '#9ef0c3', modele: '/iles/verte.glb' },
  { id: 'entreprise', nom: 'Entreprise', href: '/entreprise/', detail: 'Mon alternance', couleur: '#ff8a2b', encre: '#ffc18f', modele: '/iles/orange.glb' },
  { id: 'veille', nom: 'Veille', href: '/veille/', detail: "L'IA dans le développement", couleur: '#6f5cff', encre: '#bdb3ff', modele: '/iles/indigo.glb' },
  { id: 'documents', nom: 'Documents', href: '/documents/', detail: 'CV et dossiers du BTS', couleur: '#ffcf33', encre: '#ffe593', modele: '/iles/jaune.glb' },
  { id: 'contact', nom: 'Contact', href: '/contact/', detail: 'Pour échanger avec moi', couleur: '#33a6ff', encre: '#9fd3ff', modele: '/iles/bleue.glb' },
];

export const toutesLesIles = [ileAccueil, ...iles];

// Retrouve l'île d'une adresse : /projets/gsb-ordonnance/ donne l'île des projets.
export function ilePourChemin(chemin: string): Ile {
  const propre = chemin.replace(/\/+$/, '/') || '/';
  return iles.find((i) => propre.startsWith(i.href)) ?? ileAccueil;
}
