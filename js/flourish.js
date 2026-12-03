// Les cartes de spectacle de l'accueil : le ruban qui se retourne et le soleil de cartes.
// Elles ne jouent que lorsqu'on les voit, et restent immobiles si l'appareil demande moins d'animations.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const red = (s) => s === '♥' || s === '♦';
  const DECK = [['A', '♠'], ['K', '♥'], ['Q', '♣'], ['J', '♦'], ['10', '♠'], ['9', '♥'], ['8', '♣'], ['7', '♦'], ['A', '♥'], ['K', '♠'], ['Q', '♦'], ['J', '♣'], ['10', '♥'], ['9', '♠'], ['8', '♦'], ['7', '♣'], ['A', '♦'], ['K', '♣']];

  function card([r, s], back = true) {
    const el = document.createElement('div');
    el.className = 'fk' + (back ? ' is-back' : '');
    const big = r === 'A' ? `<span class="big suit">${s}</span>` : `<span class="big">${r}</span>`;
    el.innerHTML = `<div class="fk__in"><div class="pcard${red(s) ? ' is-red' : ''}"><span class="ix">${r}<small>${s}</small></span>${big}</div><div class="pcard is-back"></div></div>`;
    return el;
  }
  // Dit si un élément est à l'écran, pour ne rien animer hors de la vue
  const seen = (el) => { const st = { on: false }; new IntersectionObserver(([e]) => { st.on = e.isIntersecting; }, { rootMargin: '80px' }).observe(el); return st; };

  // ---------- Le ruban ----------
  const stage = document.getElementById('ribbon');
  if (stage) {
    const vis = seen(stage);
    let ks = [];
    const build = () => {
      stage.innerHTML = '';
      const n = innerWidth < 640 ? 9 : innerWidth < 1100 ? 13 : 17;
      ks = DECK.slice(0, n).map((c, i) => { const k = card(c, !calm); k.style.zIndex = i; k.style.transition = 'transform 760ms var(--ease-out)'; stage.appendChild(k); return k; });
    };
    const geom = () => {
      const W = Math.min(stage.clientWidth - 48, 1240), w = ks[0].offsetWidth;
      return { left: -W / 2 + w / 2, step: (W - w) / (ks.length - 1) };
    };
    const pile = (i) => { const g = geom(); return `translate(${g.left}px, ${-i * 0.9}px) rotate(-4deg)`; };
    const line = (i) => { const g = geom(); return `translate(${g.left + i * g.step}px, ${Math.sin(i / 1.6) * 6}px) rotate(${(i - ks.length / 2) * 0.8}deg)`; };
    const set = (f, delay) => ks.forEach((k, i) => { k.style.transitionDelay = `${delay(i)}ms`; k.style.transform = f(i); });
    build();
    if (calm) set(line, () => 0);
    else {
      // Chaque reconstruction lance une nouvelle boucle ; l'ancienne s'arrête d'elle-même
      let gen = 0;
      const run = async (g) => {
        const live = () => g === gen;
        while (!vis.on) { await wait(300); if (!live()) return; }
        set(line, (i) => i * 40);
        await wait(900 + ks.length * 40);
        for (const k of ks) { if (!live()) return; k.classList.remove('is-back'); await wait(70); }
        await wait(1600);
        for (const k of [...ks].reverse()) { if (!live()) return; k.classList.add('is-back'); await wait(55); }
        await wait(600);
        if (!live()) return;
        set(pile, (i) => (ks.length - i) * 30);
        await wait(1400 + ks.length * 30);
        if (live()) run(g);
      };
      set(pile, () => 0);
      run(gen);
      // Sur téléphone, la barre d'adresse change la hauteur en défilant : on ne refait le ruban que si la largeur change
      let t, lastW = innerWidth;
      addEventListener('resize', () => {
        if (innerWidth === lastW) return;
        lastW = innerWidth;
        clearTimeout(t);
        t = setTimeout(() => { gen++; build(); set(pile, () => 0); run(gen); }, 200);
      });
    }
  }

  // ---------- Le soleil de cartes ----------
  const ring = document.getElementById('ring');
  if (ring && !calm) {
    const vis = seen(ring);
    const N = 18;
    const ks = DECK.slice(0, N).map((c) => { const k = card(c); ring.appendChild(k); return k; });
    let open = 0, target = 0; // 0 : couronne serrée, 1 : couronne ouverte
    const frame = (now) => {
      requestAnimationFrame(frame);
      if (!vis.on) return;
      open += (target - open) * 0.04;
      const rx = ring.clientWidth * (0.39 + open * 0.05), ry = ring.clientHeight * (0.40 + open * 0.05);
      const turn = now / 1000 * 0.12;
      ks.forEach((k, i) => {
        const a = turn + (i / N) * Math.PI * 2;
        const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
        // Chaque carte pointe vers le centre, comme un rayon
        k.style.transform = `translate(${x}px, ${y}px) rotate(${a * 57.2958 + 90}deg)`;
      });
    };
    requestAnimationFrame(frame);
    const wave = async () => {
      while (!vis.on) await wait(400);
      await wait(1500);
      target = 1;
      for (const k of ks) { k.classList.remove('is-back'); await wait(90); }
      await wait(2200);
      for (const k of ks) { k.classList.add('is-back'); await wait(60); }
      target = 0;
      await wait(2600);
      wave();
    };
    wave();
  }
})();
