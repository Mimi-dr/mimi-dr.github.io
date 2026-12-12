// Les petites briques du monde 3D : la texture des halos et l'île provisoire
// (dessinée tant que le vrai modèle 3D de l'île n'est pas dans public/iles/).
import * as THREE from 'three';

let textureHalo: THREE.Texture | null = null;

// Un dégradé rond, blanc au centre et transparent au bord : il sert aux halos et aux étoiles.
export function halo(): THREE.Texture {
  if (textureHalo) return textureHalo;
  const taille = 256;
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, taille, taille);
  textureHalo = new THREE.CanvasTexture(c);
  textureHalo.colorSpace = THREE.SRGBColorSpace;
  return textureHalo;
}

// Une île bonbon simple, aux couleurs de la vraie : un plateau glacé, un socle de biscuit,
// une petite tour, des sucettes et des bonbons. Environ 2,4 unités de haut, comme les vraies îles.
export function ileProvisoire(hex: string): THREE.Group {
  const g = new THREE.Group();
  const couleur = new THREE.Color(hex);
  const clair = couleur.clone().lerp(new THREE.Color('#ffffff'), 0.45);
  const sombre = couleur.clone().lerp(new THREE.Color('#2a1420'), 0.7);
  const glace = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.28, metalness: 0.02 });
  const biscuit = new THREE.MeshStandardMaterial({ color: sombre, roughness: 0.85, flatShading: true });
  const creme = new THREE.MeshStandardMaterial({ color: clair, roughness: 0.4 });

  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.98, 0.3, 48), glace);
  plateau.position.y = 0.05;
  g.add(plateau);

  // Les coulures de glaçage tout autour du plateau.
  const goutte = new THREE.CapsuleGeometry(0.065, 0.22, 4, 8);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.1;
    const d = new THREE.Mesh(goutte, glace);
    const long = 0.6 + ((i * 37) % 10) / 12;
    d.scale.set(1, long, 1);
    d.position.set(Math.cos(a) * 1.0, -0.12 - long * 0.11, Math.sin(a) * 1.0);
    g.add(d);
  }

  const socle = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.45, 9, 3), biscuit);
  socle.rotation.x = Math.PI;
  socle.position.y = -0.82;
  g.add(socle);

  // Une petite tour avec un toit pointu.
  const tour = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.8, 32), creme);
  tour.position.set(-0.15, 0.6, -0.1);
  g.add(tour);
  const toit = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 32), glace);
  toit.position.set(-0.15, 1.2, -0.1);
  g.add(toit);

  // Deux sucettes.
  const baton = new THREE.CylinderGeometry(0.018, 0.018, 0.7, 8);
  const disque = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 32);
  [[0.6, -0.25], [-0.65, 0.35]].forEach(([x, z]) => {
    const b = new THREE.Mesh(baton, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
    b.position.set(x!, 0.55, z!);
    g.add(b);
    const s = new THREE.Mesh(disque, creme);
    s.rotation.x = Math.PI / 2;
    s.position.set(x!, 0.95, z!);
    g.add(s);
  });

  // Des bonbons ronds posés au bord.
  const bille = new THREE.SphereGeometry(1, 20, 14);
  const teintes = [clair, new THREE.Color('#ffffff'), couleur.clone().offsetHSL(0.08, 0, 0.1), couleur.clone().offsetHSL(-0.08, 0, 0.05)];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.9 + 0.4;
    const r = 0.45 + (i % 3) * 0.17;
    const m = new THREE.Mesh(bille, new THREE.MeshStandardMaterial({ color: teintes[i % teintes.length], roughness: 0.25 }));
    const t = 0.07 + (i % 3) * 0.025;
    m.scale.setScalar(t);
    m.position.set(Math.cos(a) * r, 0.2 + t * 0.6, Math.sin(a) * r);
    g.add(m);
  }
  return g;
}
