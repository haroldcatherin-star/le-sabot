// La table d'entraînement : les 7 exercices du Sabot, le mémo et les progrès.
// Les calculs viennent de l'appli d'origine ; seul l'habillage a changé.
{
const $ = (s) => document.querySelector(s);
const R = (n) => Math.floor(Math.random() * n);
const rr = (lo, hi) => lo + R(hi - lo + 1);
const pick = (a) => a[R(a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const fmtP = (x, d = 1) => (x * 100).toFixed(d).replace('.', ',') + ' %';
const sgn = (n) => n > 0 ? '+' + n : n < 0 ? '−' + (-n) : '0';
const parseNum = (s) => parseFloat(String(s).replace(/−/g, '-').replace(',', '.').replace('+', ''));
const SU = ['♠', '♥', '♦', '♣'], RN = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const rn = (r) => RN[r] || String(r);
const deck = () => { const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push({ r, s }); return d; };
const same = (a, b) => a.r == b.r && a.s == b.s;
const isRed = (c) => c.s == 1 || c.s == 2;
const cardH = (c, i = 0, cls = '') => c
  ? `<div class="card ${isRed(c) ? 'red' : ''} ${cls}" style="--i:${i}"><span class="ix">${rn(c.r)}<i>${SU[c.s]}</i></span><span class="pip ${c.r === 14 || c.r < 11 ? '' : 'face'}">${c.r >= 11 && c.r <= 13 ? rn(c.r) : SU[c.s]}</span><span class="ix b">${rn(c.r)}<i>${SU[c.s]}</i></span></div>`
  : `<div class="card back ${cls}" style="--i:${i}"></div>`;
const slot = () => `<div class="card slot"></div>`;
const miniH = (c) => `<span class="mc ${isRed(c) ? 'red' : ''}">${rn(c.r)}<i>${SU[c.s]}</i></span>`;
const stack = (n, c) => `<span class="stk">${Array.from({ length: n }, () => `<i style="--c:${c}"></i>`).join('')}</span>`;

/* ---------- Mémoire ---------- */
const KEY = 'le-sabot-v1';
let S = { tab: 'bj', bj: 'strat', pk: 'outs', stats: {}, streak: 0, best: 0, miss: [], cfg: { sp: 900, len: 20 } };
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v == 'object') S = Object.assign(S, v); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
function record(k, ok) {
  const st = S.stats[k] || (S.stats[k] = { n: 0, ok: 0 }); st.n++;
  if (ok) { st.ok++; S.streak++; S.best = Math.max(S.best, S.streak); } else S.streak = 0;
  save(); renderHead();
}
function renderHead() {
  let n = 0, o = 0; for (const k in S.stats) { n += S.stats[k].n; o += S.stats[k].ok; }
  $('#streak').textContent = S.streak; $('#best').textContent = S.best; $('#acc').textContent = n ? Math.round(o / n * 100) + ' %' : '0 %';
}

const TABS = [['bj', 'Blackjack'], ['pk', 'Poker'], ['memo', 'Mémo'], ['prog', 'Progrès']];
const HASH = { bj: 'blackjack', pk: 'poker', memo: 'memo', prog: 'progres' };
const MHASH = { strat: 'strategie', bust: 'probas', count: 'comptage', outs: 'outs', odds: 'pot-odds', eq: 'equites', facts: 'probas-cles' };
const MODES = { bj: [['strat', 'Stratégie de base'], ['bust', 'Probas'], ['count', 'Comptage Hi-Lo']], pk: [['outs', 'Outs'], ['odds', 'Pot odds'], ['eq', 'Équités'], ['facts', 'Probas clés']] };
const NAMES = { strat: 'Stratégie de base', bust: 'Probas blackjack', count: 'Comptage Hi-Lo', outs: 'Outs', odds: 'Pot odds', eq: 'Équités préflop', facts: 'Probas clés poker' };

/* ---------- Maths du blackjack ---------- */
const bjv = (r) => r == 14 ? 11 : r >= 10 ? 10 : r;
const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const upN = (u) => u == 11 ? 'As' : String(u);
const ACT = { H: ['Tirer', 'T'], S: ['Rester', 'R'], D: ['Doubler', 'D'], P: ['Séparer', 'S'], R: ['Abandonner', 'A'] };
const actC = (k) => `var(--color-act-${k.toLowerCase()})`;
const DB = { 2: .353, 3: .376, 4: .403, 5: .429, 6: .421, 7: .260, 8: .239, 9: .233, 10: .214, 11: .117 };
function bsHard(t, u) {
  if (t <= 8) return 'H'; if (t == 9) return u >= 3 && u <= 6 ? 'D' : 'H'; if (t == 10) return u <= 9 ? 'D' : 'H'; if (t == 11) return u <= 10 ? 'D' : 'H';
  if (t == 12) return u >= 4 && u <= 6 ? 'S' : 'H';
  if (t <= 16) { if (t == 16 && u >= 9) return 'R'; if (t == 15 && u == 10) return 'R'; return u <= 6 ? 'S' : 'H'; }
  return 'S';
}
function bsSoft(x, u) {
  if (x <= 3) return u == 5 || u == 6 ? 'D' : 'H'; if (x <= 5) return u >= 4 && u <= 6 ? 'D' : 'H'; if (x == 6) return u >= 3 && u <= 6 ? 'D' : 'H';
  if (x == 7) return u >= 3 && u <= 6 ? 'D' : u <= 8 ? 'S' : 'H'; return 'S';
}
function bsPair(p, u) {
  if (p == 11 || p == 8) return 'P'; if (p == 10) return 'S'; if (p == 9) return u == 7 || u >= 10 ? 'S' : 'P'; if (p == 7) return u <= 7 ? 'P' : 'H';
  if (p == 6) return u <= 6 ? 'P' : 'H'; if (p == 5) return bsHard(10, u); if (p == 4) return u == 5 || u == 6 ? 'P' : 'H'; return u <= 7 ? 'P' : 'H';
}
function bsFor(a, b, u) {
  const va = bjv(a), vb = bjv(b);
  if (va == vb) return { kind: 'pair', p: va, act: bsPair(va, u) };
  if (va == 11 || vb == 11) { const x = va == 11 ? vb : va; return { kind: 'soft', x, act: bsSoft(x, u) }; }
  return { kind: 'hard', t: va + vb, act: bsHard(va + vb, u) };
}
function ruleTxt(h) {
  if (h.kind == 'pair') return { 11: 'Toujours séparer les As.', 10: 'Ne jamais séparer les 10 : 20 est une excellente main, on reste.', 9: '9-9 : séparer contre 2 à 6, 8 et 9 ; rester contre 7, 10 et As.', 8: 'Toujours séparer les 8 : 16 est le pire total, deux mains qui partent de 8 valent bien mieux.', 7: '7-7 : séparer contre 2 à 7, sinon tirer.', 6: '6-6 : séparer contre 2 à 6, sinon tirer.', 5: '5-5 : ne jamais séparer, joue-la comme un 10 dur (doubler contre 2 à 9).', 4: '4-4 : séparer seulement contre 5 et 6, sinon tirer.', 3: '3-3 : séparer contre 2 à 7, sinon tirer.', 2: '2-2 : séparer contre 2 à 7, sinon tirer.' }[h.p];
  if (h.kind == 'soft') {
    const x = h.x; if (x <= 3) return `As-${x} : doubler contre 5 et 6, sinon tirer.`; if (x <= 5) return `As-${x} : doubler contre 4 à 6, sinon tirer.`;
    if (x == 6) return 'As-6 : doubler contre 3 à 6, sinon tirer. Un 17 souple ne suffit jamais pour rester.';
    if (x == 7) return 'As-7 : doubler contre 3 à 6, rester contre 2, 7 et 8, tirer contre 9, 10 et As.'; return `As-${x} : toujours rester.`;
  }
  const t = h.t; if (t <= 8) return '8 ou moins : toujours tirer, aucun risque de sauter.'; if (t == 9) return '9 : doubler contre 3 à 6, sinon tirer.';
  if (t == 10) return '10 : doubler contre 2 à 9, sinon tirer.'; if (t == 11) return '11 : doubler contre 2 à 10, tirer contre un As.';
  if (t == 12) return '12 : rester contre 4 à 6, sinon tirer.';
  if (t <= 16) return `13 à 16 : rester contre 2 à 6, sinon tirer.${t == 16 ? ' Abandonner 16 contre 9, 10 et As quand c’est autorisé.' : t == 15 ? ' Abandonner 15 contre un 10 quand c’est autorisé.' : ''}`;
  return '17 ou plus : toujours rester.';
}
const hiloV = (r) => r <= 6 ? 1 : r <= 9 ? 0 : -1;

/* ---------- Maths du poker ---------- */
const B5 = 759375;
function evalH(cs) {
  const cnt = Array(15).fill(0), suits = [[], [], [], []];
  for (const c of cs) { cnt[c.r]++; suits[c.s].push(c.r); }
  const enc = (cat, arr) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (arr[i] || 0); return v; };
  const sHigh = (set) => { for (let h = 14; h >= 5; h--) { let ok = true; for (let k = 0; k < 5; k++) { const r = h - k; if (!set[r == 1 ? 14 : r]) { ok = false; break; } } if (ok) return h; } return 0; };
  let fl = null; for (const s of suits) if (s.length >= 5) fl = s;
  if (fl) { const set = Array(15).fill(false); fl.forEach((r) => set[r] = true); const sh = sHigh(set); if (sh) return enc(8, [sh]); }
  const g = []; for (let r = 14; r >= 2; r--) if (cnt[r]) g.push([cnt[r], r]);
  g.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const rest = (ex) => g.filter((x) => !ex.includes(x[1])).map((x) => x[1]).sort((a, b) => b - a);
  if (g[0][0] == 4) return enc(7, [g[0][1], rest([g[0][1]])[0]]);
  if (g[0][0] == 3 && g[1] && g[1][0] >= 2) return enc(6, [g[0][1], g[1][1]]);
  if (fl) return enc(5, fl.slice().sort((a, b) => b - a).slice(0, 5));
  const set = Array(15).fill(false); for (let r = 2; r <= 14; r++) if (cnt[r]) set[r] = true; const sh = sHigh(set); if (sh) return enc(4, [sh]);
  if (g[0][0] == 3) return enc(3, [g[0][1], ...rest([g[0][1]]).slice(0, 2)]);
  if (g[0][0] == 2 && g[1] && g[1][0] == 2) { const hi = g[0][1], lo = g[1][1]; return enc(2, [hi, lo, rest([hi, lo])[0]]); }
  if (g[0][0] == 2) return enc(1, [g[0][1], ...rest([g[0][1]]).slice(0, 3)]);
  return enc(0, rest([]).slice(0, 5));
}
const cat = (v) => Math.floor(v / B5);
function findOuts(hero, board) {
  const used = [...hero, ...board]; const outs = [];
  for (const c of deck()) { if (used.some((u) => same(u, c))) continue; const k = cat(evalH([...hero, ...board, c])); if ((k == 4 || k == 5 || k == 8) && cat(evalH([...board, c])) < 4) outs.push(c); }
  return outs;
}
function genDraw(street) {
  for (let k = 0; k < 5000; k++) {
    const d = shuffle(deck()); const hero = d.slice(0, 2), board = d.slice(2, 2 + street);
    if (cat(evalH([...hero, ...board])) > 1) continue; const outs = findOuts(hero, board); if (outs.length >= 4) return { hero: hero.sort((a, b) => b.r - a.r), board, outs };
  }
}
function equity(h1, h2, n) {
  const used = [...h1, ...h2]; const rest = deck().filter((c) => !used.some((u) => same(u, c))); let w = 0, t = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 5; j++) { const k = j + R(rest.length - j); [rest[j], rest[k]] = [rest[k], rest[j]]; }
    const b = rest.slice(0, 5), a = evalH([...h1, ...b]), c = evalH([...h2, ...b]); if (a > c) w++; else if (a == c) t++;
  }
  return { w: w / n, t: t / n };
}
const RANKS = () => [...Array(13)].map((_, i) => i + 2);
const EQC = [
  { n: 'Paire contre paire plus petite', t: 'environ 80 / 20', g: () => { const p = rr(3, 14), q = rr(2, p - 1); return [[p, p], [q, q]]; } },
  { n: 'Paire contre deux cartes plus hautes', t: 'environ 55 / 45, le fameux « coin flip »', g: () => { const p = rr(2, 12), a = rr(p + 1, 14), b = rr(p + 1, 14); return a == b ? null : [[p, p], [Math.max(a, b), Math.min(a, b)]]; } },
  { n: 'Paire contre une carte au-dessus et une en dessous', t: 'environ 70 / 30', g: () => { const p = rr(3, 13); return [[p, p], [rr(p + 1, 14), rr(2, p - 1)]]; } },
  { n: 'Deux cartes hautes contre deux plus basses', t: 'environ 60 à 65 / 35 à 40', g: () => { const r = shuffle(RANKS()).slice(0, 4).sort((a, b) => b - a); return [[r[0], r[1]], [r[2], r[3]]]; } },
  { n: 'Main dominée : même carte, kicker plus faible', t: 'environ 70 à 75 / 25 à 30', g: () => { const r = shuffle(RANKS()).slice(0, 3); const x = r[0], k = [r[1], r[2]].sort((a, b) => b - a); return [[Math.max(x, k[0]), Math.min(x, k[0])], [Math.max(x, k[1]), Math.min(x, k[1])]]; } },
  { n: 'Paire contre une main qui contient sa carte', t: 'environ 90 / 10', g: () => { const p = rr(3, 14), k = rr(2, p - 1); return [[p, p], [p, k]]; } }];
