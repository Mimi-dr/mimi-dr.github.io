---
titre: GSB Ordonnance
description: Application de gestion d'ordonnances en C# .NET 8, avec authentification sécurisée et export PDF. Projet présenté à l'épreuve E6.
categories: [Développement]
technologies: [C#, .NET 8, WinForms, MySQL, Docker, BCrypt, QuestPDF]
ordre: 10
github: ""
competencesBTS:
  - Concevoir et développer une solution applicative
  - Gérer les données
  - Assurer la cybersécurité d'une solution applicative et de son développement
  - Travailler en mode projet
---

## Contexte

GSB Ordonnance est l'application que j'ai présentée à l'épreuve E6 du BTS SIO. C'est une application de bureau développée en C# avec .NET 8 et WinForms.

## Objectifs

- Structurer le code avec une architecture MVC claire.
- Sécuriser l'accès à l'application.
- Garantir la fiabilité des données enregistrées.
- Produire des documents PDF depuis l'application.

## Réalisation

- Architecture MVC en C# .NET 8 avec WinForms.
- Base de données MySQL exécutée sous Docker.
- Authentification avec des mots de passe hachés par BCrypt.
- Transactions ACID pour garder des données cohérentes.
- Export PDF avec QuestPDF.
