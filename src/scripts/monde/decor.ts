// LE DÉCOR : ciel étoilé, mers de nuages et poussière de sucre.
// Tout est dessiné par de petits programmes (shaders) qui tournent sur la carte graphique :
// pas d'image à télécharger, et un rendu doux et vivant.
import * as THREE from 'three';

// Bruit et « fbm » (plusieurs couches de bruit) partagés par les shaders.
const BRUIT = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 5; i++) { v += a * bruit(p); p = r * p * 2.02 + 3.1; a *= 0.5; }
    return v;
  }
`;

// ---------- Le ciel ----------
export function ciel() {
  const uniforms = {
    uTemps: { value: 0 },
    uTeinte: { value: new THREE.Color('#b25cff') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTemps;
      uniform vec3 uTeinte;
      varying vec3 vDir;
      ${BRUIT}
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        // Dégradé : nuit profonde en haut, lueur colorée vers l'horizon et sous les nuages.
        vec3 haut = vec3(0.012, 0.010, 0.028);
        vec3 horizon = mix(vec3(0.02, 0.015, 0.05), uTeinte * 0.2, 0.5);
        vec3 c = mix(horizon, haut, smoothstep(-0.05, 0.55, h));
        c = mix(c, uTeinte * 0.05, smoothstep(0.0, -0.45, h));
        // Nébuleuse : de grands voiles colorés qui dérivent lentement.
        vec2 uv = vec2(atan(d.z, d.x) * 1.2, h * 2.4);
        float n = fbm(uv * 1.6 + vec2(uTemps * 0.006, 0.0));
        float n2 = fbm(uv * 3.2 - vec2(0.0, uTemps * 0.004) + n);
        float voile = smoothstep(0.42, 0.95, n2) * smoothstep(-0.25, 0.35, h) * (1.0 - smoothstep(0.55, 0.95, h));
        c += uTeinte * voile * 0.11 + vec3(0.25, 0.32, 0.6) * voile * 0.03;
        // Étoiles : une grille de points, chacun scintille à son rythme.
        vec2 g = vec2(atan(d.z, d.x), asin(clamp(h, -1.0, 1.0))) * 160.0;
        vec2 id = floor(g);
        float r = hash(id);
        if (r > 0.986 && h > -0.05) {
          vec2 f = fract(g) - 0.5 - (vec2(hash(id + 3.7), hash(id + 9.1)) - 0.5) * 0.6;
          float etoile = smoothstep(0.12, 0.0, length(f));
          float scint = 0.55 + 0.45 * sin(uTemps * (1.0 + r * 3.0) + r * 60.0);
          c += vec3(0.9, 0.92, 1.0) * etoile * scint * smoothstep(-0.05, 0.25, h) * (r - 0.986) * 70.0;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const maille = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), mat);
  maille.frustumCulled = false;
  maille.renderOrder = -10;
  return { maille, uniforms };
}

// ---------- Une nappe de nuages ----------
// Plusieurs nappes superposées donnent l'impression d'un vrai volume de nuages.
export function nappe(y: number, echelle: number, opacite: number, vitesse: number) {
  const uniforms = {
    uTemps: { value: 0 },
    uTeinte: { value: new THREE.Color('#b25cff') },
    uOpacite: { value: opacite },
    uEchelle: { value: echelle },
    uVitesse: { value: vitesse },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTemps, uOpacite, uEchelle, uVitesse;
      uniform vec3 uTeinte;
      varying vec2 vUv;
      varying float vDist;
      ${BRUIT}
      void main() {
        vec2 p = (vUv - 0.5) * uEchelle;
        vec2 derive = vec2(uTemps * uVitesse, uTemps * uVitesse * 0.35);
        float n = fbm(p + derive + fbm(p * 0.5 - derive * 0.6) * 1.4);
        float a = smoothstep(0.38, 0.78, n);
        // Bords de la nappe effacés, et fondu quand la caméra la traverse.
        float bord = 1.0 - smoothstep(0.28, 0.5, length(vUv - 0.5));
        float proche = smoothstep(0.4, 3.5, vDist);
        float loin = 1.0 - smoothstep(30.0, 70.0, vDist);
        vec3 ombre = mix(vec3(0.03, 0.02, 0.07), uTeinte * 0.25, 0.4);
        vec3 lumiere = mix(vec3(0.62, 0.6, 0.8), uTeinte, 0.35);
        vec3 c = mix(ombre, lumiere, smoothstep(0.5, 0.95, n));
        gl_FragColor = vec4(c, a * bord * proche * loin * uOpacite);
      }`,
  });
  const maille = new THREE.Mesh(new THREE.PlaneGeometry(140, 140, 1, 1), mat);
  maille.rotation.x = -Math.PI / 2;
  maille.position.y = y;
  maille.renderOrder = -5;
  return { maille, uniforms };
}

// ---------- Poussière de sucre ----------
export function poussiere(nombre: number) {
  const pos = new Float32Array(nombre * 3);
  const graine = new Float32Array(nombre);
  for (let i = 0; i < nombre; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = (Math.random() - 0.35) * 14;
    pos[i * 3 + 2] = (Math.random() - 0.7) * 34;
    graine[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aGraine', new THREE.BufferAttribute(graine, 1));
  const uniforms = {
    uTemps: { value: 0 },
    uTeinte: { value: new THREE.Color('#b25cff') },
    uPixel: { value: Math.min(devicePixelRatio, 1.5) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTemps, uPixel;
      attribute float aGraine;
      varying float vEclat;
      varying float vGraine;
      void main() {
        vec3 p = position;
        p.y += sin(uTemps * 0.25 + aGraine * 40.0) * 0.35 + uTemps * 0.04 * (0.4 + aGraine);
        p.y = mod(p.y + 5.0, 14.0) - 5.0;
        p.x += sin(uTemps * 0.18 + aGraine * 20.0) * 0.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float taille = mix(1.5, 4.5, aGraine * aGraine);
        gl_PointSize = taille * uPixel * (14.0 / -mv.z);
        vEclat = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTemps * (0.8 + aGraine * 2.5) + aGraine * 90.0));
        vEclat *= smoothstep(40.0, 6.0, -mv.z) * smoothstep(0.5, 2.5, -mv.z);
        vGraine = aGraine;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeinte;
      varying float vEclat;
      varying float vGraine;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        vec3 c = mix(vec3(1.0, 0.95, 0.98), uTeinte, step(0.6, vGraine) * 0.7);
        gl_FragColor = vec4(c * a * vEclat, a * vEclat);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

// ---------- Le halo derrière une île ----------
let textureHalo: THREE.Texture | null = null;
export function halo() {
  if (textureHalo) return textureHalo;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgba(255,255,255,0.9)');
  d.addColorStop(0.18, 'rgba(255,255,255,0.45)');
  d.addColorStop(0.45, 'rgba(255,255,255,0.12)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
  textureHalo = new THREE.CanvasTexture(c);
  textureHalo.colorSpace = THREE.SRGBColorSpace;
  return textureHalo;
}
