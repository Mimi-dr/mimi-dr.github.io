// TOUTES TES INFORMATIONS SONT ICI : modifie ce fichier, le site se met à jour.

export const profil = {
  nom: 'Myriam DRISS',
  titre: 'Apprentie Data BI Analyst | Étudiante BTS SIO SLAM',
  accroche: 'Je code, je crée et je fais parler les données.',
  presentationCourte:
    "Développeuse autodidacte au départ, j'aime coder, créer des choses et manipuler les données. Aujourd'hui en alternance, j'apprends à transformer les chiffres en outils clairs et utiles.",
  localisation: 'Région lyonnaise',
  email: 'myriam.drs90@gmail.com',
  github: 'https://github.com/mimi-dr',
  siteUrl: 'https://mimi-dr.github.io',
};

// Chiffre affiché sur l'accueil (le nombre de projets et de technologies est calculé tout seul).
export const anneesFormation = 3;

export const quiJeSuis = [
  "J'ai commencé le code en autodidacte, par simple envie de créer des choses. Cette curiosité m'a menée vers le développement, puis vers la donnée, que j'aime manipuler et rendre lisible.",
  "J'ai beaucoup d'imagination, je suis curieuse et j'aime l'aventure. Je retrouve tout ça dans un projet : partir d'une idée, comprendre le problème et construire quelque chose qui sert vraiment.",
];

export const parcours = [
  { periode: '2023/2024', titre: 'Baccalauréat Général', detail: '' },
  { periode: '2024/2025', titre: "PASS (Parcours d'Accès Spécifique Santé)", detail: '' },
  { periode: '2025/2027', titre: 'BTS SIO option SLAM', detail: 'Nexa Digital School, en alternance' },
  { periode: 'Depuis 2025', titre: 'Apprentie Data BI Analyst', detail: 'PROSOL GESTION (Grand Frais)' },
  { periode: 'Objectif', titre: 'Bachelor Data et IA', detail: 'La suite de mon aventure', objectif: true },
];

export const rythme = { entreprise: 3, ecole: 2 };

export const experiences = [
  { titre: 'Animatrice', detail: 'BAFA obtenu en 2022 à Rillieux' },
];

export const langues = [
  { nom: 'Français', niveau: 'Langue maternelle' },
  { nom: 'Anglais', niveau: 'B1' },
];

export const qualites = ['Imagination', 'Curiosité', "Goût de l'aventure"];
export const interets = ['Mode', 'Esthétique', 'Création'];

// Niveaux sur 100 : ce sont des valeurs de départ, ajuste les comme tu veux.
export const competences = [
  {
    categorie: 'Data et BI',
    items: [
      { nom: 'Power BI', niveau: 75 },
      { nom: 'DAX', niveau: 65 },
      { nom: 'Power Query M', niveau: 65 },
      { nom: 'SQL', niveau: 70 },
      { nom: 'Snowflake', niveau: 60 },
      { nom: 'Talend', niveau: 55 },
      { nom: 'Microsoft Fabric', niveau: 55 },
    ],
  },
  {
    categorie: 'Développement',
    items: [
      { nom: 'C#', niveau: 70 },
      { nom: '.NET', niveau: 65 },
      { nom: 'HTML', niveau: 80 },
      { nom: 'CSS', niveau: 75 },
      { nom: 'Tailwind', niveau: 60 },
      { nom: 'JavaScript', niveau: 60 },
      { nom: 'Python', niveau: 60 },
      { nom: 'Rust (bases)', niveau: 30 },
    ],
  },
  {
    categorie: 'Bases de données',
    items: [
      { nom: 'MySQL', niveau: 70 },
      { nom: 'DB2', niveau: 55 },
      { nom: 'Snowflake', niveau: 60 },
    ],
  },
  {
    categorie: 'Outils',
    items: [
      { nom: 'Git', niveau: 70 },
      { nom: 'GitHub', niveau: 70 },
      { nom: 'Docker', niveau: 50 },
      { nom: 'Jira', niveau: 65 },
      { nom: 'Notion', niveau: 75 },
      { nom: 'VS Code', niveau: 80 },
    ],
  },
];

export const nombreTechnologies = new Set(
  competences.flatMap((groupe) => groupe.items.map((item) => item.nom)),
).size;

export const transversales = [
  'Travail en équipe',
  'Autonomie',
  'Communication avec les métiers',
  'Rigueur et documentation',
  'Organisation en mode projet',
  'Apprentissage en continu',
];

