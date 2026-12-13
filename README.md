# Portfolio de Myriam DRISS

Site vitrine en forme de confiserie de nuit : un bocal en verre plein de bonbons, construit avec Astro, TypeScript et Tailwind CSS.
Adresse finale : https://mimi-dr.github.io

## Lancer le site sur ton ordinateur

Il faut Node 24 ou plus (`node -v` pour vérifier).

```bash
npm install      # une seule fois, installe les dépendances
npm run dev      # ouvre le site sur http://localhost:4321, mis à jour à chaque sauvegarde
npm run build    # construit la version finale dans dist/
npm run check    # vérifie les erreurs de code
```

## Modifier mes informations

| Je veux changer | Fichier |
|---|---|
| Nom, titre, mail, liens, parcours, compétences, certifications | `src/data/site.ts` |
| Textes de la page Entreprise et de la veille | `src/data/site.ts` |
| Nom, forme, couleur ou position d'un bonbon, ordre du menu | `src/data/bonbons.ts` |
| Bonbon et couleur de chaque catégorie de projet | `src/data/categories.ts` |
| Couleurs du site | `src/styles/tokens.css` |

## Remplacer les images et les documents

- Ma photo : remplace `src/assets/images/photo.jpg` en gardant le même nom.
- Les captures : tant qu'un projet n'a pas de capture, une couverture est dessinée avec le bonbon de sa catégorie.
  Pour mettre une vraie capture, crée le dossier `src/assets/images/projets/`, ajoutes y l'image, puis ajoute la ligne `capture:` dans le fichier du projet.
- Les photos du siège (page Entreprise) : dépose tes images dans `src/assets/images/entreprise/`. La galerie apparaît toute seule dès qu'il y a une photo, et les photos sont rangées par ordre alphabétique de leur nom (`01-facade.jpg`, `02-accueil.jpg`...).
- Les PDF : remplace les fichiers de `public/documents/` en gardant les mêmes noms.

Les images sont dans `src/assets/` et pas dans `public/`, car Astro n'optimise que les images de `src/`.

## Ajouter un projet

Crée un fichier dans `src/content/projets/`. Son nom devient l'adresse de la page :
`mon-projet.md` donne `/projets/mon-projet/`.

```markdown
---
titre: Mon projet
description: Une phrase courte pour la carte.
categories: [Développement]
technologies: [Python, SQL]
ordre: 11
capture: ../../assets/images/projets/mon-projet.jpg
github: "https://github.com/mimi-dr/mon-projet"
competencesBTS:
  - Gérer les données
---

## Contexte

Mon texte.

## Objectifs

## Réalisation
```

- `categories` : Développement, Data et BI, Cybersécurité ou Créatif.
- `ordre` : le plus grand nombre est le projet le plus récent. Les 3 plus grands sont affichés sur l'accueil.
- `capture` : facultatif, une couverture dessinée est utilisée sinon.
- `captures` : facultatif, une liste d'images pour la galerie de la page détaillée.
- `github` : laisse `""` tant que le lien n'est pas prêt.
- `noteCode` : remplace le lien quand le code ne doit pas être publié.
- `brouillon: true` : affiche « Fiche en cours de rédaction ». Enlève cette ligne quand la fiche est finie.
- `entreprise: true` : affiche aussi le projet sur la page Entreprise.

## Ajouter un article de veille

Crée un fichier dans `src/content/veille/`, puis supprime les fichiers `exemple-...` quand ils ne servent plus.

```markdown
---
titre: Mon article
description: Une phrase de résumé.
date: 2026-11-20
theme: assistants
---

Mon texte.
```

`theme` vaut `assistants`, `data`, `cyber` ou `ethique`.

## Règles à respecter

- **Projets d'entreprise** : aucune donnée réelle, aucun nom de collègue, aucun nom de serveur ou de table, aucune capture d'un outil interne. Utilise seulement des maquettes avec de fausses données.
- **TP ver réseau** : ne jamais publier le code ni de détail technique réutilisable.
- **Écriture** : pas de tiret ni de tiret long comme ponctuation dans les textes du site.

## Publier

Chaque `git push` sur la branche `main` lance `.github/workflows/deploy.yml`, qui construit et publie le site.
Le dépôt doit s'appeler `mimi-dr.github.io`, et dans Settings > Pages, la source doit être GitHub Actions.

## La chasse aux bonbons dorés

Chaque page cache un bonbon doré (`<BonbonDore id="..." />`). Le compteur dans l'en-tête suit la récolte, gardée dans le navigateur du visiteur.
Quand les 7 sont trouvés, une fenêtre de félicitations s'ouvre avec un lien pour t'écrire.
Si tu déplaces un bonbon doré, garde un seul bonbon par page, avec l'`id` de la page.

## Comment le bocal fonctionne

- `src/components/bocal/Bocal.astro` : le bocal en verre. Les 7 bonbons de page sont de vrais liens, les bonbons de décor bougent sans mener nulle part.
- `src/components/bonbons/Friandise.astro` : le dessin d'un bonbon (papillote, rond, sucette, berlingot), réutilisé partout.
- `src/scripts/bocal/index.ts` : attend que le bocal soit visible avant de charger les bibliothèques.
- `src/scripts/bocal/physique.ts` : la physique avec Matter.js et les animations avec GSAP.
