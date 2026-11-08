// La physique du bocal (Matter.js) et ses animations (GSAP).
// Le monde fait toujours 400 x 480 : 1 unité vaut 0,25cqw, donc pas de calcul au redimensionnement.
import Matter from 'matter-js';
import { gsap } from 'gsap';
import { navigate } from 'astro:transitions/client';

const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;

const LARGEUR = 400;
const TAILLE = 90;
const PAS = 1000 / 60;
const VITESSE_POUSSEE = 0.45; // en dessous, le curseur survole sans pousser

interface Piece {
  lien: HTMLElement;
  rot: HTMLElement;
  corps: Matter.Body;
  decalage: number;
}

// taille : la taille du bonbon dans le monde (90 pour un bonbon de page, moins pour le décor).
function creerCorps(forme: string, x: number, y: number, taille = TAILLE) {
  const options = { restitution: 0.45, friction: 0.08, frictionAir: 0.012, density: 0.0015 };
  const k = taille / TAILLE;
  if (forme === 'papillote') {
    return Bodies.rectangle(x, y, TAILLE * 0.92 * k, TAILLE * 0.52 * k, { ...options, chamfer: { radius: 18 * k } });
  }
  if (forme === 'sucette') {
    return Bodies.rectangle(x, y, TAILLE * 0.66 * k, TAILLE * 0.98 * k, { ...options, chamfer: { radius: 22 * k } });
  }
  if (forme === 'berlingot') return Bodies.polygon(x, y, 3, TAILLE * 0.44 * k, options);
  return Bodies.circle(x, y, TAILLE * (forme === 'rond' ? 0.4 : 0.335) * k, options);
}

