---
titre: TP ver réseau en Rust
description: Travail pratique en environnement de laboratoire isolé, pour comprendre comment une menace se propage et comment s'en protéger.
categories: [Cybersécurité]
technologies: [Rust, Environnement de laboratoire]
ordre: 4
capture: ../../assets/images/projets/rust/propagation.png
captures:
  - ../../assets/images/projets/rust/propagation.png
  - ../../assets/images/projets/rust/main-rs.png
  - ../../assets/images/projets/rust/docker-compose.png
  - ../../assets/images/projets/rust/dockerfile-attacker.png
  - ../../assets/images/projets/rust/dockerfile-target.png
noteCode: Code non publié, par choix de sécurité
competencesBTS:
  - Garantir la disponibilité, l'intégrité et la confidentialité des services
---

## Contexte

Ce TP a été réalisé uniquement dans un environnement de laboratoire. Pour des raisons de sécurité, je présente ici la démarche et ce que j'ai appris, et le code n'est pas publié.

## Démarche

Comprendre une attaque de l'intérieur permet de mieux s'en défendre. L'exercice consistait à étudier le fonctionnement d'un ver réseau dans un cadre fermé et encadré, sans aucun contact avec un système réel.

## Ce que j'ai appris

- Pourquoi un environnement isolé est indispensable pour ce type de travail.
- Pourquoi la sécurité d'un réseau dépend aussi de ses mises à jour et de sa segmentation.
- Les bases du langage Rust.
- La responsabilité qui accompagne ces connaissances.
