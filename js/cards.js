// Les cartes en 3D : un seul canvas fixe derrière le texte.
// Les cartes suivent des "repères" posés dans la page (les éléments [data-anchor]) :
// c'est le CSS qui décide où elles vont, le script ne fait que les y amener.
// Script classique (pas un module) : le site s'ouvre aussi d'un double-clic sur index.html.
// Three.js est chargé depuis Internet, puis tout le reste tourne dans la fonction ci-dessous.
import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js').then((THREE) => {

const root = document.documentElement;
const css = getComputedStyle(root);
const T = (n) => css.getPropertyValue('--color-' + n).trim();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('.scene');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
  root.classList.add('no-webgl');
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 14);
const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 14; // hauteur visible au plan z = 0

scene.add(new THREE.HemisphereLight(new THREE.Color(T('ivoire')), new THREE.Color(T('carmin-deep')), 2.2));
const key = new THREE.DirectionalLight(new THREE.Color(T('ivoire')), 1.6);
key.position.set(-4, 6, 9);
scene.add(key);
const world = new THREE.Group();
scene.add(world);

// ---------- Les dessins des cartes (Canvas 2D, puis texture) ----------
const TW = 512, TH = 716;
const SUIT_FONT = '"Segoe UI Symbol", "Apple Symbols", "DejaVu Sans", serif';
function sheet() { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return [c, c.getContext('2d')]; }
function rounded(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function display(ctx, size, stretch = 'ultra-condensed', weight = 700) { ctx.font = `${weight} ${size}px Anybody`; ctx.fontStretch = stretch; }
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function brassFrame(ctx) {
  ctx.strokeStyle = T('laiton');
  ctx.lineWidth = 3; rounded(ctx, 24, 24, TW - 48, TH - 48, 16); ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.lineWidth = 2; rounded(ctx, 34, 34, TW - 68, TH - 68, 10); ctx.stroke();
  ctx.globalAlpha = 1;
}
function ivory(ctx) { rounded(ctx, 0, 0, TW, TH, 34); ctx.fillStyle = T('ivoire'); ctx.fill(); brassFrame(ctx); }

function faceTexture({ rank, suit, red }) {
  const [c, ctx] = sheet();
  ivory(ctx);
  const ink = red ? T('coeur') : T('noir');
  const corner = (flip) => {
    ctx.save();
    if (flip) { ctx.translate(TW, TH); ctx.rotate(Math.PI); }
    ctx.fillStyle = T('ivoire'); ctx.fillRect(46, 40, 76, 150);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    display(ctx, 88); ctx.fillText(rank, 84, 48);
    ctx.font = `60px ${SUIT_FONT}`; ctx.fontStretch = 'normal'; ctx.fillText(suit, 84, 128);
    ctx.restore();
  };
  corner(false); corner(true);
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (rank === 'A') { ctx.font = `300px ${SUIT_FONT}`; ctx.fontStretch = 'normal'; ctx.fillText(suit, TW / 2, TH / 2 + 10); }
  else { display(ctx, 340); ctx.fillText(rank, TW / 2, TH / 2 + 18); }
  return texture(c);
}

function factTexture({ num, label }) {
  const [c, ctx] = sheet();
  ivory(ctx);
  // Le petit soleil en haut
  const cx = TW / 2, cy = 236;
  ctx.strokeStyle = T('laiton'); ctx.lineWidth = 2;
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + (i / 16) * Math.PI, r2 = i % 2 ? 110 : 140;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 40, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(80, cy); ctx.lineTo(TW - 80, cy); ctx.stroke();
  // Le chiffre, aussi grand que possible
  ctx.fillStyle = T('carmin'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = 230;
  do { display(ctx, size); size -= 6; } while (ctx.measureText(num).width > TW - 130 && size > 60);
  ctx.fillText(num, cx, 380);
  // Le filet au losange
  const ry = 488;
  ctx.strokeStyle = T('laiton'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(90, ry); ctx.lineTo(cx - 24, ry); ctx.moveTo(cx + 24, ry); ctx.lineTo(TW - 90, ry); ctx.stroke();
  ctx.fillStyle = T('laiton'); ctx.beginPath(); ctx.moveTo(cx, ry - 11); ctx.lineTo(cx + 11, ry); ctx.lineTo(cx, ry + 11); ctx.lineTo(cx - 11, ry); ctx.fill();
  // La légende, sur deux lignes au plus
  ctx.fillStyle = T('noir'); ctx.font = '600 36px "Hanken Grotesk"'; ctx.fontStretch = 'normal';
  const words = label.split(' '), lines = [''];
  for (const w of words) { const t = (lines.at(-1) + ' ' + w).trim(); if (ctx.measureText(t).width > TW - 140) lines.push(w); else lines[lines.length - 1] = t; }
  lines.forEach((l, k) => ctx.fillText(l, cx, 552 + k * 46));
  return texture(c);
}

function backTexture() {
  const [c, ctx] = sheet();
  rounded(ctx, 0, 0, TW, TH, 34); ctx.fillStyle = T('carmin'); ctx.fill();
  // Les écailles en éventail
  ctx.save(); rounded(ctx, 30, 30, TW - 60, TH - 60, 10); ctx.clip();
  ctx.strokeStyle = T('laiton'); ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
  for (let row = 0, y = 30; y < TH + 30; row++, y += 18) {
    for (let x = row % 2 ? 20 : 0; x < TW + 40; x += 40) {
      for (const r of [20, 12]) { ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.stroke(); }
    }
  }
  ctx.restore();
  ctx.strokeStyle = T('laiton'); ctx.lineWidth = 4; rounded(ctx, 18, 18, TW - 36, TH - 36, 18); ctx.stroke();
  ctx.globalAlpha = 0.7; ctx.lineWidth = 2; rounded(ctx, 30, 30, TW - 60, TH - 60, 10); ctx.stroke(); ctx.globalAlpha = 1;
  // Le soleil au centre
  const cx = TW / 2, cy = TH / 2;
  ctx.beginPath(); ctx.arc(cx, cy, 96, 0, Math.PI * 2); ctx.fillStyle = T('carmin'); ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
  ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r2 = i % 2 ? 60 : 74;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fillStyle = T('laiton'); ctx.fill();
  return texture(c);
}

// ---------- Les cartes ----------
const FACES = [
  { rank: 'A', suit: '♠' }, { rank: 'K', suit: '♥', red: true }, { rank: 'Q', suit: '♣' }, { rank: 'J', suit: '♦', red: true }, { rank: '10', suit: '♠' },
];
const FACTS = [
  { num: '0,5 %', label: 'avantage du casino, stratégie parfaite' },
  { num: '30,8 %', label: 'des cartes valent 10' },
  { num: '42,9 %', label: 'le croupier saute sur un 5' },
  { num: '4,7 %', label: 'chance d’être servi un blackjack' },
  { num: '35 %', label: 'tirage couleur touché au flop' },
];
const N = FACES.length + FACTS.length;
const geo = new THREE.PlaneGeometry(1, 1.4);
let cards = [];

function buildCards() {
  const backTex = backTexture();
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, emissiveMap: backTex, emissive: new THREE.Color(T('ivoire')), emissiveIntensity: 0.3, roughness: 0.55, metalness: 0.05, alphaTest: 0.5 });
  const faces = [...FACES.map(faceTexture), ...FACTS.map(factTexture)];
  cards = faces.map((tex) => {
    const g = new THREE.Group();
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(T('ivoire')), emissiveIntensity: 0.45, roughness: 0.62, alphaTest: 0.5 }));
    const back = new THREE.Mesh(geo, backMat);
    front.position.z = 0.002; back.position.z = -0.002; back.rotation.y = Math.PI;
    g.add(front, back);
    world.add(g);
    return g;
  });
}