function eqGen() {
  for (let k = 0; k < 300; k++) {
    const c = pick(EQC); const hr = c.g(); if (!hr) continue; const used = new Set();
    const mk = (r) => { for (let t = 0; t < 30; t++) { const s = R(4); if (!used.has(r * 4 + s)) { used.add(r * 4 + s); return { r, s }; } } return null; };
    const hand = (rs) => {
      if (rs[0] != rs[1] && Math.random() < .3) { for (let t = 0; t < 30; t++) { const s = R(4); if (!used.has(rs[0] * 4 + s) && !used.has(rs[1] * 4 + s)) { used.add(rs[0] * 4 + s); used.add(rs[1] * 4 + s); return [{ r: rs[0], s }, { r: rs[1], s }]; } } }
      return [mk(rs[0]), mk(rs[1])];
    };
    const A = hand(hr[0]), B = hand(hr[1]); if ([...A, ...B].some((x) => !x)) continue; return { c, A, B };
  }
}

/* ---------- Les chiffres à connaître ---------- */
const BJF = [
  ['Avantage du casino avec une stratégie de base parfaite ?', ['≈ 0,5 %', '≈ 2 %', '≈ 4 %', '≈ 8 %'], 0, 'Avec 6 jeux et le croupier qui reste sur 17 souple, la stratégie de base ramène l’avantage du casino autour de 0,5 %. Un joueur à l’instinct lui laisse souvent 2 % ou plus.'],
  ['Probabilité d’être servi un blackjack ?', ['≈ 2,4 %', '≈ 4,8 %', '≈ 8,3 %', '≈ 12 %'], 1, 'Il faut un As et une carte valant 10 : 2 × 1/13 × 4/13 ≈ 4,7 %, soit un blackjack toutes les 21 mains environ.'],
  ['Le croupier montre un As. Chance qu’il ait blackjack ?', ['≈ 15 %', '≈ 23 %', '≈ 31 %', '≈ 40 %'], 2, 'Il lui faut une carte valant 10 dessous : 4 rangs sur 13, soit environ 30,8 %. L’assurance paie 2 contre 1 : il faudrait plus de 33 % pour qu’elle soit rentable.'],
  ['L’assurance est-elle rentable sans compter les cartes ?', ['Oui, si j’ai 20', 'Oui, si j’ai blackjack', 'Non, jamais', 'Seulement en fin de sabot'], 2, 'L’assurance demande plus de 33 % de cartes à 10 pour être rentable, alors qu’il n’y en a qu’environ 31 % : le casino y garde environ 7 %. Même avec un blackjack, le « even money » est le même pari perdant.'],
  ['Quelle carte visible fait le plus sauter le croupier ?', ['4', '5', '6', '7'], 1, 'Le 5 (environ 42,9 %) devance de peu le 6 (environ 42,1 %) : avec un 6, le croupier peut tirer un As et faire 17 directement.'],
  ['Quelle part des cartes vaut 10 ?', ['≈ 23 %', '≈ 31 %', '≈ 38 %', '≈ 46 %'], 1, '10, valet, dame et roi : 4 rangs sur 13, soit environ 30,8 %. C’est la carte la plus probable sous la carte du croupier.'],
  ['Hi-Lo : combien valent 7, 8 et 9 ?', ['+1', '0', '−1', '+½'], 1, 'Hi-Lo : 2 à 6 valent +1, 7 à 9 valent 0, 10 à As valent −1. Un sabot complet totalise 0.'],
  ['True count à +3 : avantage approximatif du joueur ?', ['≈ −0,5 %', '≈ 0 %', '≈ +1 %', '≈ +3 %'], 2, 'Chaque point de true count rapporte environ +0,5 % au joueur, en partant d’environ −0,5 % : −0,5 + 3 × 0,5 ≈ +1 %.']];