// À COMPLÉTER : remplace le nom et la date de tes deux certifications Claude.
export const certifications = [
  { nom: 'Certification Claude 1', date: 'Nom et date à compléter' },
  { nom: 'Certification Claude 2', date: 'Nom et date à compléter' },
];

export const documents = [
  {
    id: 'cv',
    titre: 'CV',
    description: 'Mon parcours et mes expériences sur une page.',
    fichier: '/documents/cv.pdf',
  },
  // À REMETTRE quand tu auras ta fiche de compétences : dépose le PDF dans
  // public/documents/fiche_competences.pdf puis enlève les // des 6 lignes suivantes.
  // {
  //   id: 'fiche',
  //   titre: 'Fiche de compétences BTS SIO',
  //   description: 'Le détail des compétences travaillées pendant ma formation.',
  //   fichier: '/documents/fiche_competences.pdf',
  // },
  {
    id: 'e5',
    titre: 'Tableau de synthèse E5',
    description: "Mes réalisations en formation et en entreprise, reliées aux compétences du BTS SIO pour l'épreuve E5.",
    fichier: '/documents/tableau_synthese_e5.pdf',
  },
];

export const entreprise = {
  chiffres: [
    { valeur: '330+', label: 'magasins Grand Frais en France fin 2025' },
    { valeur: '10 000', label: 'salariés environ' },
    { valeur: '1992', label: "naissance d'Espace Fraîcheur, ancêtre de Grand Frais" },
    { valeur: '25', label: 'ouvertures de magasins environ prévues en 2026' },
  ],
  presentation: [
    "PROSOL est un groupe de distribution de produits frais basé à Chaponnay, dans le Rhône. Son histoire commence en 1992 avec Espace Fraîcheur, l'ancêtre de Grand Frais.",
    "Le chiffre d'affaires du groupe n'est pas publié pour 2025 : il est estimé entre 4,5 et 5 milliards d'euros. Le fonds Apollo a annoncé son entrée au capital comme actionnaire majoritaire fin 2025, et l'opération a été finalisée en mai 2026.",
  ],
  equipes: ['Data BI', 'Data Plateforme', 'Data RH', 'Data IA'],
  partenaires: 'le Desk, les RH et la Finance',
  environnement: [
    'Power BI', 'DAX', 'Power Query', 'Snowflake', 'DBeaver', 'Talend',
    'DB2', 'Microsoft Fabric', 'Git', 'Jira', 'Notion',
  ],
  // Photos du siège : dépose tes images (jpg, png ou webp) dans src/assets/images/entreprise/.
  // La galerie apparaît toute seule dès qu'il y a au moins une photo.
  photosLegende: 'Le siège de PROSOL à Chaponnay',
  apprentissages: [
    "L'alternance m'apprend à travailler sur de vrais besoins métier : comprendre ce qu'une équipe attend d'un chiffre avant de construire un rapport.",
    "Je progresse sur la modélisation, la qualité des données et la recette. J'apprends aussi à documenter et à versionner mon travail pour qu'il reste compréhensible par toute l'équipe.",
  ],
};

export const veille = {
  sujet: "Les nouveautés de l'IA dans le développement",
  intro: [
    "L'IA change la façon dont on écrit du code, dont on analyse les données et dont on protège les systèmes. Comme je suis entre le développement et la data, ce sujet touche directement mon quotidien et mon futur métier.",
    "Ma veille s'organise en quatre thèmes. Je récupère les nouveautés dans un agrégateur, je garde les sources fiables, puis je rédige de courtes synthèses pour retenir l'essentiel.",
  ],
  themes: [
    { id: 'assistants', nom: 'Assistants de code IA', detail: "Agents dans l'éditeur, génération et revue de code." },
    { id: 'data', nom: 'IA dans la data et la BI', detail: 'Copilot dans Power BI et Microsoft Fabric.' },
    { id: 'cyber', nom: 'IA et cybersécurité', detail: 'Nouvelles menaces et nouvelles défenses.' },
    { id: 'ethique', nom: 'Éthique et réglementation', detail: 'AI Act européen et usages responsables.' },
  ],
  sources: [
    { nom: 'Agrégateur RSS', detail: 'Feedly ou Inoreader pour réunir tous mes flux au même endroit.' },
    { nom: 'Newsletters', detail: "Un résumé régulier de l'actualité tech et data." },
    { nom: 'YouTube', detail: 'Des démonstrations pour voir les outils en action.' },
    { nom: 'Sites spécialisés', detail: "Des médias tech pour suivre les tendances et l'analyse." },
    { nom: 'Blogs officiels', detail: 'Les annonces des éditeurs, à la source.' },
  ],
};