// Un mur entre deux points, épaissi vers l'extérieur du bocal.
function mur(x1: number, y1: number, x2: number, y2: number) {
  const epaisseur = 60;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const longueur = Math.hypot(dx, dy);
  let nx = -dy / longueur;
  let ny = dx / longueur;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  if ((mx - 200) * nx + (my - 280) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  return Bodies.rectangle(mx + (nx * epaisseur) / 2, my + (ny * epaisseur) / 2, longueur + 24, epaisseur, {
    isStatic: true,
    angle: Math.atan2(dy, dx),
    friction: 0.1,
    restitution: 0.3,
  });
}

export async function lancerBocal(scene: HTMLElement) {
  const moteur = Engine.create({ enableSleeping: true });
  const monde = moteur.world;
  const couvercle = scene.querySelector<SVGGElement>('[data-couvercle]')!;
  const boutonSecouer = document.querySelector<HTMLButtonElement>('[data-secouer]');
  const boutonInclinaison = document.querySelector<HTMLButtonElement>('[data-inclinaison]');
  const nettoyages: (() => void)[] = [];

  const ecouter = <T extends Event>(
    cible: EventTarget,
    type: string,
    action: (e: T) => void,
    options?: AddEventListenerOptions,
  ) => {
    cible.addEventListener(type, action as EventListener, options);
    nettoyages.push(() => cible.removeEventListener(type, action as EventListener, options));
  };

  // Les parois suivent le dessin du bocal.
  Composite.add(monde, [
    mur(100, 60, 100, 100),
    mur(300, 60, 300, 100),
    mur(100, 100, 44, 170),
    mur(300, 100, 356, 170),
    mur(44, 170, 44, 420),
    mur(356, 170, 356, 420),
    mur(44, 420, 84, 460),
    mur(356, 420, 316, 460),
    mur(84, 460, 316, 460),
  ]);
  const plafond = Bodies.rectangle(200, 34, 240, 60, { isStatic: true });

  // Les bonbons de décor d'abord, au fond, puis les bonbons de page par dessus.
  const elements = [...scene.querySelectorAll<HTMLElement>('.bonbon')].sort(
    (a, b) => Number(b.classList.contains('deco')) - Number(a.classList.contains('deco')),
  );
  const pieces: Piece[] = elements.map((lien) => {
    const forme = lien.dataset.forme ?? 'rond';
    return {
      lien,
      rot: lien.querySelector<HTMLElement>('.bonbon-rot')!,
      corps: creerCorps(forme, 200, -60, Number(lien.dataset.taille) || TAILLE),
      decalage: forme === 'berlingot' ? -Math.PI / 2 : 0,
    };
  });

  const afficher = (p: Piece) => {
    const { x, y } = p.corps.position;
    p.lien.style.transform = `translate3d(${x / 4}cqw,${y / 4}cqw,0)`;
    p.rot.style.transform = `rotate(${p.corps.angle + p.decalage}rad)`;
  };
  const reveiller = () => pieces.forEach((p) => Sleeping.set(p.corps, false));

  // Boucle : elle ne tourne que si le bocal est visible et l'onglet affiché.
  let visible = true;
  let idBoucle = 0;
  let dernier = 0;
  let reserve = 0;

  const boucle = (temps: number) => {
    idBoucle = requestAnimationFrame(boucle);
    reserve += Math.min(temps - (dernier || temps), 50);
    dernier = temps;
    while (reserve >= PAS) {
      Engine.update(moteur, PAS);
      reserve -= PAS;
    }
    for (const p of pieces) {
      if (!Composite.get(monde, p.corps.id, 'body')) continue;
      const { x, y } = p.corps.position;
      if (x < 0 || x > LARGEUR || y > 520) {
        Body.setPosition(p.corps, { x: 200, y: 200 });
        Body.setVelocity(p.corps, { x: 0, y: 0 });
      }
      afficher(p);
    }
  };
  const actualiser = () => {
    cancelAnimationFrame(idBoucle);
    idBoucle = 0;
    if (visible && !document.hidden) {
      dernier = 0;
      idBoucle = requestAnimationFrame(boucle);
    }
  };
  const observateur = new IntersectionObserver((e) => {
    visible = e[0]?.isIntersecting ?? false;
    actualiser();
  });
  observateur.observe(scene);
  ecouter(document, 'visibilitychange', actualiser);

  // Remplissage : le couvercle s'ouvre, les bonbons tombent un par un.
  const ouvrir = (duree = 0.4) =>
    gsap.to(couvercle, { rotation: -24, x: -26, y: -30, svgOrigin: '84 64', duration: duree, ease: 'back.out(1.6)' });
  const fermer = () => gsap.to(couvercle, { rotation: 0, x: 0, y: 0, duration: 0.4, ease: 'bounce.out' });

  const remplissage = gsap.timeline();
  remplissage.add(ouvrir());
  pieces.forEach((p, i) => {
    remplissage.call(
      () => {
        Body.setPosition(p.corps, { x: 176 + (i % 4) * 16, y: 14 });
        Body.setAngle(p.corps, (i - 6) * 0.3);
        Body.setVelocity(p.corps, { x: (i % 2 ? 1 : -1) * 1.2, y: 3 });
        Composite.add(monde, p.corps);
        afficher(p);
        p.lien.classList.add('tombe');
      },
      undefined,
      0.35 + i * 0.17,
    );
  });
  remplissage.call(() => {
    Composite.add(monde, plafond);
    fermer();
  }, undefined, '+=0.9');

  // Pousser avec le curseur : seul un geste rapide déplace les bonbons, donc on peut
  // survoler lentement un bonbon et cliquer dessus sans qu'il s'enfuie.
  const versMonde = (e: PointerEvent) => {
    const zone = scene.getBoundingClientRect();
    const k = LARGEUR / zone.width;
    return { x: (e.clientX - zone.left) * k, y: (e.clientY - zone.top) * k };
  };
  let precedent: { x: number; y: number; t: number } | null = null;
  let saisie: { piece: Piece; lien: Matter.Constraint; x: number; y: number; bouge: boolean } | null = null;
  let ignorerClic = false;

  ecouter<PointerEvent>(scene, 'pointermove', (e) => {
    const point = versMonde(e);
    if (saisie) {
      if (Math.hypot(point.x - saisie.x, point.y - saisie.y) > 6) saisie.bouge = true;
      saisie.lien.pointA = point;
      Sleeping.set(saisie.piece.corps, false);
    } else if (precedent && e.pointerType === 'mouse') {
      const dt = Math.max(e.timeStamp - precedent.t, 1);
      const vx = (point.x - precedent.x) / dt;
      const vy = (point.y - precedent.y) / dt;
      if (Math.hypot(vx, vy) > VITESSE_POUSSEE) {
        for (const p of pieces) {
          const distance = Math.hypot(p.corps.position.x - point.x, p.corps.position.y - point.y);
          if (distance < 75 && Composite.get(monde, p.corps.id, 'body')) {
            Sleeping.set(p.corps, false);
            Body.applyForce(p.corps, p.corps.position, {
              x: vx * 0.012 * p.corps.mass * 0.2,
              y: vy * 0.012 * p.corps.mass * 0.2,
            });
          }
        }
      }
    }
    precedent = { ...point, t: e.timeStamp };
  });
  ecouter(scene, 'pointerleave', () => (precedent = null));

  // Attraper un bonbon, à la souris ou au doigt.
  const lacher = () => {
    if (!saisie) return;
    Composite.remove(monde, saisie.lien);
    ignorerClic = saisie.bouge;
    saisie = null;
  };
  ecouter(window, 'pointerup', lacher);
  ecouter(window, 'pointercancel', lacher);

  let enVol = false;

  for (const p of pieces) {
    ecouter<PointerEvent>(p.lien, 'pointerdown', (e) => {
      if (enVol || e.button !== 0 || !Composite.get(monde, p.corps.id, 'body')) return;
      const point = versMonde(e);
      const lien = Constraint.create({ pointA: point, bodyB: p.corps, stiffness: 0.12, damping: 0.1, length: 0 });
      Composite.add(monde, lien);
      saisie = { piece: p, lien, ...point, bouge: false };
      Sleeping.set(p.corps, false);
    });
    ecouter<DragEvent>(p.lien, 'dragstart', (e) => e.preventDefault());
    if (!(p.lien instanceof HTMLAnchorElement)) continue;
    const lienPage = p.lien;
    ecouter<MouseEvent>(lienPage, 'click', (e) => {
      if (ignorerClic) {
        ignorerClic = false;
        e.preventDefault();
        return;
      }
      // Ctrl ou Cmd + clic : le lien s'ouvre normalement dans un nouvel onglet.
      if (e.metaKey || e.ctrlKey || e.shiftKey || enVol) return;
      e.preventDefault();
      envol(p, lienPage);
    });
  }

  // Le clic : le couvercle s'ouvre, le bonbon s'envole, se déballe, et on change de page.
  function envol(p: Piece, lienPage: HTMLAnchorElement) {
    enVol = true;
    lacher();
    Composite.remove(monde, [p.corps, plafond]);
    p.lien.classList.add('en-vol');
    const svg = p.lien.querySelector<SVGElement>('.bonbon-svg')!;
    svg.style.viewTransitionName = 'bonbon-page';
    const etat = { x: p.corps.position.x, y: p.corps.position.y, a: p.corps.angle + p.decalage, s: 1 };
    const dessiner = () => {
      p.lien.style.transform = `translate3d(${etat.x / 4}cqw,${etat.y / 4}cqw,0) scale(${etat.s})`;
      p.rot.style.transform = `rotate(${etat.a}rad)`;
    };
    gsap
      .timeline({ onComplete: () => navigate(lienPage.href) })
      .add(ouvrir(0.3))
      .to(etat, { x: 200, y: 110, a: 0, s: 1.25, duration: 0.4, ease: 'power2.inOut', onUpdate: dessiner }, 0.1)
      .to(etat, { y: -24, s: 1.8, duration: 0.4, ease: 'power2.out', onUpdate: dessiner })
      .call(() => svg.classList.add('deballe'))
      .to({}, { duration: 0.32 });
  }

  // Secouer : le bocal tremble et tous les bonbons rebondissent.
  if (boutonSecouer) {
    boutonSecouer.hidden = false;
    ecouter(boutonSecouer, 'click', () => {
      reveiller();
      gsap.fromTo(
        scene,
        { x: -7, rotation: -1.2 },
        {
          x: 7,
          rotation: 1.2,
          duration: 0.06,
          repeat: 9,
          yoyo: true,
          ease: 'sine.inOut',
          onComplete: () => gsap.set(scene, { clearProps: 'all' }),
        },
      );
      for (const p of pieces) {
        if (!Composite.get(monde, p.corps.id, 'body')) continue;
        Body.setVelocity(p.corps, { x: (Math.random() - 0.5) * 12, y: -7 - Math.random() * 6 });
        Body.setAngularVelocity(p.corps, (Math.random() - 0.5) * 0.4);
      }
    });
  }

  // Inclinaison du téléphone. Sur iPhone, Safari exige un geste de l'utilisateur.
  const incliner = (e: DeviceOrientationEvent) => {
    const x = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 40));
    const y = Math.max(0.3, Math.min(1, (e.beta ?? 60) / 60));
    if (Math.abs(x - moteur.gravity.x) > 0.04) reveiller();
    moteur.gravity.x = x;
    moteur.gravity.y = y;
  };
  const orientation = window.DeviceOrientationEvent as unknown as
    | { requestPermission?: () => Promise<string> }
    | undefined;
  const tactile = matchMedia('(pointer: coarse)').matches;
  if (tactile && orientation?.requestPermission && boutonInclinaison) {
    boutonInclinaison.hidden = false;
    ecouter(boutonInclinaison, 'click', async () => {
      const reponse = await orientation.requestPermission!().catch(() => 'denied');
      boutonInclinaison.hidden = true;
      if (reponse === 'granted') ecouter(window, 'deviceorientation', incliner);
    });
  } else if (tactile && orientation) {
    ecouter(window, 'deviceorientation', incliner);
  }

  return () => {
    remplissage.kill();
    observateur.disconnect();
    cancelAnimationFrame(idBoucle);
    nettoyages.forEach((n) => n());
    Composite.clear(monde, false);
    Engine.clear(moteur);
  };
}