const PKF = [
  ['Combien de combinaisons pour une paire précise (ex. KK) ?', ['4', '6', '12', '16'], 1, '4 rois, on en choisit 2 : 4 × 3 / 2 = 6 combinaisons.'],
  ['Combien de combinaisons pour une main assortie précise (ex. AKs) ?', ['4', '6', '12', '16'], 0, 'Une par couleur : 4 combinaisons.'],
  ['Combien de combinaisons pour une main dépareillée précise (ex. AKo) ?', ['4', '6', '12', '16'], 2, '4 × 4 = 16 combinaisons au total, moins les 4 assorties : 12.'],
  ['Tu as un As en main. Combien de combinaisons d’AK reste-t-il à l’adversaire ?', ['16', '12', '9', '8'], 1, 'Il ne reste que 3 As : 3 × 4 = 12 combinaisons au lieu de 16. C’est l’effet de blocage.'],
  ['Probabilité d’être servi une paire ?', ['2,4 %', '5,9 %', '9,1 %', '12,5 %'], 1, 'Une main sur 17 : la deuxième carte doit être une des 3 cartes du même rang parmi 51, soit 3/51 ≈ 5,9 %.'],
  ['Probabilité d’être servi AA ?', ['0,45 %', '0,9 %', '1,2 %', '2,1 %'], 0, '6 combinaisons sur 1 326 mains possibles : 1 fois sur 221, soit 0,45 %.'],
  ['Probabilité d’être servi AK (assortie ou non) ?', ['0,3 %', '0,6 %', '1,2 %', '2,4 %'], 2, '16 combinaisons sur 1 326 : environ 1,2 %, une fois sur 83.'],
  ['Avec une paire en main, chance de toucher un brelan ou mieux au flop ?', ['5,9 %', '11,8 %', '19 %', '25 %'], 1, 'Environ 11,8 %, soit à peu près 1 fois sur 8,5. D’où le « set mining » : il faut pouvoir gagner gros quand ça touche.'],
  ['Avec deux cartes assorties, chance que le flop t’apporte une couleur ?', ['0,8 %', '3,2 %', '6,5 %', '10,9 %'], 0, 'Il faut 3 cartes de ta couleur sur 3 : environ 0,84 %. Un tirage couleur au flop arrive bien plus souvent (environ 10,9 %).'],
  ['Avec deux cartes assorties, chance de floper un tirage couleur (4 cartes) ?', ['5,2 %', '10,9 %', '19,1 %', '24 %'], 1, 'Deux cartes de ta couleur sur trois au flop : environ 10,9 %.'],
  ['Deux cartes non appariées : chance d’apparier au moins une des deux au flop ?', ['17 %', '32 %', '48 %', '60 %'], 1, 'Environ 32 %, à peu près une fois sur trois. Les deux autres fois, tu rates complètement le flop.'],
  ['Tirage couleur (9 outs) au flop : chance de toucher d’ici la river ?', ['19,6 %', '26 %', '35 %', '45 %'], 2, '1 − (38/47 × 37/46) ≈ 35 %. Règle du 4 : 9 × 4 = 36 %, puis on retire 1 point au-delà de 8 outs.'],
  ['Tirage quinte par les deux bouts (8 outs) au flop : chance d’ici la river ?', ['17,4 %', '24 %', '31,5 %', '40 %'], 2, 'Environ 31,5 %. Règle du 4 : 8 × 4 = 32 %.'],
  ['Quinte ventrale (4 outs) au turn : chance de toucher à la river ?', ['4,3 %', '8,7 %', '16,5 %', '20 %'], 1, '4/46 ≈ 8,7 %. Règle du 2 : 4 × 2 = 8 %.'],
  ['Tirage couleur et quinte (15 outs) au flop : chance d’ici la river ?', ['32,6 %', '45 %', '54,1 %', '65 %'], 2, 'Environ 54,1 % : tu es favori contre une paire, même sans rien en main pour l’instant.'],
  ['L’adversaire mise la moitié du pot. Équité minimale pour suivre ?', ['20 %', '25 %', '33 %', '40 %'], 1, 'Tu paies 0,5 pour un pot final de 2 : 0,5 / 2 = 25 %.'],
  ['L’adversaire mise la taille du pot. Équité minimale pour suivre ?', ['25 %', '29 %', '33 %', '50 %'], 2, 'Tu paies 1 pour un pot final de 3 : 1/3 ≈ 33 %.'],
  ['L’adversaire mise les deux tiers du pot. Équité minimale pour suivre ?', ['20 %', '25 %', '28,6 %', '40 %'], 2, 'Tu paies 2/3 pour un pot final de 7/3 : 2/7 ≈ 28,6 %.'],
  ['Formule de l’équité nécessaire pour suivre une mise B dans un pot P ?', ['B / P', 'B / (P + B)', 'B / (P + 2B)', 'P / (P + 2B)'], 2, 'Le pot final contient P, la mise adverse B et ton call B : tu risques B pour un total de P + 2B.']];