// ---------- Le sabot ----------
const shoe = new THREE.Group();
const mouthLocal = new THREE.Vector3();
let shoeBackTex;
function buildShoe() {
  shoeBackTex = backTexture();
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(3, 0); s.lineTo(3, 0.72); s.lineTo(0.9, 1.6); s.lineTo(0, 1.6); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  g.center();
  const body = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(T('carmin')), roughness: 0.42, metalness: 0.15 }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color: new THREE.Color(T('laiton')) }));
  // Une plaque de laiton sur le flanc
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.36), new THREE.MeshStandardMaterial({ color: new THREE.Color(T('laiton')), roughness: 0.3, metalness: 0.8 }));
  plate.position.set(-0.2, -0.35, 1.0);
  // La carte du dessus, visible par la bouche du sabot
  const peek = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55), new THREE.MeshStandardMaterial({ map: shoeBackTex, roughness: 0.6 }));
  peek.position.set(1.56, -0.42, 0); peek.rotation.y = Math.PI / 2;
  shoe.add(body, edges, plate, peek);
  mouthLocal.set(1.55, -0.42, 0);
  shoe.rotation.set(0.3, Math.PI + 0.75, 0.04);
  world.add(shoe);
}

// ---------- Outils ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;
const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'];
const mix = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = lerp(a[k], b[k], t); return o; };

