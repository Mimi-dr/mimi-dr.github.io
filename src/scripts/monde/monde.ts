// LE MONDE 3D : l'archipel qui flotte au-dessus d'une mer de nuages.
// Il est créé une seule fois et reste affiché d'une page à l'autre (transition:persist).
//
// Les grands moments :
//  - accueil : on traverse les nuages, puis les îles se lèvent et tournent lentement en cercle ;
//  - clic sur une île : les autres plongent dans les nuages, l'île choisie vient au premier plan ;
//  - page suivante : l'île bascule sur elle-même de bas en haut (180°) et fait apparaître la suivante ;
//  - en faisant défiler une page, l'île s'éloigne doucement en arrière-plan.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BlendFunction,
  BloomEffect,
  ChromaticAberrationEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { gsap } from 'gsap';
import { navigate } from 'astro:transitions/client';
import { ileAccueil, iles, ilePourChemin, toutesLesIles, type Ile } from '../../data/iles';
import { ciel, halo, nappe, poussiere } from './decor';
import { ileProvisoire } from './fabrique';
import { entrerContenu, sortirContenu } from '../contenu';

const calmer = matchMedia('(prefers-reduced-motion: reduce)');
const html = document.documentElement;
const tactile = matchMedia('(hover: none)');

// ---------- Cadrages selon la taille de l'écran ----------
function cadrage() {
  const l = innerWidth;
  const h = innerHeight;
  const portrait = l / h < 0.9;
  const petit = l < 1100 && !portrait;
  return {
    portrait,
    camPage: new THREE.Vector3(0, 0.15, portrait ? 11.5 : 8),
    regardPage: new THREE.Vector3(0, 0.1, 0),
    heros: portrait ? new THREE.Vector3(0, 1.15, 0) : petit ? new THREE.Vector3(1.55, 0.05, 0) : new THREE.Vector3(1.85, -0.05, 0),
    fond: portrait ? new THREE.Vector3(1.6, 2.9, -8) : new THREE.Vector3(4.6, 1.3, -7),
    camAccueil: portrait ? new THREE.Vector3(0, 6, 24) : new THREE.Vector3(0, 5.2, 17),
    regardAccueil: new THREE.Vector3(0, portrait ? -0.6 : -0.75, 0),
    rayon: portrait ? 3.8 : 5.9,
  };
}

const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const lisse = (t: number) => t * t * (3 - 2 * t);

// ---------- Une île ----------
class Ile3D {
  racine = new THREE.Group(); // position dans le monde
  bascule = new THREE.Group(); // la rotation de bas en haut (transition)
  flotte = new THREE.Group(); // le flottement et l'inclinaison avec la souris
  modele = new THREE.Group(); // le dessin de l'île
  halo: THREE.Sprite;
  zone: THREE.Mesh;
  phase: number;
  eclat = 0.5;
  survol = 0;
  tourne = 0; // rotation lente sur elle-même
  incline = new THREE.Vector2();
  charge = false;
  constructor(public data: Ile, index: number) {
    this.phase = index * 1.37;
    this.tourne = index * 0.9;
    this.racine.add(this.bascule);
    this.bascule.add(this.flotte);
    this.flotte.add(this.modele);
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: halo(),
        color: new THREE.Color(data.couleur),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    );
    this.halo.scale.setScalar(7.5);
    this.halo.position.set(0, 0.1, -1.6);
    this.racine.add(this.halo);
    this.zone = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.zone.userData.ile = this;
    this.flotte.add(this.zone);
    this.racine.visible = false;
  }

  poser(objet: THREE.Object3D) {
    // Chaque île est ramenée à la même taille (2,6 unités) et centrée.
    const boite = new THREE.Box3().setFromObject(objet);
    const taille = boite.getSize(new THREE.Vector3());
    const centre = boite.getCenter(new THREE.Vector3());
    const porte = new THREE.Group();
    objet.position.sub(centre);
    porte.add(objet);
    porte.scale.setScalar(2.6 / Math.max(taille.x, taille.y, taille.z));
    this.modele.clear();
    this.modele.add(porte);
  }

  animer(t: number, dt: number, actif: boolean, souris: THREE.Vector2) {
    const p = this.phase;
    this.flotte.position.y = Math.sin(t * 0.7 + p) * 0.08;
    this.tourne += dt * (0.055 + this.survol * 0.25);
    this.modele.rotation.y = this.tourne;
    // L'île active se penche doucement vers la souris.
    const cx = actif ? -souris.y * 0.1 : 0;
    const cz = actif ? souris.x * 0.06 : 0;
    this.incline.x += (cx - this.incline.x) * Math.min(1, dt * 3);
    this.incline.y += (cz - this.incline.y) * Math.min(1, dt * 3);
    this.flotte.rotation.x = this.incline.x + Math.sin(t * 0.45 + p) * 0.025;
    this.flotte.rotation.z = this.incline.y + Math.sin(t * 0.5 + p * 0.7) * 0.03;
    const s = 1 + this.survol * 0.1;
    this.flotte.scale.setScalar(s);
    const mat = this.halo.material as THREE.SpriteMaterial;
    mat.opacity = this.eclat * (1 + Math.sin(t * 1.1 + p) * 0.06) + this.survol * 0.3;
  }
}