/* ---------- Le moteur des questions ---------- */
let Q = null, timer = null;
function opts(val, pool, gap = .03) { const out = [val]; for (const v of shuffle(pool.slice())) { if (out.length >= 4) break; if (v > 0 && v < 1 && out.every((o) => Math.abs(o - v) >= gap)) out.push(v); } return shuffle(out); }
function mcqQ(o) {
  return {
    key: o.key, kicker: o.kicker, prompt: o.prompt, felt: o.felt,
    controls: `<div class="opts">${o.options.map((s, i) => `<button class="opt ${o.txt ? 'txt' : ''}" data-a="${i}"><kbd>${i + 1}</kbd><span>${s}</span></button>`).join('')}</div>`,
    keys: Object.fromEntries(o.options.map((_, i) => [String(i + 1), String(i)])),
    check(v) { const ok = +v == o.correct; record(o.key, ok); return { ok, correct: o.correct, then: o.then, html: `<p class="verdict">${ok ? 'Juste.' : 'Raté.'}</p>${o.expl}` }; },
  };
}
function factQ(f, key, kicker, felt) { return mcqQ({ key, kicker, prompt: f[0], felt, options: f[1], correct: f[2], txt: true, expl: `<p>${f[3]}</p>` }); }
const numCtl = (ph, mode = 'text') => `<form class="num"><input type="text" inputmode="${mode}" autocomplete="off" placeholder="${ph}" aria-label="Ta réponse"><button class="btn">Valider</button></form>`;

function show(q) { Q = q; $('#feltIn').innerHTML = q.felt || ''; renderSlip(); }
function renderSlip() {
  const q = Q, r = q.res, st = S.stats[q.key] || { n: 0, ok: 0 };
  const ctl = typeof q.controls == 'function' ? q.controls() : q.controls;
  $('#slip').innerHTML = `<p class="kick">${q.kicker}</p><h2>${q.prompt}</h2><div class="ctl">${ctl}</div><div class="fb ${r ? (r.ok ? 'good' : 'bad') : ''}">${r ? r.html : ''}</div><div class="slip-foot"><span>${st.n ? `${st.ok} sur ${st.n} justes dans cet exercice (${Math.round(st.ok / st.n * 100)} %)` : 'Première question de cet exercice'}</span>${r ? `<button class="btn btn--ink" data-next>${r.then ? 'Continuer' : 'Suivant'}<kbd>Entrée</kbd></button>` : ''}</div>`;
  if (r) {
    $('#slip .ctl').querySelectorAll('button,input').forEach((b) => {
      b.disabled = true; const v = b.dataset.a; if (v == null) return;
      if (v == String(r.correct)) b.classList.add('ok'); else if (v == String(r.given)) b.classList.add('ko');
    });
    const inp = $('#slip .ctl input'); if (inp && r.inputVal != null) inp.value = r.inputVal;
    const o = $('#eqV'); if (o && r.inputVal != null) o.textContent = r.inputVal + ' %';
    const nb = $('[data-next]'); if (nb) nb.focus({ preventScroll: true });
  } else { const i = $('#slip input[type=text]'); if (i && matchMedia('(pointer:fine)').matches) i.focus({ preventScroll: true }); }
}
function answer(v) { if (!Q || Q.res || !Q.check) return; const r = Q.check(v); if (!r) return; r.given = v; Q.res = r; renderSlip(); }
function next() { if (!Q || !Q.res) return; if (Q.res.then) { const q = Q.res.then; Q = q; if (q.felt) $('#feltIn').innerHTML = q.felt; renderSlip(); } else newQ(); }
function newQ() { clearTimeout(timer); const m = S[S.tab]; const g = { strat: genStrat, bust: genBust, count: genCount, outs: genOuts, odds: genOdds, eq: genEq, facts: genFacts }[m]; show(g()); }