// Passer d'un tableau à l'autre sans traverser les textes : les cartes se replient sur place,
// puis le tableau suivant se déplie là où il doit être.
const swap = (a, b, t) => {
  if (t >= 1) return b;
  const out = t < 0.5 ? { ...a } : { ...b };
  const k = t < 0.5 ? 1 - ease(t * 2) : ease((t - 0.5) * 2);
  out.s *= k; out.rz += (1 - k) * (t < 0.5 ? 0.6 : -0.6);
  return out;
};

let px2w = VIS_H / innerHeight;
function anchor(name) {
  const r = document.querySelector(`[data-anchor="${name}"]`).getBoundingClientRect();
  return { x: (r.left + r.width / 2 - innerWidth / 2) * px2w, y: -(r.top + r.height / 2 - innerHeight / 2) * px2w, w: r.width * px2w, h: r.height * px2w, screenY: r.top + r.height / 2 };
}

// Un éventail : les cartes tournent autour d'un pivot sous la carte du milieu.
function fanPose(cx, top, H, j, n, spread, rk = 1.35) {
  const a = (j - (n - 1) / 2) * spread, R = H * rk, py = top - H / 2 - R;
  return { x: cx + Math.sin(a) * R, y: py + Math.cos(a) * R, z: ((n - 1) / 2 - Math.abs(j - (n - 1) / 2)) * 0.04, rx: 0, ry: 0, rz: -a, s: H / 1.4 };
}

// ---------- Les trois tableaux ----------
let dealStart = 0;
function heroPose(i, a, t) {
  // Sur un écran étroit, l'éventail se règle sur la largeur pour ne pas déborder
  const H = Math.min(a.h * 0.74, a.w / 2.7);
  const mouth = shoe.localToWorld(mouthLocal.clone());
  const fromShoe = { x: mouth.x, y: mouth.y, z: mouth.z, rx: 0.3, ry: Math.PI, rz: 1.1, s: H / 1.4 };
  if (i >= FACES.length) return { ...fromShoe, s: 0.0001 };
  const fan = fanPose(a.x, a.y + a.h / 2, H, i, FACES.length, 0.33);
  if (!reduce) fan.y += Math.sin(t * 0.9 + i * 0.8) * H * 0.012;
  const d = reduce ? 1 : clamp((t - dealStart - 0.35 - i * 0.17) / 0.85);
  if (d >= 1) return fan;
  const e = out(d), p = mix(fromShoe, fan, e);
  p.y += Math.sin(e * Math.PI) * H * 0.35;
  p.z += Math.sin(e * Math.PI) * 1.2;
  p.rz += (1 - e) * 2.6;
  return p;
}

function shufflePose(i, a, t) {
  // La taille suit aussi la largeur de la colonne : ouvert en deux, le paquet ne déborde jamais sur les textes
  // Les deux moitiés s'écartent assez pour que le paquet qui se reforme au milieu ne les touche jamais
  const s = Math.min(a.h * 0.7 / 1.4, a.w * 0.22), H = s * 1.4, D = s * 1.5, thick = H * 0.016;
  const u = reduce ? 0.3 : (t % 3.8) / 3.8;
  const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
  const split = ease(clamp(u / 0.2));
  const tilt = ease(clamp((u - 0.2) / 0.12));
  const drop = ease(clamp((u - (0.36 + (i / (N - 1)) * 0.32)) / 0.08));
  const sp = split * (1 - drop);
  const level = lerp(i, k, sp);
  const lift = u > 0.8 ? Math.sin(clamp((u - 0.8) / 0.18) * Math.PI) * H * 0.08 : 0;
  return {
    x: a.x + side * D * sp,
    y: a.y - H * 0.05 + level * thick + Math.sin(drop * Math.PI) * H * 0.22 * split + lift,
    z: level * 0.02 + Math.sin(drop * Math.PI) * 0.4,
    rx: -0.95, ry: Math.PI, rz: side * 0.14 * tilt * (1 - drop), s,
  };
}

