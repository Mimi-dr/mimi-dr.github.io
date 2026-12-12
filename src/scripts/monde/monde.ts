// LE MONDE 3D : l'univers sombre où flottent les îles.
// Il est créé une seule fois et reste affiché pendant qu'on change de page (transition:persist),
// ce qui permet aux îles de bouger d'une page à l'autre sans coupure.
//
// Les grands moments :
//  - arrivée sur une page : l'île apparaît au premier plan, puis recule et laisse place au contenu ;
//  - page suivante : l'île tourne de 180° vers la droite et laisse place à la nouvelle île ;
//  - accueil : vol de caméra entre les îles, puis elles se réunissent en cercle qui tourne.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { navigate } from 'astro:transitions/client';
import { ileAccueil, iles, ilePourChemin, toutesLesIles, type Ile } from '../../data/iles';
import { halo, ileProvisoire } from './fabrique';

const calmer = matchMedia('(prefers-reduced-motion: reduce)');
const html = document.documentElement;

// ---------- Une île ----------
class Ile3D {
  racine = new THREE.Group(); // position dans le monde
  flotte = new THREE.Group(); // le léger flottement
  modele = new THREE.Group(); // le dessin de l'île (provisoire ou vrai modèle)
  halo: THREE.Sprite;
  zone: THREE.Mesh; // zone cliquable invisible
  phase: number;
  eclat = 0.55; // force du halo
  survol = 0; // 0 à 1, animé au survol
  constructor(public data: Ile, index: number) {
    this.phase = index * 1.7;
    this.racine.add(this.flotte);
    this.flotte.add(this.modele);
    this.modele.add(ileProvisoire(data.couleur));
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: halo(),
        color: new THREE.Color(data.couleur),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: this.eclat,
      }),
    );
    this.halo.scale.setScalar(6.2);
    this.halo.position.set(0, 0.05, -0.9);
    this.halo.renderOrder = -1;
    this.flotte.add(this.halo);
    this.zone = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.zone.userData.ile = this;
    this.flotte.add(this.zone);
    this.racine.visible = false;
  }

  remplacerModele(objet: THREE.Object3D) {
    // On ramène le vrai modèle à la même taille que l'île provisoire (2,4 unités) et on le centre.
    const boite = new THREE.Box3().setFromObject(objet);
    const taille = boite.getSize(new THREE.Vector3());
    const centre = boite.getCenter(new THREE.Vector3());
    const echelle = 2.5 / Math.max(taille.x, taille.y, taille.z);
    const porte = new THREE.Group();
    objet.position.sub(centre);
    porte.add(objet);
    porte.scale.setScalar(echelle);
    this.modele.clear();
    this.modele.add(porte);
  }

  animer(t: number, actif: boolean) {
    const p = this.phase;
    this.flotte.position.y = Math.sin(t * 0.75 + p) * 0.07;
    this.flotte.rotation.z = Math.sin(t * 0.5 + p) * 0.025;
    this.flotte.rotation.x = Math.sin(t * 0.42 + p * 0.7) * 0.02;
    this.modele.rotation.y = Math.sin(t * 0.22 + p) * 0.12;
    const pulse = actif ? 0.06 * Math.sin(t * 1.4 + p) : 0;
    const mat = this.halo.material as THREE.SpriteMaterial;
    mat.opacity = this.eclat * (1 + pulse) + this.survol * 0.35;
    const s = 1 + this.survol * 0.08;
    this.flotte.scale.setScalar(s);
  }
}

// ---------- Les réglages selon la taille de l'écran ----------
function format() {
  const l = innerWidth;
  const h = innerHeight;
  const portrait = l / h < 0.85;
  const tablette = !portrait && l < 1100;
  return {
    portrait,
    camPage: new THREE.Vector3(0, 0.25, portrait ? 10 : 7.4),
    // Où l'île se range pendant qu'on lit la page.
    fond: portrait ? new THREE.Vector3(2.7, 2.2, -11) : tablette ? new THREE.Vector3(1.9, 0.7, -5.5) : new THREE.Vector3(2.9, 0.35, -4.6),
    camAccueil: portrait ? new THREE.Vector3(0, 5.2, 20) : new THREE.Vector3(0, 3.7, 13.8),
    rayon: portrait ? 4.1 : 5.3,
  };
}