type Mode = 'vide' | 'accueil' | 'page';

class Monde {
  rendu: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);
  composeur: EffectComposer;
  bloom: BloomEffect;
  aberration: ChromaticAberrationEffect;
  horloge = new THREE.Clock();
  iles = new Map<string, Ile3D>();
  liste: Ile3D[] = [];
  regard = new THREE.Vector3();
  souris = new THREE.Vector2();
  sourisLisse = new THREE.Vector2();
  vise = new THREE.Vector2(9, 9);
  rayons = new THREE.Raycaster();
  teinte = new THREE.Color(ileAccueil.couleur);
  cielU: ReturnType<typeof ciel>['uniforms'];
  nappes: ReturnType<typeof nappe>[] = [];
  hautes: ReturnType<typeof nappe>[] = [];
  poussiereU: ReturnType<typeof poussiere>['uniforms'];
  contour: THREE.DirectionalLight;
  dessous: THREE.PointLight;

  mode: Mode = 'vide';
  courante: Ile3D | null = null;
  libre = false; // vrai pendant une transition : l'anneau et le défilement ne bougent plus les îles
  enCours: Promise<void> | null = null;
  intro: gsap.core.Timeline | null = null;
  angleAnneau = 0;
  vitesseAnneau = 0;
  survolee: Ile3D | null = null;
  defil = 0;
  defilLisse = 0;
  pret: Promise<void>;
  pixel = Math.min(devicePixelRatio, 1.5);
  mesures: number[] = [];

  constructor(public conteneur: HTMLElement, canvas: HTMLCanvasElement) {
    this.rendu = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      stencil: false,
      depth: true,
      powerPreference: 'high-performance',
    });
    this.rendu.setPixelRatio(this.pixel);
    this.rendu.setSize(innerWidth, innerHeight, false);
    this.rendu.toneMapping = THREE.NoToneMapping;

    // Lumières : une lumière principale blanche, un contour coloré à l'arrière, une lueur dessous.
    const pmrem = new THREE.PMREMGenerator(this.rendu);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    this.scene.add(new THREE.HemisphereLight('#c9c2ff', '#1a0f2e', 0.9));
    const cle = new THREE.DirectionalLight('#fff4ec', 2.6);
    cle.position.set(5, 7, 6);
    this.scene.add(cle);
    this.contour = new THREE.DirectionalLight(this.teinte, 5);
    this.contour.position.set(-4, 3, -6);
    this.scene.add(this.contour);
    this.dessous = new THREE.PointLight(this.teinte, 18, 9, 1.6);
    this.dessous.position.set(0, -2.6, 1);
    this.scene.add(this.dessous);

    // Décor
    const c = ciel();
    this.cielU = c.uniforms;
    this.scene.add(c.maille);
    this.nappes = [nappe(-3.4, 7, 0.75, 0.012), nappe(-4.3, 4.5, 0.9, 0.008), nappe(-5.4, 3, 1, 0.005)];
    this.hautes = [nappe(6.5, 6, 0.95, 0.01), nappe(8.5, 4, 1, 0.006)];
    [...this.nappes, ...this.hautes].forEach((n) => this.scene.add(n.maille));
    this.hautes.forEach((n) => (n.maille.visible = false));
    const pq = poussiere(innerWidth < 700 ? 700 : 1400);
    this.poussiereU = pq.uniforms;
    this.scene.add(pq.points);

    // Les îles
    toutesLesIles.forEach((data, i) => {
      const ile = new Ile3D(data, i);
      this.iles.set(data.id, ile);
      this.liste.push(ile);
      this.scene.add(ile.racine);
    });

    // Rendu cinéma : halos lumineux, grain, vignette, légère aberration des couleurs.
    const echantillons = Math.min(4, this.rendu.capabilities.maxSamples);
    this.composeur = new EffectComposer(this.rendu, { multisampling: echantillons, frameBufferType: THREE.HalfFloatType });
    this.composeur.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new BloomEffect({ intensity: 1.05, luminanceThreshold: 0.5, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.72 });
    const grain = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false });
    grain.blendMode.opacity.value = 0.07;
    this.composeur.addPass(
      new EffectPass(
        this.camera,
        this.bloom,
        new VignetteEffect({ offset: 0.3, darkness: 0.6 }),
        new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
        grain,
      ),
    );
    this.aberration = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0004, 0.0004), radialModulation: true, modulationOffset: 0.25 });
    this.composeur.addPass(new EffectPass(this.camera, this.aberration));
    this.composeur.setSize(innerWidth, innerHeight, false);

    this.camera.position.copy(cadrage().camAccueil);

    addEventListener('resize', () => this.redimensionner());
    addEventListener('scroll', () => (this.defil = scrollY), { passive: true });
    addEventListener('pointermove', (e) => {
      this.souris.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      if (e.pointerType === 'mouse') this.vise.copy(this.souris);
    });
    html.addEventListener('pointerleave', () => this.vise.set(9, 9));
    canvas.addEventListener('click', (e) => {
      this.vise.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      this.survoler();
      this.cliquer();
    });
    document.addEventListener('visibilitychange', () => !document.hidden && this.horloge.getDelta());
    // La liste des îles de l'accueil peut viser une île (survol au clavier ou à la souris).
    document.addEventListener('monde:viser', (e) => {
      const id = (e as CustomEvent<string | null>).detail;
      if (this.mode === 'accueil' && !this.libre) this.changerSurvol(id ? this.iles.get(id) ?? null : null, true);
    });

    this.pret = this.chargerModeles();
    this.boucle();
  }

  // ---------- Chargement des vraies îles ----------
  async chargerModeles() {
    let dispo: string[] = [];
    try {
      dispo = JSON.parse(this.conteneur.dataset.modeles ?? '[]');
    } catch {
      dispo = [];
    }
    const chargeur = new GLTFLoader();
    chargeur.setMeshoptDecoder(MeshoptDecoder);
    const recus = new Map<Ile3D, number>();
    const totaux = new Map<Ile3D, number>();
    const signaler = () => {
      let r = 0;
      let t = 0;
      this.liste.forEach((i) => {
        r += recus.get(i) ?? (i.charge ? 1 : 0);
        t += totaux.get(i) ?? 1;
      });
      document.dispatchEvent(new CustomEvent('monde:progression', { detail: Math.min(1, r / t) }));
    };
    await Promise.all(
      this.liste.map(async (ile) => {
        if (!dispo.includes(ile.data.id)) {
          ile.modele.add(ileProvisoire(ile.data.couleur));
          ile.charge = true;
          signaler();
          return;
        }
        try {
          const gltf = await chargeur.loadAsync(ile.data.modele, (e) => {
            if (e.total) {
              recus.set(ile, e.loaded);
              totaux.set(ile, e.total);
              signaler();
            }
          });
          gltf.scene.traverse((o) => {
            const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
            if (m && 'envMapIntensity' in m) {
              m.envMapIntensity = 1;
              if (m.map) m.map.anisotropy = 4;
            }
          });
          ile.poser(gltf.scene);
        } catch {
          ile.modele.add(ileProvisoire(ile.data.couleur));
        }
        ile.charge = true;
        if (totaux.has(ile)) recus.set(ile, totaux.get(ile)!);
        signaler();
        // On envoie l'île à la carte graphique tout de suite, pour éviter un à-coup à sa première apparition.
        this.rendu.compile(ile.racine, this.camera);
      }),
    );
    document.dispatchEvent(new CustomEvent('monde:progression', { detail: 1 }));
  }

  redimensionner() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.rendu.setSize(innerWidth, innerHeight, false);
    this.composeur.setSize(innerWidth, innerHeight, false);
    if (this.libre || this.intro) return;
    const f = cadrage();
    if (this.mode === 'page') {
      this.camera.position.copy(f.camPage);
      this.regard.copy(f.regardPage);
    } else if (this.mode === 'accueil') {
      this.camera.position.copy(f.camAccueil);
      this.regard.copy(f.regardAccueil);
    }
  }

  // ---------- Couleur de l'ambiance ----------
  teinter(couleur: string, duree = 1.6) {
    const cible = new THREE.Color(couleur);
    const de = this.teinte.clone();
    const etat = { t: 0 };
    gsap.to(etat, {
      t: 1,
      duration: duree,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.teinte.copy(de).lerp(cible, etat.t);
        this.appliquerTeinte();
      },
    });
    this.conteneur.style.setProperty('--halo', couleur);
  }

  appliquerTeinte() {
    this.cielU.uTeinte.value.copy(this.teinte);
    this.poussiereU.uTeinte.value.copy(this.teinte);
    [...this.nappes, ...this.hautes].forEach((n) => n.uniforms.uTeinte.value.copy(this.teinte));
    this.contour.color.copy(this.teinte);
    this.dessous.color.copy(this.teinte);
  }

  // Une impulsion de lumière et de couleurs au moment fort d'une transition.
  impulsion(force = 1) {
    const e = { b: this.bloom.intensity, a: 0.0004 };
    gsap
      .timeline()
      .to(e, { b: 1.05 + 0.9 * force, a: 0.0004 + 0.004 * force, duration: 0.35, ease: 'power2.out', onUpdate: () => this.majImpulsion(e) })
      .to(e, { b: 1.05, a: 0.0004, duration: 0.9, ease: 'power2.inOut', onUpdate: () => this.majImpulsion(e) });
  }
  majImpulsion(e: { b: number; a: number }) {
    this.bloom.intensity = e.b;
    this.aberration.offset.set(e.a, e.a);
  }

  // ---------- Positions ----------
  posAnneau(ile: Ile3D, cible = new THREE.Vector3()) {
    if (ile.data.id === 'accueil') return cible.set(0, -0.15, 0);
    const i = iles.findIndex((x) => x.id === ile.data.id);
    const a = (i / iles.length) * Math.PI * 2 + this.angleAnneau;
    const r = cadrage().rayon;
    return cible.set(Math.sin(a) * r, Math.sin(i * 1.7) * 0.4 + 0.1, Math.cos(a) * r * 0.8);
  }

  posPage(cible = new THREE.Vector3()) {
    const f = cadrage();
    const s = lisse(Math.min(1, this.defilLisse / (innerHeight * 0.95)));
    return cible.copy(f.heros).lerp(f.fond, s);
  }

  // ---------- Arrivée sur une page ----------
  surPage(chemin: string) {
    const data = ilePourChemin(chemin);
    const ile = this.iles.get(data.id)!;
    const accueil = data.id === 'accueil';
    html.classList.add('monde-actif');
    html.classList.toggle('monde-accueil', accueil);
    this.defil = this.defilLisse = scrollY;

    // Une transition est déjà en train d'amener l'île : on montre le contenu à la fin.
    if (this.enCours) {
      this.enCours.then(() => entrerContenu());
      return;
    }
    if (this.courante === ile && this.mode === (accueil ? 'accueil' : 'page')) {
      entrerContenu();
      return;
    }
    // Premier chargement du site.
    this.pret.then(() => (accueil ? this.lancerAccueil() : this.lancerPage(ile)));
  }

  lancerPage(ile: Ile3D) {
    const f = cadrage();
    this.mode = 'page';
    this.courante = ile;
    this.teinte.set(ile.data.couleur);
    this.appliquerTeinte();
    this.conteneur.style.setProperty('--halo', ile.data.couleur);
    this.liste.forEach((i) => (i.racine.visible = i === ile));
    this.regard.copy(f.regardPage);
    if (calmer.matches) {
      this.camera.position.copy(f.camPage);
      ile.racine.position.copy(this.posPage());
      ile.eclat = 0.5;
      entrerContenu();
      return;
    }
    // L'île monde depuis les nuages pendant que la caméra se pose.
    this.libre = true;
    this.camera.position.copy(f.camPage).add(new THREE.Vector3(0, 1.4, 3.5));
    ile.racine.position.copy(this.posPage()).add(new THREE.Vector3(0, -5, 0));
    ile.racine.scale.setScalar(0.7);
    ile.bascule.rotation.x = 0.5;
    const cible = this.posPage();
    const tl = gsap.timeline({ onComplete: () => (this.libre = false) });
    tl.to(this.camera.position, { x: f.camPage.x, y: f.camPage.y, z: f.camPage.z, duration: 2.6, ease: 'expo.inOut' }, 0)
      .to(ile.racine.position, { x: cible.x, y: cible.y, z: cible.z, duration: 2.4, ease: 'expo.out' }, 0.2)
      .to(ile.racine.scale, { x: 1, y: 1, z: 1, duration: 2.4, ease: 'expo.out' }, 0.2)
      .to(ile.bascule.rotation, { x: 0, duration: 2.6, ease: 'expo.out' }, 0.2)
      .to(ile, { eclat: 0.5, duration: 2 }, 0.6)
      .add(() => entrerContenu(), 1.1);
  }

  // ---------- L'accueil ----------
  lancerAccueil() {
    const f = cadrage();
    this.mode = 'accueil';
    this.courante = this.iles.get('accueil')!;
    this.teinte.set(ileAccueil.couleur);
    this.appliquerTeinte();
    this.conteneur.style.setProperty('--halo', ileAccueil.couleur);
    this.liste.forEach((i) => {
      i.racine.visible = true;
      i.eclat = 0.42;
      i.racine.scale.setScalar(1);
      i.bascule.rotation.x = 0;
    });
    this.regard.copy(f.regardAccueil);

    let dejaVu = false;
    try {
      dejaVu = sessionStorage.getItem('myriam:intro') === '1';
      sessionStorage.setItem('myriam:intro', '1');
    } catch {
      // Pas de stockage : on montre l'intro.
    }

    if (calmer.matches) {
      this.camera.position.copy(f.camAccueil);
      this.liste.forEach((i) => this.posAnneau(i, i.racine.position));
      this.vitesseAnneau = 0.03;
      entrerContenu();
      return;
    }

    // Les îles montent depuis la mer de nuages, une par une.
    this.liste.forEach((i) => {
      this.posAnneau(i, i.racine.position);
      i.racine.position.y -= 6;
      i.racine.scale.setScalar(0.6);
    });
    const ordre = [this.iles.get('accueil')!, ...this.liste.filter((i) => i.data.id !== 'accueil')];
    const tl = gsap.timeline({
      onComplete: () => {
        this.intro = null;
        html.classList.remove('monde-intro');
        this.hautes.forEach((n) => (n.maille.visible = false));
      },
    });
    this.intro = tl;
    const debut = dejaVu ? 0 : 1.6;

    if (!dejaVu) {
      // Première visite : on descend du ciel en traversant deux couches de nuages.
      html.classList.add('monde-intro');
      this.hautes.forEach((n) => {
        n.maille.visible = true;
        n.uniforms.uOpacite.value = 1;
      });
      this.camera.position.set(0, 16, 6);
      this.regard.set(0, 0, -2);
      tl.to(this.camera.position, { x: f.camAccueil.x, y: f.camAccueil.y, z: f.camAccueil.z, duration: 4.2, ease: 'expo.inOut' }, 0)
        .to(this.regard, { x: f.regardAccueil.x, y: f.regardAccueil.y, z: f.regardAccueil.z, duration: 4.2, ease: 'expo.inOut' }, 0)
        .add(() => this.impulsion(0.6), 1.9);
    } else {
      this.camera.position.copy(f.camAccueil).add(new THREE.Vector3(0, 1.5, 5));
      tl.to(this.camera.position, { x: f.camAccueil.x, y: f.camAccueil.y, z: f.camAccueil.z, duration: 2.6, ease: 'expo.out' }, 0);
    }
    ordre.forEach((ile, k) => {
      const etat = { y: -6 };
      tl.to(etat, {
        y: 0,
        duration: 2.4,
        ease: 'expo.out',
        onUpdate: () => {
          this.posAnneau(ile, ile.racine.position);
          ile.racine.position.y += etat.y;
        },
      }, debut + k * 0.12)
        .to(ile.racine.scale, { x: 1, y: 1, z: 1, duration: 2.4, ease: 'expo.out' }, debut + k * 0.12);
    });
    tl.to(this, { vitesseAnneau: 0.045, duration: 3, ease: 'sine.inOut' }, debut + 0.6);
    tl.add(() => entrerContenu(), debut + (dejaVu ? 0.3 : 1.2));
    this.libre = true;
    tl.add(() => (this.libre = false), debut + 0.12 * ordre.length + 2.4);
  }

  passerIntro() {
    if (!this.intro) return;
    this.intro.progress(1);
  }

  // ---------- Survol et clic sur l'accueil ----------
  survoler() {
    if (this.mode !== 'accueil' || this.libre || this.intro) return;
    if (this.vise.x > 2) {
      if (this.survolee && !this.survolParListe) this.changerSurvol(null);
      return;
    }
    this.rayons.setFromCamera(this.vise, this.camera);
    const cibles = this.liste.filter((i) => i.data.id !== 'accueil').map((i) => i.zone);
    const touche = this.rayons.intersectObjects(cibles, false)[0];
    const ile = (touche?.object.userData.ile as Ile3D) ?? null;
    if (ile || !this.survolParListe) this.changerSurvol(ile);
  }

  survolParListe = false;
  changerSurvol(ile: Ile3D | null, parListe = false) {
    this.survolParListe = parListe && !!ile;
    if (ile === this.survolee) return;
    if (this.survolee) gsap.to(this.survolee, { survol: 0, duration: 0.7, ease: 'power3.out' });
    this.survolee = ile;
    if (ile) gsap.to(ile, { survol: 1, duration: 0.7, ease: 'power3.out' });
    gsap.to(this, { vitesseAnneau: ile ? 0.006 : 0.045, duration: 1, ease: 'power2.out' });
    this.teinter(ile ? ile.data.couleur : ileAccueil.couleur, 0.9);
    this.conteneur.classList.toggle('cliquable', !!ile);
    document.dispatchEvent(new CustomEvent('monde:survol', { detail: ile ? ile.data.id : null }));
  }

  cliquer() {
    if (this.mode !== 'accueil') return;
    if (this.intro) return this.passerIntro();
    if (this.survolee && !this.libre) navigate(this.survolee.data.href);
  }

  // ---------- Départ d'une page ----------
  // Appelé avant le chargement de la page suivante ; la transition 3D continue pendant le chargement.
  async quitter(vers: string) {
    const data = ilePourChemin(vers);
    const de = this.courante;
    const vise = this.iles.get(data.id)!;
    if (this.intro) this.intro.progress(1);
    await sortirContenu();
    if (de === vise) return; // même île : seul le contenu change
    let fin: Promise<void>;
    if (data.id === 'accueil') fin = this.versAccueil();
    else if (this.mode === 'accueil' || !de) fin = this.depuisAccueil(vise);
    else fin = this.basculer(de, vise);
    this.enCours = fin.finally(() => (this.enCours = null));
    // On laisse la page se charger pendant que la transition joue.
    await new Promise((r) => setTimeout(r, calmer.matches ? 0 : 250));
  }

  // L'île bascule sur elle-même de bas en haut et fait apparaître la suivante, qui était dessous, à l'envers.
  basculer(a: Ile3D, b: Ile3D): Promise<void> {
    this.libre = true;
    this.mode = 'page';
    this.courante = b;
    const f = cadrage();
    if (calmer.matches) {
      a.racine.visible = false;
      b.racine.visible = true;
      b.racine.position.copy(f.heros);
      b.eclat = 0.5;
      this.teinter(b.data.couleur, 0.01);
      this.libre = false;
      return Promise.resolve();
    }
    const depart = a.racine.position.clone();
    const centre = f.heros.clone();
    b.racine.visible = true;
    b.racine.scale.setScalar(1);
    b.eclat = 0;
    const etat = { t: 0 };
    const axe = new THREE.Vector3();
    const cam0 = this.camera.position.clone();
    return new Promise((fini) => {
      gsap
        .timeline({
          onComplete: () => {
            a.racine.visible = false;
            a.bascule.rotation.x = 0;
            this.libre = false;
            fini();
          },
        })
        .to(etat, {
          t: 1,
          duration: 2,
          ease: 'none',
          onUpdate: () => {
            const t = etat.t;
            const tr = gsap.parseEase('power3.inOut')(t); // la rotation
            const ec = Math.sin(Math.PI * gsap.parseEase('power1.inOut')(t)) * 1.75; // l'écart entre les deux îles
            const phi = -Math.PI * tr;
            const pivot = axe.copy(depart).lerp(centre, gsap.parseEase('power2.out')(Math.min(1, t * 1.6)));
            // Île A : au-dessus du pivot, elle part vers l'arrière puis dessous.
            a.racine.position.set(pivot.x, pivot.y + ec * Math.cos(phi), pivot.z + ec * Math.sin(phi));
            a.bascule.rotation.x = phi;
            // Île B : dessous et à l'envers, elle passe devant et se redresse.
            b.racine.position.set(pivot.x, pivot.y - ec * Math.cos(phi), pivot.z - ec * Math.sin(phi));
            b.bascule.rotation.x = phi + Math.PI;
            a.eclat = 0.5 * (1 - lisse(Math.min(1, t * 1.4)));
            b.eclat = 0.5 * lisse(Math.max(0, t * 1.4 - 0.4));
            // La caméra recule un peu au milieu pour garder les deux îles dans le cadre.
            const recul = Math.sin(Math.PI * t);
            this.camera.position.set(
              entre(cam0.x, f.camPage.x, t),
              entre(cam0.y, f.camPage.y, t) + recul * 0.5,
              entre(cam0.z, f.camPage.z, t) + recul * 3.2,
            );
          },
        })
        .add(() => {
          this.teinter(b.data.couleur, 1.4);
          this.impulsion(1);
        }, 0.7);
    });
  }

  // Depuis l'accueil : les autres îles plongent dans les nuages, l'île choisie vient au premier plan.
  depuisAccueil(b: Ile3D): Promise<void> {
    this.libre = true;
    this.mode = 'page';
    this.courante = b;
    this.changerSurvol(null);
    const f = cadrage();
    this.teinter(b.data.couleur, 1.4);
    if (calmer.matches) {
      this.liste.forEach((i) => (i.racine.visible = i === b));
      b.racine.position.copy(f.heros);
      this.camera.position.copy(f.camPage);
      this.regard.copy(f.regardPage);
      this.libre = false;
      return Promise.resolve();
    }
    return new Promise((fini) => {
      const tl = gsap.timeline({
        onComplete: () => {
          this.liste.forEach((i) => {
            if (i !== b) i.racine.visible = false;
          });
          this.vitesseAnneau = 0;
          this.libre = false;
          fini();
        },
      });
      this.liste.forEach((i, k) => {
        if (i === b) return;
        tl.to(i.racine.position, { y: i.racine.position.y - 7, duration: 1.5, ease: 'expo.in' }, 0.03 * k)
          .to(i.racine.scale, { x: 0.5, y: 0.5, z: 0.5, duration: 1.5, ease: 'power2.in' }, 0.03 * k)
          .to(i, { eclat: 0, duration: 0.8 }, 0);
      });
      tl.to(b.racine.position, { x: f.heros.x, y: f.heros.y, z: f.heros.z, duration: 2.2, ease: 'expo.inOut' }, 0.15)
        .to(b, { eclat: 0.5, survol: 0, duration: 1.6 }, 0.3)
        .to(b.bascule.rotation, { x: Math.PI * 2, duration: 2.2, ease: 'expo.inOut' }, 0.15)
        .to(this.camera.position, { x: f.camPage.x, y: f.camPage.y, z: f.camPage.z, duration: 2.2, ease: 'expo.inOut' }, 0.15)
        .to(this.regard, { x: f.regardPage.x, y: f.regardPage.y, z: f.regardPage.z, duration: 2.2, ease: 'expo.inOut' }, 0.15)
        .add(() => this.impulsion(0.8), 1.05)
        .add(() => (b.bascule.rotation.x = 0));
    });
  }

  // Retour à l'accueil : les îles remontent des nuages et reprennent leur ronde.
  versAccueil(): Promise<void> {
    this.libre = true;
    const a = this.courante;
    this.mode = 'accueil';
    this.courante = this.iles.get('accueil')!;
    const f = cadrage();
    this.teinter(ileAccueil.couleur, 1.6);
    if (calmer.matches) {
      this.liste.forEach((i) => {
        i.racine.visible = true;
        i.eclat = 0.42;
        this.posAnneau(i, i.racine.position);
      });
      this.camera.position.copy(f.camAccueil);
      this.regard.copy(f.regardAccueil);
      this.libre = false;
      return Promise.resolve();
    }
    return new Promise((fini) => {
      const tl = gsap.timeline({
        onComplete: () => {
          this.libre = false;
          fini();
        },
      });
      const cible = new THREE.Vector3();
      this.liste.forEach((i, k) => {
        this.posAnneau(i, cible);
        if (i === a) {
          tl.to(i.racine.position, { x: cible.x, y: cible.y, z: cible.z, duration: 2.2, ease: 'expo.inOut' }, 0)
            .to(i, { eclat: 0.42, duration: 1.5 }, 0);
          return;
        }
        i.racine.visible = true;
        i.racine.position.set(cible.x, cible.y - 7, cible.z);
        i.racine.scale.setScalar(0.5);
        i.bascule.rotation.x = 0;
        i.eclat = 0;
        tl.to(i.racine.position, { y: cible.y, duration: 2.2, ease: 'expo.out' }, 0.5 + k * 0.06)
          .to(i.racine.scale, { x: 1, y: 1, z: 1, duration: 2.2, ease: 'expo.out' }, 0.5 + k * 0.06)
          .to(i, { eclat: 0.42, duration: 1.5 }, 0.6 + k * 0.06);
      });
      tl.to(this.camera.position, { x: f.camAccueil.x, y: f.camAccueil.y, z: f.camAccueil.z, duration: 2.4, ease: 'expo.inOut' }, 0)
        .to(this.regard, { x: f.regardAccueil.x, y: f.regardAccueil.y, z: f.regardAccueil.z, duration: 2.4, ease: 'expo.inOut' }, 0)
        .to(this, { vitesseAnneau: 0.045, duration: 2.5 }, 1)
        .add(() => this.impulsion(0.5), 0.9);
    });
  }

  // ---------- La boucle d'animation ----------
  boucle = () => {
    requestAnimationFrame(this.boucle);
    const dt = Math.min(this.horloge.getDelta(), 0.05);
    const t = this.horloge.elapsedTime;
    this.surveillerFluidite(dt);

    this.cielU.uTemps.value = t;
    this.poussiereU.uTemps.value = t;
    [...this.nappes, ...this.hautes].forEach((n) => (n.uniforms.uTemps.value = t));
    this.sourisLisse.lerp(this.souris, Math.min(1, dt * 2.5));
    this.defilLisse += (this.defil - this.defilLisse) * Math.min(1, dt * 6);

    if (this.mode === 'accueil') {
      this.angleAnneau += this.vitesseAnneau * dt;
      if (!this.libre) this.liste.forEach((i) => this.posAnneau(i, i.racine.position));
    }
    if (this.mode === 'page' && this.courante && !this.libre) {
      this.posPage(this.courante.racine.position);
      this.courante.modele.rotation.y += 0; // la rotation lente continue dans animer()
    }

    this.liste.forEach((i) => i.racine.visible && i.animer(t, dt, i === this.courante && this.mode === 'page', this.sourisLisse));
    this.survoler();

    // La caméra respire et suit un peu la souris.
    const souffle = calmer.matches ? 0 : 1;
    const base = this.camera.position;
    const decale = new THREE.Vector3(this.sourisLisse.x * 0.35 * souffle, this.sourisLisse.y * 0.2 * souffle, 0);
    base.add(decale);
    this.camera.lookAt(this.regard);
    this.composeur.render(dt);
    base.sub(decale);
  };

  // Si l'ordinateur peine, on baisse un peu la résolution pour garder des animations fluides.
  surveillerFluidite(dt: number) {
    if (this.horloge.elapsedTime < 4) return;
    this.mesures.push(dt);
    if (this.mesures.length < 90) return;
    const moyenne = this.mesures.reduce((a, b) => a + b, 0) / this.mesures.length;
    this.mesures = [];
    if (moyenne > 1 / 42 && this.pixel > 0.75) {
      this.pixel = Math.max(0.75, this.pixel - 0.25);
      this.rendu.setPixelRatio(this.pixel);
      this.composeur.setSize(innerWidth, innerHeight, false);
    } else if (moyenne > 1 / 42 && this.composeur.multisampling > 0) {
      this.composeur.multisampling = 0;
    }
  }
}

// ---------- Mise en route ----------
let monde: Monde | null = null;

function demarrer() {
  if (monde) return monde;
  const conteneur = document.getElementById('monde');
  const canvas = document.getElementById('monde-canvas') as HTMLCanvasElement | null;
  if (!conteneur || !canvas) return null;
  try {
    monde = new Monde(conteneur, canvas);
  } catch {
    // Pas de WebGL : le site reste lisible, sans les îles.
    html.classList.add('sans-monde');
    return null;
  }
  return monde;
}

document.addEventListener('astro:page-load', () => {
  const m = demarrer();
  if (!m) {
    entrerContenu();
    document.dispatchEvent(new CustomEvent('monde:progression', { detail: 1 }));
    return;
  }
  m.surPage(location.pathname);
  document.querySelectorAll<HTMLButtonElement>('[data-passer-intro]').forEach((b) => (b.onclick = () => m.passerIntro()));
});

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
  html.classList.toggle('monde-accueil', monde.mode === 'accueil');
  if (monde.intro) html.classList.add('monde-intro');
});

if (tactile.matches) html.classList.add('tactile');
// Pour les tests automatiques uniquement (adresse avec ?debug).
if (location.search.includes('debug')) Object.assign(window, { __gsap: gsap, __monde: () => monde });