let factOn = -1;
function factsPose(i, a, p) {
  // Les cartes s'écartent juste assez pour que chaque chiffre reste lisible
  const H = Math.min(a.h * 0.62, (a.w / 5.4) * 1.4 * 1.15), top = a.y + a.h / 2, RK = 2.4;
  const spreadMax = Math.asin(Math.min(0.9, Math.min((H / 1.4) * 1.04, a.w / 5.4) / (H * RK)));
  if (i < FACES.length) return { x: a.x, y: top - H / 2, z: -0.2 - i * 0.01, rx: 0, ry: Math.PI, rz: 0, s: H / 1.4 };
  const j = i - FACES.length;
  const spread = spreadMax * ease(clamp(p / 0.2));
  const pose = fanPose(a.x, top, H, j, FACTS.length, spread, RK);
  const flip = ease(clamp((p - (0.22 + j * 0.14)) / 0.1));
  pose.ry = Math.PI * (1 - flip);
  pose.z += Math.sin(flip * Math.PI) * 0.9;
  return pose;
}

// ---------- La boucle ----------
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { pointer.tx = (e.clientX / innerWidth - 0.5) * 2; pointer.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });

const factsSection = document.querySelector('.facts');
const factItems = [...document.querySelectorAll('[data-fact]')];

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  px2w = VIS_H / innerHeight;
}
addEventListener('resize', resize);

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  const aHero = anchor('hero'), aShuffle = anchor('shuffle'), aFan = anchor('fan');

  // Le sabot reste accroché en haut à droite du héros
  const wide = innerWidth / innerHeight > 1;
  const sScale = aHero.h * 0.74 / 1.4 * (wide ? 0.62 : 0.5);
  shoe.scale.setScalar(sScale);
  shoe.position.set((innerWidth / 2) * px2w * (wide ? 0.62 : 0.55), aHero.y + aHero.h * (wide ? 0.32 : 0.7), -1.5);

  const s1 = ease(clamp((innerHeight - aShuffle.screenY) / (innerHeight * 0.5)));
  const s2 = ease(clamp((innerHeight - aFan.screenY) / (innerHeight * 0.5)));
  const fr = factsSection.getBoundingClientRect();
  const p = clamp(-fr.top / (fr.height - innerHeight));

  cards.forEach((card, i) => {
    let pose = heroPose(i, aHero, t);
    if (s1 > 0) pose = swap(pose, shufflePose(i, aShuffle, t), s1);
    if (s2 > 0) pose = swap(pose, factsPose(i, aFan, p), s2);
    card.position.set(pose.x, pose.y, pose.z);
    card.rotation.set(pose.rx, pose.ry, pose.rz);
    card.scale.setScalar(Math.max(pose.s, 0.0001));
  });

  // La légende suit la dernière carte retournée
  let on = -1;
  if (s2 > 0.9) FACTS.forEach((_, j) => { if (p > 0.22 + j * 0.14 + 0.05) on = j; });
  if (on !== factOn) { factOn = on; factItems.forEach((li, j) => li.classList.toggle('is-on', j === on)); }

  if (!reduce) {
    pointer.x += (pointer.tx - pointer.x) * 0.05; pointer.y += (pointer.ty - pointer.y) * 0.05;
    world.rotation.y = pointer.x * 0.08; world.rotation.x = pointer.y * 0.05;
  }
  renderer.render(scene, camera);
}

// On attend les typos avant de dessiner les cartes, sinon elles sortent dans la mauvaise police.
Promise.all([document.fonts.load('700 100px Anybody'), document.fonts.load('600 36px "Hanken Grotesk"')]).finally(() => {
  resize();
  buildShoe();
  buildCards();
  root.classList.add('js-3d');
  // S'il y a l'ouverture des portes, le sabot attend qu'elles s'écartent pour distribuer
  dealStart = Math.max(performance.now(), window.sabotIntroEnd || 0) / 1000;
  requestAnimationFrame(frame);
});
}).catch(() => document.documentElement.classList.add('no-webgl'));