/* ---------- Blackjack ---------- */
const bjFelt = (up, mine) => `<div class="seat"><span class="lab">Croupier</span><div class="hand">${up ? cardH(up, 0) + cardH(null, 1) : slot() + slot()}</div></div><div class="mid"></div><div class="seat"><div class="hand">${mine ? mine.map((c, i) => cardH(c, i + 2)).join('') : slot() + slot()}</div><span class="lab">Toi</span></div>`;
function genStrat() {
  let a, b, u;
  if (S.miss.length && Math.random() < .3) [a, b, u] = pick(S.miss);
  else {
    const want = Math.random() < .45 ? 'hard' : Math.random() < .5 ? 'soft' : 'pair';
    for (let k = 0; k < 500; k++) {
      a = rr(2, 14); b = rr(2, 14); u = rr(2, 14); const va = bjv(a), vb = bjv(b); const pair = va == vb, soft = !pair && (va == 11 || vb == 11);
      if (soft && va + vb == 21) continue; const got = pair ? 'pair' : soft ? 'soft' : 'hard'; if (got != want) continue;
      if (got == 'hard' && (va + vb >= 17 || va + vb <= 8) && Math.random() < .85) continue; break;
    }
  }
  const uv = bjv(u), h = bsFor(a, b, uv), mine = [{ r: a, s: R(4) }, { r: b, s: R(4) }];
  const label = h.kind == 'pair' ? `Paire de ${h.p == 11 ? 'As' : h.p}` : h.kind == 'soft' ? `${11 + h.x} souple` : `${h.t} dur`;
  return {
    key: 'strat', kicker: 'Stratégie de base', prompt: `${label} contre un ${upN(uv)}. Ta décision ?`, felt: bjFelt({ r: u, s: R(4) }, mine),
    controls: `<div class="chips">${'HSDPR'.split('').map((k) => `<button class="chip" data-a="${k}" style="--c:${actC(k)}" ${k == 'P' && h.kind != 'pair' ? 'disabled' : ''} aria-label="${ACT[k][0]}"><span>${ACT[k][1]}</span><em>${ACT[k][0]}</em></button>`).join('')}</div>`,
    keys: { t: 'H', r: 'S', d: 'D', s: 'P', a: 'R' },
    check(v) {
      const ok = v == h.act; record('strat', ok); const id = [a, b, u].join(); S.miss = S.miss.filter((m) => m.join() != id);
      if (!ok) { S.miss.push([a, b, u]); if (S.miss.length > 40) S.miss.shift(); } save();
      return { ok, correct: h.act, html: `<p class="verdict">${ok ? 'Juste.' : `Non : il fallait ${ACT[h.act][0].toLowerCase()}.`}</p><p>${ruleTxt(h)}${h.act == 'R' ? ' Sans abandon possible : tirer.' : ''}</p><p class="aside">Avec un ${upN(uv)} visible, le croupier saute dans environ ${fmtP(DB[uv], 0)} des cas.${ok ? '' : ' Cette main reviendra plus souvent.'}</p>` };
    },
  };
}
function genBust() {
  const x = Math.random();
  if (x < .4) {
    const u = rr(2, 14), uv = bjv(u), val = DB[uv]; const vals = opts(val, [...Object.values(DB), .5, .3, .15, .06]);
    return mcqQ({ key: 'bust', kicker: 'Probas blackjack', prompt: `Le croupier montre un ${upN(uv)}. Quelle chance qu’il saute ?`, felt: bjFelt({ r: u, s: R(4) }, null),
      options: vals.map((v) => fmtP(v)), correct: vals.indexOf(val),
      expl: `<p>Avec un ${upN(uv)} visible, il saute dans environ ${fmtP(val)} des cas. ${uv <= 6 ? 'Avec une carte faible (2 à 6), il doit tirer sur des totaux fragiles : c’est pour ça que tu restes sur 12 à 16.' : 'Avec 7 ou plus, il finit souvent entre 17 et 21 : un 12 à 16 doit s’améliorer.'}</p><p class="aside">6 jeux, croupier reste sur 17 souple, une fois écarté son blackjack.</p>` });
  }
  if (x < .7) {
    const t = rr(12, 19); let a, b; do { a = rr(2, 10); b = t - a; } while (b < 2 || b > 10 || a == b);
    const rk = (v) => v == 10 ? rr(10, 13) : v; const n = t - 12 + 4, val = n / 13, lo = 22 - t;
    const vals = opts(val, [...Array(9)].map((_, k) => (k + 4) / 13));
    return mcqQ({ key: 'bust', kicker: 'Probas blackjack', prompt: `Tu as ${t} dur et tu tires une carte. Quel risque de sauter ?`, felt: bjFelt(null, [{ r: rk(a), s: R(4) }, { r: rk(b), s: R(4) }]),
      options: vals.map((v) => fmtP(v)), correct: vals.indexOf(val),
      expl: `<p>Tu sautes avec ${lo >= 10 ? 'toute carte valant 10 (10, J, Q, K)' : `toute carte de ${lo} ou plus`} : ${n} rangs sur 13, soit ${fmtP(val)}.</p><p class="aside">Calcul simple, comme si le sabot était infini ; l’écart avec 6 jeux est minime.</p>` });
  }
  return factQ(pick(BJF), 'bust', 'Probas blackjack', bjFelt({ r: 14, s: R(4) }, null));
}
function genCount() {
  S.cfg = S.cfg || { sp: 900, len: 20 };
  const col = (lab, rs) => `<div><b>${lab}</b>${rs.map((r) => miniH({ r, s: R(4) })).join('')}</div>`;
  return {
    key: 'count', kicker: 'Comptage Hi-Lo', prompt: 'Les cartes défilent : tiens le compte de tête.',
    felt: `<div class="hilo">${col('+1', [2, 3, 4, 5, 6])}${col('0', [7, 8, 9])}${col('−1', [10, 11, 12, 13, 14])}</div>`,
    onEnter: runCount,
    controls: () => `<p class="lbl">Vitesse</p><div class="seg">${[[1300, 'Lente'], [900, 'Moyenne'], [600, 'Rapide'], [400, 'Casino']].map(([v, l]) => `<button class="${S.cfg.sp == v ? 'on' : ''}" data-sp="${v}">${l}</button>`).join('')}</div><p class="lbl">Nombre de cartes</p><div class="seg">${[10, 20, 30, 52].map((v) => `<button class="${S.cfg.len == v ? 'on' : ''}" data-len="${v}">${v}</button>`).join('')}</div><button class="btn btn--ink" data-start>Distribuer<kbd>Entrée</kbd></button>`,
  };
}
function runCount() {
  const cfg = S.cfg, d = shuffle(deck().concat(deck())).slice(0, cfg.len); let i = 0, rc = 0; d.forEach((c) => rc += hiloV(c.r));
  Q = { key: 'count', kicker: 'Comptage Hi-Lo', prompt: 'Compte dans ta tête…', controls: '<p class="aside">Pas de doigts, pas de notes. Seul le total compte.</p><button class="btn btn--ghost" data-stop>Arrêter</button>' }; renderSlip();
  const step = () => { if (i >= d.length) { askRC(d, rc); return; } $('#feltIn').innerHTML = `<div class="flash">${cardH(d[i], 0, 'xl')}<span class="ctr">${i + 1} sur ${d.length}</span></div>`; i++; timer = setTimeout(step, cfg.sp); }; step();
}
function askRC(cards, rc) {
  show({ key: 'count', kicker: 'Comptage Hi-Lo', prompt: `Compte courant après ${cards.length} cartes ?`, felt: '<div class="flash"><p>Fin de la donne</p></div>', controls: numCtl('Ex. +3 ou −2'),
    check(v) { const n = parseNum(v); if (isNaN(n)) return null; const ok = n === rc; record('count', ok);
      return { ok, inputVal: v, then: tcQ(), html: `<p class="verdict">${ok ? 'Juste.' : `Raté : le compte était ${sgn(rc)}.`}</p><p>${cards.map((c) => `<span class="sq v${hiloV(c.r) + 1}">${rn(c.r)}<small>${sgn(hiloV(c.r))}</small></span>`).join('')}</p>` }; } });
}
function tcQ() {
  let rc; do rc = rr(-10, 14); while (!rc); const d = pick([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]), tc = rc / d, tr = Math.trunc(tc), ro = Math.round(tc);
  return { key: 'count', kicker: 'Comptage Hi-Lo', prompt: 'Convertis en true count.', felt: `<div class="tcf"><div><b>${sgn(rc)}</b><span>compte courant</span></div><div><b>${fmt(d)}</b><span>jeux restants</span></div></div>`, controls: numCtl('True count'),
    check(v) { const n = parseNum(v); if (isNaN(n)) return null; const ok = n === tr || n === ro; record('count', ok); const edge = -.5 + .5 * tr;
      return { ok, inputVal: v, html: `<p class="verdict">${ok ? 'Juste.' : `Raté : ${sgn(tr)}.`}</p><p>${sgn(rc)} ÷ ${fmt(d)} = ${fmt(tc).replace('-', '−')}, on arrondit vers zéro : ${sgn(tr)}. Avantage du joueur ≈ ${edge > 0 ? '+' : ''}${fmt(edge).replace('-', '−')} %.</p><p class="aside">${tr >= 2 ? 'True count de +2 ou plus : c’est le moment d’augmenter la mise.' : 'En dessous de +2, mise minimale.'} Estime les jeux restants en regardant la défausse.</p>` }; } };
}

