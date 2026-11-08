// Définit les champs d'un projet et d'un article de veille.
// Si un champ obligatoire manque dans un fichier Markdown, le build l'indique clairement.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projets = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projets' }),
  schema: ({ image }) =>
    z.object({
      titre: z.string(),
      description: z.string(),
      categories: z.array(z.enum(['Développement', 'Data et BI', 'Cybersécurité', 'Créatif'])).min(1),
      technologies: z.array(z.string()),
      // Plus le nombre est grand, plus le projet est récent : il remonte en premier.
      ordre: z.number(),
      capture: image().optional(),
      captures: z.array(image()).default([]),
      // Laisse vide tant que le lien n'est pas prêt.
      github: z.string().default(''),
      // Remplace le lien GitHub quand le code ne doit pas être publié.
      noteCode: z.string().optional(),
      competencesBTS: z.array(z.string()).default([]),
      entreprise: z.boolean().default(false),
      // true : affiche la mention « Fiche en cours de rédaction ».
      brouillon: z.boolean().default(false),
    }),
});

const veille = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/veille' }),
  schema: z.object({
    titre: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    theme: z.enum(['assistants', 'data', 'cyber', 'ethique']),
    // true : affiche le badge « Exemple ». Passe à false sur tes vrais articles.
    exemple: z.boolean().default(false),
  }),
});

export const collections = { projets, veille };
