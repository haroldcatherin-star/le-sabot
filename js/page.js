// Les ornements Art déco (dessinés en SVG) et la main d'essai.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const css = getComputedStyle(document.documentElement);
  const C = (n) => css.getPropertyValue('--color-' + n).trim();
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  // ---------- Ornements ----------
  const draw = {
    // Les rayons du soleil, derrière l'éventail
    rays(svg) {
      svg.setAttribute('viewBox', '-900 -900 1800 1800');
      const g = el('g', { stroke: C('laiton') }, svg);
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        el('line', { x1: Math.cos(a) * 170, y1: Math.sin(a) * 170, x2: Math.cos(a) * 900, y2: Math.sin(a) * 900, 'stroke-opacity': i % 2 ? 0.1 : 0.24 }, g);
      }
      for (const r of [210, 226]) el('circle', { r, fill: 'none', stroke: C('laiton'), 'stroke-opacity': 0.35 }, svg);
    },
    // Le cadre à redents, redessiné à chaque changement de taille
    frame(svg) {
      const color = svg.dataset.color ? C(svg.dataset.color) : C('laiton');
      const paint = () => {
        const { width: w, height: h } = svg.getBoundingClientRect();
        if (!w) return;
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.innerHTML = '';
        const path = (m, s, op) => {
          const x0 = m, y0 = m, x1 = w - m, y1 = h - m;
          el('path', { d: `M${x0 + 2 * s} ${y0} H${x1 - 2 * s} V${y0 + s} H${x1 - s} V${y0 + 2 * s} H${x1} V${y1 - 2 * s} H${x1 - s} V${y1 - s} H${x1 - 2 * s} V${y1} H${x0 + 2 * s} V${y1 - s} H${x0 + s} V${y1 - 2 * s} H${x0} V${y0 + 2 * s} H${x0 + s} V${y0 + s} H${x0 + 2 * s} Z`, fill: 'none', stroke: color, 'stroke-opacity': op }, svg);
        };
        path(1, 10, 0.75);
        path(8, 9, 0.35);
      };
      paint();
      new ResizeObserver(paint).observe(svg);
    },
    // Le monogramme : une arche, trois cartes en éventail, des rayons
    mono(svg) {
      svg.setAttribute('viewBox', '0 0 170 220');
      const L = C('laiton');
      el('path', { d: 'M15 210 V85 A70 70 0 0 1 155 85 V210 Z', fill: 'none', stroke: L, 'stroke-width': 6 }, svg);
      const g = el('g', { stroke: L, 'stroke-width': 3, 'stroke-opacity': 0.8 }, svg);
      for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; el('line', { x1: 85 + Math.cos(a) * 34, y1: 196 + Math.sin(a) * 34, x2: 85 + Math.cos(a) * 100, y2: 196 + Math.sin(a) * 100 }, g); }
      for (const rot of [-24, 24, 0]) {
        const c = el('g', { transform: `rotate(${rot} 85 215)` }, svg);
        el('rect', { x: 64, y: 132, width: 42, height: 60, rx: 4, fill: C('ivoire'), stroke: L, 'stroke-width': 3 }, c);
      }
    },
    // Le soleil levant de la dernière section
    sun(svg) {
      svg.setAttribute('viewBox', '0 0 900 460');
      const g = el('g', { stroke: 'currentColor' }, svg);
      for (let i = 0; i <= 36; i++) { const a = Math.PI + (i / 36) * Math.PI; el('line', { x1: 450 + Math.cos(a) * 130, y1: 460 + Math.sin(a) * 130, x2: 450 + Math.cos(a) * (i % 2 ? 360 : 440), y2: 460 + Math.sin(a) * (i % 2 ? 360 : 440), 'stroke-opacity': i % 2 ? 0.5 : 1 }, g); }
      for (const r of [100, 116]) el('path', { d: `M${450 - r} 460 A${r} ${r} 0 0 1 ${450 + r} 460`, fill: 'none', stroke: 'currentColor' }, svg);
    },
  };
  document.querySelectorAll('svg[data-draw]').forEach((s) => draw[s.dataset.draw] && draw[s.dataset.draw](s));
  window.sabotDraw = draw; // la page de la table redessine ses cadres quand elle change d'exercice

  // ---------- L'arrivée : deux portes de salle de jeu s'ouvrent sur la table ----------
  // Une fois par visite, sur l'accueil seulement. Un clic ou une touche ouvre tout de suite.
  const hero = document.querySelector('.hero');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('sabot-intro') === '1'; sessionStorage.setItem('sabot-intro', '1'); } catch (e) { /* fichier ouvert en local sans stockage : on joue quand même */ }
  if (hero && !calm && !seen) {
    const root = document.documentElement;
    const intro = document.createElement('div');
    intro.className = 'intro';
    intro.setAttribute('aria-hidden', 'true');
    intro.innerHTML = '<div class="intro__door intro__door--l"><svg class="frame" data-draw="frame"></svg></div><div class="intro__door intro__door--r"><svg class="frame" data-draw="frame"></svg></div><div class="intro__seal"><span class="intro__line"></span><svg class="intro__mono"></svg></div>';
    document.body.appendChild(intro);
    intro.querySelectorAll('svg.frame').forEach((f) => draw.frame(f));
    draw.mono(intro.querySelector('.intro__mono'));
    root.classList.add('is-arriving');
    const OPEN = 1250, DONE = OPEN + 1000;
    window.sabotIntroEnd = performance.now() + OPEN + 350;
    let t1, t2;
    const open = () => { clearTimeout(t1); intro.classList.add('is-open'); root.classList.add('is-arrived'); t2 = setTimeout(end, DONE - OPEN); };
    // Les portes s'en vont après leur glissade ; le texte garde ses classes jusqu'à la fin de sa montée (1,5 s)
    const end = () => { clearTimeout(t2); intro.remove(); setTimeout(() => root.classList.remove('is-arriving', 'is-arrived'), 700); };
    const skip = () => { window.sabotIntroEnd = 0; open(); removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); };
    requestAnimationFrame(() => intro.classList.add('is-in'));
    t1 = setTimeout(open, OPEN);
    addEventListener('pointerdown', skip, { once: true });
    addEventListener('keydown', skip, { once: true });
  }

  // ---------- La main d'essai ----------
  // Les décisions et les explications viennent de la stratégie de base du Sabot (6 jeux, le croupier reste sur 17 souple).
  const ACT = { H: 'tirer', S: 'rester', D: 'doubler', P: 'séparer', R: 'abandonner' };
  const HANDS = [
    { label: '16 dur contre un 10', me: [['10', '♠'], ['6', '♥']], up: ['10', '♦'], ans: 'R', why: '13 à 16 : rester contre 2 à 6, sinon tirer. Abandonner 16 contre 9, 10 et As quand c’est autorisé ; sans abandon possible, tirer.' },
    { label: '11 dur contre un 6', me: [['6', '♣'], ['5', '♦']], up: ['6', '♠'], ans: 'D', why: '11 : doubler contre 2 à 10, tirer contre un As.' },
    { label: 'Paire de 8 contre un 10', me: [['8', '♠'], ['8', '♥']], up: ['10', '♣'], ans: 'P', pair: true, why: 'Toujours séparer les 8 : 16 est le pire total, deux mains qui partent de 8 valent bien mieux.' },
    { label: '12 dur contre un 4', me: [['10', '♥'], ['2', '♣']], up: ['4', '♦'], ans: 'S', why: '12 : rester contre 4 à 6, sinon tirer.' },
    { label: '18 souple contre un 9', me: [['A', '♦'], ['7', '♠']], up: ['9', '♥'], ans: 'H', why: 'As-7 : doubler contre 3 à 6, rester contre 2, 7 et 8, tirer contre 9, 10 et As.' },
  ];
  const red = (s) => s === '♥' || s === '♦';
  const card = ([r, s]) => `<div class="pcard${red(s) ? ' is-red' : ''}"><span class="ix">${r}<small>${s}</small></span><span class="big${r === 'A' ? ' suit' : ''}">${r === 'A' ? s : r}</span></div>`;
  const prompt = document.getElementById('try-prompt');
  if (!prompt) return; // pas de main d'essai sur cette page
  const dealer = document.getElementById('try-dealer');
  const me = document.getElementById('try-me');
  const answer = document.getElementById('try-answer');
  const chips = [...document.querySelectorAll('.chip')];
  let n = 0, hand = HANDS[0];

  function show() {
    hand = HANDS[n % HANDS.length];
    prompt.textContent = `${hand.label}. Ta décision ?`;
    dealer.innerHTML = card(hand.up) + '<div class="pcard is-back"></div>';
    me.innerHTML = hand.me.map(card).join('');
    answer.innerHTML = '';
    chips.forEach((c) => { c.disabled = c.dataset.a === 'P' && !hand.pair; c.classList.remove('is-right', 'is-wrong'); });
  }
  chips.forEach((c) => c.addEventListener('click', () => {
    if (answer.innerHTML) return;
    const ok = c.dataset.a === hand.ans;
    chips.forEach((x) => { x.disabled = true; if (x.dataset.a === hand.ans) x.classList.add('is-right'); });
    if (!ok) c.classList.add('is-wrong');
    answer.innerHTML = `<b class="${ok ? 'good' : 'bad'}">${ok ? 'Juste.' : `Non : il fallait ${ACT[hand.ans]}.`}</b>${hand.why}`;
  }));
  // Le saut de magicien : les cartes s'envolent en virevoltant vers la droite, les nouvelles sautent depuis la gauche
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false;
  const hop = (el, i, out) => {
    const d = out ? 1 : -1, k = [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${d * 90}px, -110px) rotate(${d * 200}deg) scale(1.08)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${d * 260}px, -40px) rotate(${d * 380}deg) scale(0.9)`, opacity: 0 },
    ];
    return el.animate(out ? k : [...k].reverse(), { duration: 560, delay: i * 90, easing: out ? 'cubic-bezier(0.5, 0, 0.75, 0)' : 'cubic-bezier(0.25, 1, 0.5, 1)', fill: 'backwards' }).finished;
  };
  document.getElementById('try-next').addEventListener('click', async () => {
    if (busy) return;
    n++;
    if (still) return show();
    busy = true;
    const olds = [...document.querySelectorAll('#try-dealer .pcard, #try-me .pcard')];
    await Promise.all(olds.map((el, i) => hop(el, i, true).then(() => { el.style.opacity = 0; })));
    show();
    await Promise.all([...document.querySelectorAll('#try-dealer .pcard, #try-me .pcard')].map((el, i) => hop(el, i, false)));
    busy = false;
  });
  show();
})();