/* ---------- Poker ---------- */
const pkFelt = (hero, board, opp, mid = '') => `<div class="seat"><span class="lab">Adversaire</span><div class="hand">${opp ? opp.map((c, i) => cardH(c, i)).join('') : cardH(null, 0) + cardH(null, 1)}</div></div><div class="mid">${mid}<div class="board">${[0, 1, 2, 3, 4].map((i) => board[i] ? cardH(board[i], i + 2) : slot()).join('')}</div></div><div class="seat"><div class="hand">${hero.map((c, i) => cardH(c, i + 2)).join('')}</div><span class="lab">Toi</span></div>`;
function genOuts() {
  const street = Math.random() < .65 ? 3 : 4, g = genDraw(street), o = g.outs.length;
  const fl = g.outs.filter((c) => { const k = cat(evalH([...g.hero, ...g.board, c])); return k == 5 || k == 8; }), st = g.outs.filter((c) => !fl.includes(c));
  const val = street == 3 ? 1 - (47 - o) * (46 - o) / (47 * 46) : o / 46, m = street == 3 ? 4 : 2, rule = o * m - (street == 3 && o > 8 ? o - 8 : 0);
  const vals = opts(val, [val * .5, val * .62, val * 1.45, val * 1.7, val + .14, val - .12, val + .22]);
  const step2 = mcqQ({ key: 'outs', kicker: 'Outs', prompt: street == 3 ? `${o} outs au flop. Chance de toucher d’ici la river ?` : `${o} outs au turn. Chance de toucher à la river ?`,
    options: vals.map((v) => fmtP(v)), correct: vals.indexOf(val),
    expl: `<p>Exact : ${fmtP(val)}. Règle du ${m} : ${o} × ${m} = ${o * m} %${street == 3 && o > 8 ? `, moins ${o - 8} point${o > 9 ? 's' : ''} au-delà de 8 outs, soit ${rule} %` : ''}.</p>` });
  return { key: 'outs', kicker: 'Outs', prompt: 'Combien d’outs pour finir quinte ou couleur ?', felt: pkFelt(g.hero, g.board, null), controls: numCtl('Nombre d’outs', 'numeric'),
    check(v) { const n = parseNum(v); if (isNaN(n)) return null; const ok = n === o; record('outs', ok);
      return { ok, inputVal: v, then: step2, html: `<p class="verdict">${ok ? 'Juste.' : `Raté : ${o} outs.`}</p><p>${fl.length ? `${fl.length} pour la couleur` : ''}${fl.length && st.length ? ', ' : ''}${st.length ? `${st.length} pour la quinte` : ''}${fl.length && st.length ? ' (sans compter deux fois les cartes communes)' : ''} :</p><p>${g.outs.sort((a, b) => b.r - a.r).map(miniH).join('')}</p>` }; } };
}
function genOdds() {
  let g, pot, bet, need, eq;
  for (let k = 0; k < 80; k++) { g = genDraw(4); eq = g.outs.length / 46; pot = pick([60, 80, 100, 120, 150, 200, 240, 300, 400]); bet = Math.round(pot * pick([1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 1.5, 2]) / 5) * 5; need = bet / (pot + 2 * bet); if (Math.abs(eq - need) >= .025) break; }
  const o = g.outs.length, call = eq >= need;
  const mid = `<div class="pills"><span class="pill">${stack(4, 'var(--color-act-h)')}<span>${pot}<small>pot</small></span></span><span class="pill">${stack(3, 'var(--color-laiton)')}<span>${bet}<small>mise adverse</small></span></span></div>`;
  return { key: 'odds', kicker: 'Pot odds', prompt: `Pot de ${pot}, l’adversaire mise ${bet}. Tu as ${o} outs pour la river. Tu suis ?`, felt: pkFelt(g.hero, g.board, null, mid),
    controls: `<div class="opts"><button class="opt txt" data-a="call"><kbd>S</kbd><span>Suivre ${bet}</span></button><button class="opt txt" data-a="fold"><kbd>C</kbd><span>Se coucher</span></button></div>`,
    keys: { s: 'call', c: 'fold' },
    check(v) { const ok = (v == 'call') == call; record('odds', ok);
      return { ok, correct: call ? 'call' : 'fold', html: `<p class="verdict">${ok ? 'Juste.' : call ? 'Il fallait suivre.' : 'Il fallait se coucher.'}</p><p>Tu paies ${bet} pour un pot final de ${pot + 2 * bet} : il te faut ${bet} / ${pot + 2 * bet} = <b>${fmtP(need)}</b> d’équité (cote de ${fmt((pot + bet) / bet)} contre 1).</p><p>Ton équité : ${o} / 46 = <b>${fmtP(eq)}</b> (règle du 2 : ${2 * o} %). ${call ? 'Suivre est rentable à long terme.' : 'Suivre perd de l’argent à long terme.'}</p><p class="aside">Sans gains implicites : si tu peux gagner plus quand tu touches, un call limite peut devenir correct.</p>` }; } };
}
function genEq() {
  const { c, A, B } = eqGen(), sw = Math.random() < .5, H = (sw ? B : A).sort((a, b) => b.r - a.r), V = (sw ? A : B).sort((a, b) => b.r - a.r);
  const e = equity(H, V, 7000), eq = e.w + e.t / 2;
  return { key: 'eq', kicker: 'Équités préflop', prompt: 'Ton équité avant le flop, à vue de nez ?', felt: pkFelt(H, [], V),
    controls: `<div class="eqv"><output id="eqV">50 %</output></div><input id="eqR" type="range" min="0" max="100" value="50" aria-label="Ton équité en pourcentage"><button class="btn btn--ink" data-a="go">Valider<kbd>Entrée</kbd></button>`,
    onEnter: () => answer('go'),
    check() { const g = +$('#eqR').value, err = Math.round(Math.abs(g - eq * 100)), ok = err <= 5; record('eq', ok);
      return { ok, inputVal: g, html: `<p class="verdict">${ok ? `Juste, à ${err} point${err > 1 ? 's' : ''} près.` : err <= 10 ? `Proche : ${err} points d’écart.` : `Raté : ${err} points d’écart.`}</p><div class="meter"><i style="width:${(eq * 100).toFixed(1)}%"></i><b style="left:${g}%"></b></div><p class="mleg"><span>Toi ${fmtP(eq)}</span><span>Adversaire ${fmtP(1 - eq)}</span></p><p>${c.n} : ${c.t}.${sw ? ' Ici, tu as la seconde main.' : ''}</p><p class="aside">Simulation de 7 000 tableaux ; les égalités (${fmtP(e.t)}) comptent pour moitié. Le trait marque ta réponse.</p>` }; } };
}
function genFacts() { const d = shuffle(deck()); return factQ(pick(PKF), 'facts', 'Probas clés', pkFelt([d[0], d[1]], [])); }