// Les positions des îles éparpillées dans l'espace, pour le vol d'introduction.
const EPARPILLE = [
  new THREE.Vector3(0.6, -1.8, 1.2),
  new THREE.Vector3(6, -0.5, 14),
  new THREE.Vector3(-3.6, 1.3, 5),
  new THREE.Vector3(2.6, -1.1, -6),
  new THREE.Vector3(-8, 0, -6),
  new THREE.Vector3(-1, 3, -15),
  new THREE.Vector3(9, 1, -2),
  new THREE.Vector3(5, 4.2, 6),
];
// Le trajet de la caméra pendant le vol : elle passe entre les îles et finit face au cercle.
const VOL = [
  new THREE.Vector3(0, 10, 48),
  new THREE.Vector3(2, 4, 24),
  new THREE.Vector3(2, 2, 9.5),
  new THREE.Vector3(-3, -0.4, -1.2),
  new THREE.Vector3(-4.2, 2, -11),
  new THREE.Vector3(4, 3.4, -9.5),
  new THREE.Vector3(10.5, 3.4, 4),
];

type Mode = 'vide' | 'page' | 'accueil';

class Monde {
  rendu: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  regard = new THREE.Vector3(); // le point que la caméra regarde
  iles = new Map<string, Ile3D>();
  liste: Ile3D[] = [];
  mode: Mode = 'vide';
  courante: Ile3D | null = null;
  etat: 'devant' | 'fond' | 'transition' = 'transition';
  angleAnneau = 0;
  vitesseAnneau = 0;
  convergence = 1; // 0 : îles éparpillées, 1 : îles en cercle
  libre = false; // true : les îles de l'accueil sont animées à la main (départ vers une page)
  depart = new Map<Ile3D, THREE.Vector3>();
  defilement = 0;
  horloge = new THREE.Clock();
  souris = new THREE.Vector2(0, 0);
  // Où vise la souris pour le survol des îles (hors écran tant qu'aucune vraie souris n'a bougé : sur téléphone, pas d'étiquette fantôme).
  vise = new THREE.Vector2(9, 9);
  rayons = new THREE.Raycaster();
  survolee: Ile3D | null = null;
  etoiles: THREE.Points;
  poussiere: THREE.Points;
  lumiere: THREE.PointLight;
  intro: gsap.core.Timeline | null = null;
  etiquette = document.getElementById('monde-etiquette');
  conteneur = document.getElementById('monde')!;

  constructor(canvas: HTMLCanvasElement) {
    this.rendu = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.rendu.setClearColor(0x000000, 0);
    this.rendu.outputColorSpace = THREE.SRGBColorSpace;
    this.rendu.toneMapping = THREE.ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.05;
    this.reglerDefinition();

    const pmrem = new THREE.PMREMGenerator(this.rendu);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    this.scene.fog = new THREE.FogExp2(0x07050f, 0.018);

    this.scene.add(new THREE.HemisphereLight(0xc9b8ff, 0x1a0f2a, 1.0));
    const cle = new THREE.DirectionalLight(0xfff1e6, 1.9);
    cle.position.set(4, 7, 6);
    this.scene.add(cle);
    this.lumiere = new THREE.PointLight(0xffffff, 18, 14, 2);
    this.lumiere.position.set(-2.5, 1.5, 2.5);
    this.scene.add(this.lumiere);

    this.etoiles = this.nuageDePoints(1600, 60, 150, 0.9, 0xe9dcff);
    this.poussiere = this.nuageDePoints(260, 3, 16, 0.12, 0xffffff);
    this.scene.add(this.etoiles, this.poussiere);

    toutesLesIles.forEach((data, i) => {
      const ile = new Ile3D(data, i);
      this.iles.set(data.id, ile);
      this.liste.push(ile);
      this.scene.add(ile.racine);
    });

    this.redimensionner();
    addEventListener('resize', () => this.redimensionner());
    addEventListener('scroll', () => (this.defilement = scrollY), { passive: true });
    addEventListener('pointermove', (e) => {
      this.souris.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      if (e.pointerType === 'mouse') this.vise.copy(this.souris);
    });
    document.documentElement.addEventListener('pointerleave', () => this.vise.set(9, 9));
    canvas.addEventListener('click', (e) => {
      this.souris.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      this.vise.copy(this.souris);
      this.survoler();
      this.cliquer();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.horloge.getDelta();
    });
    this.boucle();
    this.chargerModeles();
  }

  nuageDePoints(n: number, rMin: number, rMax: number, taille: number, couleur: number) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = rMin + Math.random() * (rMax - rMin);
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * s * r, u * r * 0.7, Math.sin(a) * s * r], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: taille,
        map: halo(),
        color: couleur,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    );
  }

  reglerDefinition() {
    // Une définition raisonnable garde les animations fluides, même sur un ordinateur modeste.
    const max = innerWidth < 800 ? 1.5 : 1.75;
    this.rendu.setPixelRatio(Math.min(devicePixelRatio || 1, max));
  }

  redimensionner() {
    this.reglerDefinition();
    this.rendu.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    // Après un changement de taille, on replace tout de suite les éléments au repos.
    if (this.mode === 'page' && this.courante && this.etat === 'fond') this.courante.racine.position.copy(format().fond);
    if (this.mode === 'page' && this.etat !== 'transition') this.camera.position.copy(format().camPage);
    if (this.mode === 'accueil' && !this.intro) this.camera.position.copy(format().camAccueil);
  }

  async chargerModeles() {
    let dispo: string[] = [];
    try {
      dispo = JSON.parse(this.conteneur.dataset.modeles ?? '[]');
    } catch {
      dispo = [];
    }
    if (!dispo.length) return;
    const chargeur = new GLTFLoader();
    chargeur.setMeshoptDecoder(MeshoptDecoder);
    // On commence par l'île affichée, puis les autres, une par une, pour ne pas ralentir la page.
    const ordre = [...this.liste].sort((a, b) => (a === this.courante ? -1 : b === this.courante ? 1 : 0));
    for (const ile of ordre) {
      if (!dispo.includes(ile.data.id)) continue;
      try {
        const gltf = await chargeur.loadAsync(ile.data.modele);
        ile.remplacerModele(gltf.scene);
      } catch {
        // L'île provisoire reste affichée.
      }
    }
  }

  // ---------- Couleur du halo de fond (CSS) ----------
  teinter(ile: Ile) {
    this.conteneur.style.setProperty('--halo', ile.couleur);
    this.lumiere.color.set(ile.couleur);
  }

  montrerContenu(oui: boolean) {
    html.classList.toggle('contenu-visible', oui);
  }

  cacherTout(sauf: Ile3D[] = []) {
    this.liste.forEach((i) => (i.racine.visible = sauf.includes(i)));
  }

  // ---------- Positions de l'anneau de l'accueil ----------
  posAnneau(ile: Ile3D, angle: number, cible = new THREE.Vector3()) {
    if (ile.data.id === 'accueil') return cible.set(0, 0.25, 0);
    const i = iles.findIndex((x) => x.id === ile.data.id);
    const a = (i / iles.length) * Math.PI * 2 + angle;
    const r = format().rayon;
    return cible.set(Math.sin(a) * r, Math.sin(i * 1.3) * 0.35, Math.cos(a) * r);
  }

  // ---------- Arrivée sur une page ----------
  surPage(chemin: string) {
    const data = ilePourChemin(chemin);
    const ile = this.iles.get(data.id)!;
    html.classList.add('monde-actif');
    html.classList.toggle('monde-accueil', data.id === 'accueil');
    this.conteneur.classList.toggle('cliquable', data.id === 'accueil');
    this.teinter(data);

    if (data.id === 'accueil') {
      if (this.mode !== 'accueil') this.lancerAccueil();
      else this.montrerContenu(true);
      return;
    }

    const f = format();
    if (this.mode === 'page' && this.courante === ile && this.etat === 'fond') {
      // Même île (par exemple d'un projet à un autre) : seul le contenu change.
      this.montrerContenu(true);
      return;
    }
    const dejaDevant = this.mode === 'page' && this.courante === ile && this.etat === 'devant';
    this.mode = 'page';
    this.courante = ile;
    this.cacherTout([ile]);
    ile.racine.visible = true;

    if (calmer.matches) {
      ile.racine.position.copy(f.fond);
      ile.racine.rotation.set(0, 0, 0);
      ile.racine.scale.setScalar(1);
      this.camera.position.copy(f.camPage);
      this.regard.set(0, 0, 0);
      this.etat = 'fond';
      this.montrerContenu(true);
      return;
    }

    const tl = gsap.timeline();
    if (!dejaDevant) {
      // Première arrivée : l'île surgit au premier plan.
      this.camera.position.copy(f.camPage);
      this.regard.set(0, 0, 0);
      ile.racine.position.set(0, -0.6, 2.5);
      ile.racine.rotation.set(0, -0.9, 0);
      ile.racine.scale.setScalar(0.15);
      ile.eclat = 0;
      tl.to(ile.racine.position, { x: 0, y: 0, z: 0, duration: 1.5, ease: 'power3.out' }, 0)
        .to(ile.racine.rotation, { y: 0, duration: 1.8, ease: 'power3.out' }, 0)
        .to(ile.racine.scale, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'back.out(1.3)' }, 0)
        .to(ile, { eclat: 0.6, duration: 1.6, ease: 'sine.out' }, 0.1);
    }
    // Un temps au premier plan, puis l'île recule et le contenu arrive.
    this.etat = 'devant';
    tl.add(() => {
      this.etat = 'transition';
      this.montrerContenu(true);
    }, dejaDevant ? 0.55 : 1.9)
      .to(ile.racine.position, { x: f.fond.x, y: f.fond.y, z: f.fond.z, duration: 1.7, ease: 'power2.inOut' }, '<')
      .to(ile.racine.rotation, { y: -0.35, duration: 1.7, ease: 'power2.inOut' }, '<')
      .to(ile, { eclat: 0.75, duration: 1.7 }, '<')
      .add(() => (this.etat = 'fond'));
  }

  // ---------- Départ d'une page (avant que la nouvelle page arrive) ----------
  quitter(chemin: string): Promise<void> {
    const vers = this.iles.get(ilePourChemin(chemin).id)!;
    const de = this.mode === 'page' ? this.courante : null;
    if (!this.intro && de === vers) {
      this.montrerContenu(false);
      return new Promise((r) => setTimeout(r, 300));
    }
    this.montrerContenu(false);
    this.passerIntro();
    if (calmer.matches) return new Promise((r) => setTimeout(r, 250));

    if (vers.data.id === 'accueil') return this.versAccueil();
    if (this.mode === 'accueil') return this.depuisAccueil(vers);
    if (de) return this.tourner(de, vers);
    return Promise.resolve();
  }

  // L'île tourne de 180° vers la droite et laisse place à la suivante.
  tourner(de: Ile3D, vers: Ile3D): Promise<void> {
    const f = format();
    const centre = new THREE.Vector3(0, 0, -2.6);
    const r = 2.6;
    vers.racine.visible = true;
    vers.eclat = 0;
    vers.racine.scale.setScalar(0.75);
    const etat = { phi: 0 };
    const placer = () => {
      const p = etat.phi;
      de.racine.position.set(centre.x + Math.sin(p) * r, centre.y, centre.z + Math.cos(p) * r);
      de.racine.rotation.y = p;
      vers.racine.position.set(centre.x + Math.sin(p + Math.PI) * r, centre.y, centre.z + Math.cos(p + Math.PI) * r);
      vers.racine.rotation.y = p - Math.PI;
    };
    this.etat = 'transition';
    return new Promise((fini) => {
      gsap
        .timeline({ onComplete: () => {
          de.racine.visible = false;
          de.racine.scale.setScalar(1);
          this.courante = vers;
          this.etat = 'devant';
          fini();
        } })
        // L'île revient au centre de la scène.
        .to(de.racine.position, { x: 0, y: 0, z: 0, duration: 0.6, ease: 'power2.inOut' })
        .to(de.racine.rotation, { y: 0, duration: 0.6, ease: 'power2.inOut' }, '<')
        .to(this.camera.position, { x: f.camPage.x, y: f.camPage.y, z: f.camPage.z, duration: 0.6, ease: 'power2.inOut' }, '<')
        // Puis le carrousel tourne d'un demi-tour.
        .to(etat, { phi: Math.PI, duration: 1.7, ease: 'power2.inOut', onUpdate: placer })
        .to(de.racine.scale, { x: 0.7, y: 0.7, z: 0.7, duration: 1.7, ease: 'power2.inOut' }, '<')
        .to(vers.racine.scale, { x: 1, y: 1, z: 1, duration: 1.7, ease: 'power2.inOut' }, '<')
        .to(de, { eclat: 0, duration: 1.2 }, '<')
        .to(vers, { eclat: 0.6, duration: 1.4 }, '<0.3')
        .add(() => this.teinter(vers.data), '<0.2');
    });
  }

  // Depuis l'accueil : l'île choisie vient au premier plan, les autres s'éloignent.
  depuisAccueil(vers: Ile3D): Promise<void> {
    const f = format();
    const autres = this.liste.filter((i) => i !== vers);
    this.vitesseAnneau = 0;
    this.etat = 'transition';
    this.libre = true;
    this.teinter(vers.data);
    return new Promise((fini) => {
      const tl = gsap.timeline({ onComplete: () => {
        this.mode = 'page';
        this.libre = false;
        this.courante = vers;
        this.etat = 'devant';
        this.cacherTout([vers]);
        autres.forEach((i) => i.racine.scale.setScalar(1));
        fini();
      } });
      tl.to(vers.racine.position, { x: 0, y: 0, z: 0, duration: 1.6, ease: 'power3.inOut' }, 0)
        .to(vers.racine.rotation, { y: 0, duration: 1.6, ease: 'power3.inOut' }, 0)
        .to(vers.racine.scale, { x: 1, y: 1, z: 1, duration: 1.6, ease: 'power3.inOut' }, 0)
        .to(vers, { eclat: 0.6, survol: 0, duration: 1.2 }, 0)
        .to(this.camera.position, { x: f.camPage.x, y: f.camPage.y, z: f.camPage.z, duration: 1.6, ease: 'power3.inOut' }, 0)
        .to(this.regard, { x: 0, y: 0, z: 0, duration: 1.6, ease: 'power3.inOut' }, 0);
      autres.forEach((i, k) => {
        const loin = i.racine.position.clone().setY(i.racine.position.y - 1).multiplyScalar(2.2);
        tl.to(i.racine.position, { x: loin.x, y: loin.y, z: loin.z - 6, duration: 1.4, ease: 'power2.in' }, k * 0.03)
          .to(i.racine.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 1.4, ease: 'power2.in' }, k * 0.03)
          .to(i, { eclat: 0, duration: 1 }, 0);
      });
    });
  }

  // Retour à l'accueil : l'île recule et toutes les îles se réunissent en cercle.
  versAccueil(): Promise<void> {
    const f = format();
    this.mode = 'accueil';
    this.etat = 'transition';
    this.teinter(ileAccueil);
    this.liste.forEach((i) => {
      i.racine.visible = true;
      if (i !== this.courante) {
        this.depart.set(i, this.posAnneau(i, this.angleAnneau).multiplyScalar(2.4).setY(-4));
        i.racine.scale.setScalar(0.01);
        i.eclat = 0;
      } else {
        this.depart.set(i, i.racine.position.clone());
      }
    });
    this.convergence = 0;
    return new Promise((fini) => {
      const tl = gsap.timeline({ onComplete: () => {
        this.etat = 'fond';
        this.courante = null;
        this.vitesseAnneau = 0.07;
        fini();
      } });
      tl.to(this, { convergence: 1, duration: 2, ease: 'power3.inOut' }, 0)
        .to(this.camera.position, { x: f.camAccueil.x, y: f.camAccueil.y, z: f.camAccueil.z, duration: 2, ease: 'power3.inOut' }, 0)
        .to(this.regard, { x: 0, y: -0.2, z: 0, duration: 2, ease: 'power3.inOut' }, 0);
      this.liste.forEach((i) => {
        tl.to(i.racine.scale, { x: i.data.id === 'accueil' ? 1.2 : 1, y: i.data.id === 'accueil' ? 1.2 : 1, z: i.data.id === 'accueil' ? 1.2 : 1, duration: 1.8, ease: 'power3.out' }, 0.1)
          .to(i.racine.rotation, { y: 0, duration: 1.8, ease: 'power2.inOut' }, 0)
          .to(i, { eclat: 0.5, duration: 1.8 }, 0.2);
      });
    });
  }

  // ---------- L'accueil : le vol d'introduction ----------
  lancerAccueil() {
    const f = format();
    this.mode = 'accueil';
    this.courante = null;
    this.etat = 'transition';
    this.liste.forEach((i, k) => {
      i.racine.visible = true;
      i.racine.position.copy(EPARPILLE[k]!);
      i.racine.rotation.set(0, k * 0.7, 0);
      i.racine.scale.setScalar(i.data.id === 'accueil' ? 1.2 : 1);
      i.eclat = 0.55;
      this.depart.set(i, EPARPILLE[k]!.clone());
    });
    this.convergence = 0;
    let dejaVu = false;
    try {
      dejaVu = sessionStorage.getItem('myriam:intro') === '1';
      sessionStorage.setItem('myriam:intro', '1');
    } catch {
      // Pas de stockage : on montre l'intro.
    }

    const finir = () => {
      this.etat = 'fond';
      this.intro = null;
      html.classList.remove('monde-intro');
      this.montrerContenu(true);
    };
    const reunir = (tl: gsap.core.Timeline, duree: number) => {
      tl.to(this, { convergence: 1, duration: duree, ease: 'power3.inOut' })
        .to(this, { vitesseAnneau: 0.07, duration: 2, ease: 'sine.in' }, '-=0.6');
      this.liste.forEach((i) => tl.to(i.racine.rotation, { y: 0, duration: duree, ease: 'power2.inOut' }, `<-${duree - 0.6}`));
    };

    if (calmer.matches) {
      this.convergence = 1;
      this.liste.forEach((i) => i.racine.rotation.set(0, 0, 0));
      this.camera.position.copy(f.camAccueil);
      this.regard.set(0, -0.2, 0);
      finir();
      return;
    }

    if (dejaVu) {
      // Visite suivante : on retrouve directement les îles qui se réunissent.
      this.camera.position.copy(f.camAccueil).multiplyScalar(1.25);
      this.regard.set(0, -0.2, 0);
      const tl = gsap.timeline({ onComplete: finir });
      tl.to(this.camera.position, { x: f.camAccueil.x, y: f.camAccueil.y, z: f.camAccueil.z, duration: 2.4, ease: 'power2.inOut' }, 0);
      reunir(tl, 2.2);
      tl.add(() => this.montrerContenu(true), 1.2);
      this.intro = tl;
      return;
    }

    // Première visite : le grand vol entre les îles.
    html.classList.add('monde-intro');
    const chemin = new THREE.CatmullRomCurve3([...VOL, f.camAccueil.clone()], false, 'catmullrom', 0.4);
    const etat = { t: 0 };
    const devant = new THREE.Vector3();
    const centre = new THREE.Vector3(0, -0.2, 0);
    const tl = gsap.timeline({ onComplete: finir });
    tl.to(etat, {
      t: 1,
      duration: 10,
      ease: 'power1.inOut',
      onUpdate: () => {
        chemin.getPointAt(etat.t, this.camera.position);
        chemin.getPointAt(Math.min(etat.t + 0.06, 1), devant);
        // En fin de vol, le regard glisse vers le centre de l'archipel.
        const k = THREE.MathUtils.smoothstep(etat.t, 0.62, 0.95);
        this.regard.copy(devant).lerp(centre, k);
      },
    });
    reunir(tl, 2.6);
    tl.add(() => this.montrerContenu(true), '-=1.4');
    this.intro = tl;
  }

  passerIntro() {
    if (!this.intro) return;
    const f = format();
    this.intro.kill();
    this.intro = null;
    html.classList.remove('monde-intro');
    gsap.to(this.camera.position, { x: f.camAccueil.x, y: f.camAccueil.y, z: f.camAccueil.z, duration: 1.2, ease: 'power2.inOut' });
    gsap.to(this.regard, { x: 0, y: -0.2, z: 0, duration: 1.2, ease: 'power2.inOut' });
    gsap.to(this, { convergence: 1, vitesseAnneau: 0.07, duration: 1.4, ease: 'power3.inOut', onComplete: () => (this.etat = 'fond') });
    this.liste.forEach((i) => gsap.to(i.racine.rotation, { y: 0, duration: 1.2 }));
    this.montrerContenu(true);
  }

  // ---------- Survol et clic sur l'accueil ----------
  survoler() {
    if (this.mode !== 'accueil' || this.etat !== 'fond') {
      if (this.survolee) this.changerSurvol(null);
      return;
    }
    this.rayons.setFromCamera(this.vise, this.camera);
    const touche = this.rayons.intersectObjects(this.liste.filter((i) => i.data.id !== 'accueil').map((i) => i.zone), false)[0];
    this.changerSurvol((touche?.object.userData.ile as Ile3D) ?? null);
    if (this.survolee && this.etiquette) {
      const p = this.survolee.racine.position.clone().add(new THREE.Vector3(0, 1.75, 0)).project(this.camera);
      this.etiquette.style.transform = `translate(${((p.x + 1) / 2) * innerWidth}px, ${((1 - p.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    }
  }

  changerSurvol(ile: Ile3D | null) {
    if (ile === this.survolee) return;
    if (this.survolee) gsap.to(this.survolee, { survol: 0, duration: 0.5 });
    this.survolee = ile;
    this.conteneur.style.cursor = ile ? 'pointer' : '';
    if (ile) gsap.to(ile, { survol: 1, duration: 0.5, ease: 'power2.out' });
    if (this.etiquette) {
      this.etiquette.classList.toggle('visible', !!ile);
      if (ile) {
        this.etiquette.style.setProperty('--c', ile.data.couleur);
        this.etiquette.querySelector('[data-nom]')!.textContent = ile.data.nom;
        this.etiquette.querySelector('[data-detail]')!.textContent = ile.data.detail;
      }
    }
    // Le ralentissement de l'anneau quand une île est survolée laisse le temps de cliquer.
    gsap.to(this, { vitesseAnneau: ile ? 0.012 : 0.07, duration: 0.8 });
  }

  cliquer() {
    if (this.mode === 'accueil' && this.intro) return this.passerIntro();
    if (this.survolee) navigate(this.survolee.data.href);
  }

  // ---------- La boucle d'animation ----------
  boucle = () => {
    requestAnimationFrame(this.boucle);
    if (document.hidden) return;
    const dt = Math.min(this.horloge.getDelta(), 0.05);
    const t = this.horloge.elapsedTime;

    if (this.mode === 'accueil' && !this.libre) {
      if (!calmer.matches) this.angleAnneau += this.vitesseAnneau * dt;
      const cible = new THREE.Vector3();
      this.liste.forEach((i) => {
        if (!i.racine.visible) return;
        this.posAnneau(i, this.angleAnneau, cible);
        const d = this.depart.get(i);
        if (d && this.convergence < 1) i.racine.position.lerpVectors(d, cible, this.convergence);
        else i.racine.position.copy(cible);
      });
    } else if (this.mode === 'page' && this.courante && this.etat === 'fond') {
      // Un léger effet de profondeur quand on fait défiler la page.
      const f = format().fond;
      const d = Math.min(this.defilement, 2400);
      this.courante.racine.position.y = f.y + d * 0.0006;
      this.courante.racine.rotation.y = -0.35 + d * 0.0005;
    }

    this.liste.forEach((i) => i.racine.visible && i.animer(t, i === this.courante));
    this.survoler();

    // La caméra respire doucement et suit un peu la souris.
    const souffle = calmer.matches ? 0 : 1;
    this.camera.lookAt(
      this.regard.x + this.souris.x * 0.25 * souffle,
      this.regard.y + Math.sin(t * 0.3) * 0.05 * souffle,
      this.regard.z,
    );
    this.etoiles.rotation.y = t * 0.004;
    this.poussiere.rotation.y = t * 0.02;
    this.poussiere.rotation.x = Math.sin(t * 0.1) * 0.05;
    this.rendu.render(this.scene, this.camera);
  };
}

// ---------- Démarrage ----------
let monde: Monde | null = null;

function demarrer() {
  if (monde) return monde;
  const canvas = document.getElementById('monde-canvas') as HTMLCanvasElement | null;
  if (!canvas) return null;
  try {
    monde = new Monde(canvas);
  } catch {
    // Pas de WebGL : le site reste lisible, sans les îles.
    html.classList.add('sans-monde');
    html.classList.add('contenu-visible');
    return null;
  }
  return monde;
}

document.addEventListener('astro:page-load', () => {
  const m = demarrer();
  if (!m) {
    html.classList.add('contenu-visible');
    return;
  }
  m.surPage(location.pathname);
  document.querySelectorAll<HTMLButtonElement>('[data-passer-intro]').forEach((b) => (b.onclick = () => m.passerIntro()));
});

// Avant de charger la page suivante, on joue la transition des îles en même temps que le chargement.
document.addEventListener('astro:before-preparation', (e) => {
  const m = demarrer();
  if (!m) return;
  const chargement = e.loader;
  const vers = e.to.pathname;
  e.loader = async () => {
    await Promise.all([m.quitter(vers), chargement()]);
  };
});

// L'élément <html> est remplacé à chaque page : on remet nos classes.
document.addEventListener('astro:after-swap', () => {
  if (!monde) return;
  html.classList.add('monde-actif');
  html.classList.remove('contenu-visible');
  if (monde.intro) html.classList.add('monde-intro');
});

// Garde-fou : si quelque chose bloque, le contenu finit toujours par s'afficher.
setTimeout(() => html.classList.add('contenu-visible'), 6000);