/* ---------- Mémo et progrès ---------- */
const arc = (pk) => {
  const [a, b] = pk ? ['Texas Hold’em', 'No limit'] : ['Le blackjack paie 3 pour 2', 'Le croupier reste sur tous les 17'];
  return `<svg class="arc" viewBox="0 0 600 220" aria-hidden="true"><defs><path id="a1" d="M40,40 Q300,200 560,40"/><path id="a2" d="M110,92 Q300,214 490,92"/></defs><text><textPath href="#a1" startOffset="50%" text-anchor="middle">${a}</textPath></text><text class="arc__small"><textPath href="#a2" startOffset="50%" text-anchor="middle">${b}</textPath></text></svg>`;
};
function bsTable(lab, rows, fn) {
  return `<div class="scroll"><table class="bs"><thead><tr><th>${lab}</th>${UPS.map((u) => `<th>${u == 11 ? 'A' : u}</th>`).join('')}</tr></thead><tbody>${rows.map(([l, v]) => `<tr><th>${l}</th>${UPS.map((u) => { const x = fn(v, u); return `<td style="--c:${actC(x)}" title="${ACT[x][0]}">${ACT[x][1]}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function memoH() {
  const legend = `<div class="legend">${'HSDPR'.split('').map((k) => `<span><i style="--c:${actC(k)}"></i>${ACT[k][1]} : ${ACT[k][0]}</span>`).join('')}</div>`;
  const hard = [['5–8', 8], ...[9, 10, 11, 12, 13, 14, 15, 16].map((t) => [t, t]), ['17+', 17]], soft = [2, 3, 4, 5, 6, 7, 8, 9].map((x) => [`A,${x}`, x]), pairs = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((p) => [p == 11 ? 'A,A' : `${p},${p}`, p]);
  const outs = [2, 4, 6, 8, 9, 12, 15].map((o) => [o, o / 46, 1 - (47 - o) * (46 - o) / (47 * 46)]);
  const po = [['1/3 du pot', 1 / 3], ['1/2 pot', 1 / 2], ['2/3 du pot', 2 / 3], ['3/4 du pot', 3 / 4], ['Pot', 1], ['1,5 pot', 1.5], ['2 pots', 2]];
  return `<div class="sheets">
  <section class="sheet sheet--wide"><h3>Stratégie de base</h3><p class="sub">Ta main en ligne, la carte du croupier en colonne. 6 jeux, le croupier reste sur 17 souple.</p>${legend}
  <h4>Mains dures</h4>${bsTable('Total', hard, bsHard)}<h4>Mains souples</h4>${bsTable('Main', soft, bsSoft)}<h4>Paires</h4>${bsTable('Paire', pairs, bsPair)}
  <p class="aside">Doubler (D) quand c’est interdit : tirer, sauf As-7 où l’on reste. Abandon interdit : tirer.</p></section>
  <div class="sheets__col">
  <section class="sheet"><h3>Le croupier saute</h3><p class="sub">Selon sa carte visible. En rouge, la zone où tu restes dès 12 ou 13.</p>${UPS.map((u) => `<div class="bar"><span>${u == 11 ? 'As' : u}</span><span class="track"><b style="width:${DB[u] * 100 / .5}%;--c:${u <= 6 ? 'var(--color-act-h)' : 'var(--color-act-s)'}"></b></span><span>${fmtP(DB[u])}</span></div>`).join('')}</section>
  <section class="sheet"><h3>Comptage Hi-Lo</h3><table class="t"><tbody><tr><td>2, 3, 4, 5, 6</td><td class="n"><b>+1</b></td></tr><tr><td>7, 8, 9</td><td class="n"><b>0</b></td></tr><tr><td>10, J, Q, K, As</td><td class="n"><b>−1</b></td></tr></tbody></table>
  <p class="after">True count = compte courant ÷ jeux restants, arrondi vers zéro. Chaque point ajoute environ 0,5 % à l’avantage du joueur, en partant de −0,5 %.</p></section></div>
  <section class="sheet"><h3>Outs et probabilités</h3><p class="sub">Règle du 4 au flop, du 2 au turn.</p><table class="t"><thead><tr><th>Outs</th><th>Exemple</th><th class="n">Turn → river</th><th class="n">Flop → river</th></tr></thead><tbody>${outs.map(([o, a, b]) => `<tr><td><b>${o}</b></td><td>${{ 2: 'Paire vers brelan', 4: 'Quinte ventrale', 6: 'Deux overcards', 8: 'Quinte par les deux bouts', 9: 'Tirage couleur', 12: 'Couleur et ventrale', 15: 'Couleur et quinte' }[o]}</td><td class="n">${fmtP(a)}</td><td class="n">${fmtP(b)}</td></tr>`).join('')}</tbody></table></section>
  <section class="sheet"><h3>Pot odds</h3><p class="sub">Équité minimale pour suivre : mise ÷ (pot + 2 × mise).</p><table class="t"><thead><tr><th>Mise adverse</th><th class="n">Cote</th><th class="n">Équité requise</th></tr></thead><tbody>${po.map(([l, f]) => `<tr><td>${l}</td><td class="n">${fmt((1 + f) / f)} contre 1</td><td class="n"><b>${fmtP(f / (1 + 2 * f))}</b></td></tr>`).join('')}</tbody></table></section>
  <section class="sheet"><h3>Équités préflop</h3><table class="t"><tbody>${EQC.map((c) => `<tr><td>${c.n}</td><td class="n">${c.t.replace(', le fameux « coin flip »', '')}</td></tr>`).join('')}</tbody></table>
  <h4>Combinaisons</h4><table class="t"><tbody><tr><td>Paire précise (KK)</td><td class="n">6</td></tr><tr><td>Main assortie (AKs)</td><td class="n">4</td></tr><tr><td>Main dépareillée (AKo)</td><td class="n">12</td></tr><tr><td>Main non paire au total (AK)</td><td class="n">16</td></tr><tr><td>Mains de départ possibles</td><td class="n">1 326</td></tr></tbody></table></section>
  </div>`;
}
function progH() {
  const keys = Object.keys(NAMES); let n = 0, o = 0; keys.forEach((k) => { const s = S.stats[k]; if (s) { n += s.n; o += s.ok; } });
  const lbl = (m) => { const [a, b, u] = m, h = bsFor(a, b, bjv(u)); return `${h.kind == 'pair' ? `Paire de ${h.p == 11 ? 'As' : h.p}` : h.kind == 'soft' ? `As-${h.x}` : `${h.t} dur`} contre ${upN(bjv(u))}`; };
  return `<div class="sheets"><section class="sheet"><h3>${n ? `${o} réponses justes sur ${n}` : 'Pas encore de réponse'}</h3><p class="sub">${n ? `Réussite globale ${Math.round(o / n * 100)} %, meilleure série ${S.best}.` : 'Joue quelques mains : ta réussite par exercice s’affichera ici.'}</p>
  ${keys.map((k) => { const s = S.stats[k] || { n: 0, ok: 0 }, p = s.n ? s.ok / s.n : 0; return `<div class="bar pbar"><span>${NAMES[k]}</span><span class="track"><b style="width:${p * 100}%;--c:${p >= .85 ? 'var(--color-ok)' : p >= .6 ? 'var(--color-laiton)' : 'var(--color-act-h)'}"></b></span><span>${s.n ? `${Math.round(p * 100)} % (${s.n})` : 'pas encore'}</span></div>`; }).join('')}
  <p class="aside after">Vise 85 % ou plus sur la stratégie de base avant de passer au comptage.</p><button class="btn btn--ghost" data-reset>Remettre à zéro</button></section>
  <section class="sheet"><h3>Mains à revoir</h3><p class="sub">Tes erreurs de stratégie de base. Elles reviennent plus souvent jusqu’à ce que tu les réussisses.</p>${S.miss.length ? `<table class="t"><tbody>${S.miss.slice().reverse().map((m) => { const h = bsFor(m[0], m[1], bjv(m[2])); return `<tr><td>${lbl(m)}</td><td class="n"><b>${ACT[h.act][0]}</b></td></tr>`; }).join('')}</tbody></table>` : '<p>Aucune pour l’instant.</p>'}</section></div>`;
}

/* ---------- Affichage et commandes ---------- */
function setHash() {
  const m = MODES[S.tab] ? '/' + MHASH[S[S.tab]] : '';
  try { const h = '#' + HASH[S.tab] + m; if (location.hash != h) history.replaceState(null, '', h); } catch (e) {}
}
function render() {
  clearTimeout(timer); Q = null; renderHead();
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button role="tab" aria-selected="${S.tab == k}" data-tab="${k}">${l}</button>`).join('');
  const m = MODES[S.tab];
  $('#modes').innerHTML = m ? m.map(([k, l]) => `<button class="${S[S.tab] == k ? 'on' : ''}" aria-pressed="${S[S.tab] == k}" data-mode="${k}">${l}</button>`).join('') : '';
  $('#modes').hidden = !m;
  if (m) {
    $('#view').innerHTML = `<section class="stage"><div class="felt"><svg class="frame" data-draw="frame" aria-hidden="true"></svg>${arc(S.tab == 'pk')}<div class="felt-in" id="feltIn"></div></div><aside class="slip" id="slip" aria-live="polite"></aside></section>`;
    if (window.sabotDraw) window.sabotDraw.frame($('.felt .frame'));
    newQ();
  } else $('#view').innerHTML = S.tab == 'memo' ? memoH() : progH();
  setHash();
}
function fromHash() {
  const [h, mh] = location.hash.slice(1).split('/');
  const k = Object.keys(HASH).find((x) => HASH[x] == h); if (!k) return false;
  let changed = k != S.tab; S.tab = k;
  const mk = mh && Object.keys(MHASH).find((x) => MHASH[x] == mh);
  if (mk && MODES[k] && MODES[k].some(([x]) => x == mk) && S[k] != mk) { S[k] = mk; changed = true; }
  return changed;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t || t.disabled) return;
  if (t.dataset.tab) { S.tab = t.dataset.tab; save(); render(); return; }
  if (t.dataset.mode) { S[S.tab] = t.dataset.mode; save(); render(); return; }
  if (t.hasAttribute('data-next')) { next(); return; }
  if (t.dataset.a != null && t.closest('#slip')) { answer(t.dataset.a); return; }
  if (t.dataset.sp) { S.cfg.sp = +t.dataset.sp; save(); renderSlip(); return; }
  if (t.dataset.len) { S.cfg.len = +t.dataset.len; save(); renderSlip(); return; }
  if (t.hasAttribute('data-start')) { runCount(); return; }
  if (t.hasAttribute('data-stop')) { newQ(); return; }
  if (t.hasAttribute('data-reset')) {
    if (t.dataset.armed) { S.stats = {}; S.streak = 0; S.best = 0; S.miss = []; save(); render(); }
    else { t.dataset.armed = '1'; t.textContent = 'Confirmer la remise à zéro'; }
  }
});
document.addEventListener('submit', (e) => { e.preventDefault(); const i = e.target.querySelector('input'); if (!i || !i.value.trim()) return; answer(i.value.trim()); });
document.addEventListener('input', (e) => { if (e.target.id == 'eqR') $('#eqV').textContent = e.target.value + ' %'; });
document.addEventListener('keydown', (e) => {
  if (!Q || e.metaKey || e.ctrlKey || e.altKey) return; const inText = e.target.matches('input[type=text]');
  if (Q.res && e.key == 'Enter') { e.preventDefault(); next(); return; }
  if (Q.res || inText) return;
  if (e.key == 'Enter' && Q.onEnter && !e.target.closest('button')) { e.preventDefault(); Q.onEnter(); return; }
  const k = Q.keys && Q.keys[e.key.toLowerCase()]; if (k != null) { e.preventDefault(); answer(k); }
});
window.addEventListener('hashchange', () => { if (fromHash()) { save(); render(); } });
fromHash(); render();
}
