/*
 * Écran de victoire de l'escape game (à inclure dans la page de l'écran).
 *
 *   EscapeFin.show(tempsMs, { volume: 0.8, muted: false })  // affiche « Bravo… » + Jingle Bells
 *   EscapeFin.setVolume(0.5, false)                          // suit le volume de la télécommande
 *   EscapeFin.hide()                                         // retour à l'écran normal
 *
 * La musique est jouée par le navigateur (Web Audio) : aucun fichier son à fournir.
 * La mélodie de Jingle Bells (1857) est dans le domaine public.
 */
(() => {
  if (window.EscapeFin) return;

  // ---------- mise en page ----------
  const CSS = `
  #xf { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; color: #fff8e7;
    font-family: Georgia, "Times New Roman", serif; text-align: center;
    background: radial-gradient(ellipse at 50% 30%, #1d5a3a 0%, #0c2f22 45%, #06170f 100%);
    opacity: 0; transition: opacity .8s ease; cursor: none; }
  #xf.on { opacity: 1; }
  #xf canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  #xf .xf-lights { position: absolute; left: -2%; right: -2%; top: 0; height: 9vh; }
  #xf .xf-lights svg { width: 100%; height: 100%; display: block; overflow: visible; }
  #xf .xf-bulb { animation: xf-blink 1.6s infinite ease-in-out; }
  @keyframes xf-blink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
  #xf .xf-tree { position: absolute; bottom: 4vh; width: 22vh; height: 30vh; }
  #xf .xf-tree.l { left: 4vw; } #xf .xf-tree.r { right: 4vw; }
  #xf .xf-ground { position: absolute; left: 0; bottom: 0; width: 100%; height: 9vh; }
  #xf .xf-box { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0 30vh 6vh; }
  #xf h1 { margin: 0; font-size: min(10vw, 15vh); line-height: 1.05; font-weight: 700; color: #ffd76a;
    text-shadow: 0 0 .08em #ff9d00, 0 .06em .12em rgba(0,0,0,.6); transform: scale(.6); opacity: 0;
    transition: transform .9s cubic-bezier(.2,1.6,.4,1), opacity .6s ease; }
  #xf.on h1 { transform: scale(1); opacity: 1; }
  #xf .xf-sub { margin-top: 4vh; font-size: min(4.2vw, 6vh); opacity: 0; transform: translateY(2vh);
    transition: opacity .8s ease 1s, transform .8s ease 1s; }
  #xf.on .xf-sub { opacity: 1; transform: none; }
  #xf .xf-time { display: block; margin-top: 1.4vh; font: 700 min(9vw, 14vh)/1 Bahnschrift, "DIN Alternate", "Roboto Condensed", system-ui, sans-serif;
    font-variant-numeric: tabular-nums; color: #fff; text-shadow: 0 0 .15em rgba(255, 60, 60, .9), 0 .05em .1em rgba(0,0,0,.5); }
  #xf .xf-merry { margin-top: 5vh; font-size: min(3vw, 4.4vh); color: #ffb3b3; font-style: italic; opacity: 0; transition: opacity 1s ease 2.2s; }
  #xf.on .xf-merry { opacity: .95; }
  @media (prefers-reduced-motion: reduce) { #xf .xf-bulb { animation: none; } }
  `;

  const tree = side => `
  <svg class="xf-tree ${side}" viewBox="0 0 100 140" aria-hidden="true">
    <rect x="43" y="118" width="14" height="20" fill="#6b3b1f"/>
    <polygon points="50,22 12,72 88,72" fill="#1f7a3e"/>
    <polygon points="50,42 6,100 94,100" fill="#18693a"/>
    <polygon points="50,62 0,124 100,124" fill="#125a30"/>
    <path d="M24 66 Q50 80 76 62 M16 94 Q50 110 84 90 M10 118 Q50 132 92 114" stroke="#ffd76a" stroke-width="2" fill="none" opacity=".8"/>
    <g class="xf-bulb"><circle cx="35" cy="70" r="4" fill="#ff3b3b"/><circle cx="66" cy="96" r="4" fill="#ffd23b"/><circle cx="30" cy="114" r="4" fill="#4fb0ff"/></g>
    <g class="xf-bulb" style="animation-delay:.8s"><circle cx="62" cy="69" r="4" fill="#ffd23b"/><circle cx="28" cy="96" r="4" fill="#ff3b3b"/><circle cx="72" cy="120" r="4" fill="#ff3b3b"/><circle cx="50" cy="104" r="4" fill="#4fb0ff"/></g>
    <polygon points="50,6 54,17 66,17 56,24 60,36 50,28 40,36 44,24 34,17 46,17" fill="#ffd76a"/>
  </svg>`;

  function lights() {
    const n = 26, cols = ['#ff3b3b', '#2fd16b', '#ffd23b', '#4fb0ff'];
    let wire = 'M0 10', bulbs = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * 1000 / n, x1 = (i + 1) * 1000 / n, xm = (x0 + x1) / 2;
      wire += ` Q${xm} 46 ${x1} 10`;
      bulbs += `<g class="xf-bulb" style="animation-delay:${(i % 4) * .4}s"><rect x="${xm - 3}" y="27" width="6" height="7" fill="#333"/><ellipse cx="${xm}" cy="41" rx="6" ry="9" fill="${cols[i % 4]}"/></g>`;
    }
    return `<svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="${wire}" stroke="#203126" stroke-width="2.5" fill="none"/>${bulbs}</svg>`;
  }

  // ---------- neige ----------
  function snow(cv) {
    let raf = 0;
    const ctx = cv.getContext('2d');
    let w, h, flakes = [];
    const size = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(w * h / 6000);
      flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .8 + Math.random() * 3.2, s: .3 + Math.random() * 1.1, p: Math.random() * 6.28 }));
    };
    size(); window.addEventListener('resize', size);
    let last = performance.now();
    const loop = t => {
      const dt = Math.min(50, t - last) / 16.7; last = t;
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath();
      for (const f of flakes) {
        f.y += f.s * (0.6 + f.r / 3) * dt; f.p += .02 * dt; f.x += Math.sin(f.p) * .5 * dt;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, 6.283);
      }
      ctx.fill(); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }

  // ---------- Jingle Bells (synthétisé) ----------
  const NOTE = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  const hz = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** ((NOTE[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12) / 12); };
  // [note, temps] ; une mesure = 4 temps
  const VERSE = 'D4 1 B4 1 A4 1 G4 1|D4 3 D4 .5 D4 .5|D4 1 B4 1 A4 1 G4 1|E4 4|E4 1 C5 1 B4 1 A4 1|F#4 4|D5 1 D5 1 C5 1 A4 1|B4 4|' +
                'D4 1 B4 1 A4 1 G4 1|D4 4|D4 1 B4 1 A4 1 G4 1|E4 3 E4 1|E4 1 C5 1 B4 1 A4 1|D5 1 D5 1 D5 1 D5 1|E5 1 D5 1 C5 1 A4 1|G4 2 D5 2';
  const CHORUS_A = 'B4 1 B4 1 B4 2|B4 1 B4 1 B4 2|B4 1 D5 1 G4 1.5 A4 .5|B4 4|C5 1 C5 1 C5 1.5 C5 .5|C5 1 B4 1 B4 1 B4 .5 B4 .5|';
  const CHORUS = CHORUS_A + 'B4 1 A4 1 A4 1 B4 1|A4 2 D5 2|' + CHORUS_A + 'D5 1 D5 1 C5 1 A4 1|G4 4';
  const CHORDS = 'G G G C Am D D7 G G G G C Am D D7 G G G G G C G A7 D7 G G G G C G D7 G'.split(' ');
  const CH = { G: ['G2', 'D3', ['G3', 'B3', 'D4']], C: ['C3', 'G2', ['C4', 'E4', 'G4']], Am: ['A2', 'E3', ['A3', 'C4', 'E4']],
               D: ['D3', 'A2', ['D4', 'F#4', 'A4']], D7: ['D3', 'A2', ['C4', 'D4', 'F#4']], A7: ['A2', 'E3', ['A3', 'C#4', 'G4']] };
  const BEAT = 0.27;

  const SONG = (() => {
    const ev = []; let t = 0;
    for (const bar of (VERSE + '|' + CHORUS).split('|')) {
      const p = bar.trim().split(/\s+/);
      for (let i = 0; i < p.length; i += 2) { ev.push({ t, k: 'mel', f: hz(p[i]), d: +p[i + 1] }); t += +p[i + 1]; }
    }
    CHORDS.forEach((c, b) => {
      const [r, f5, tri] = CH[c];
      ev.push({ t: b * 4, k: 'bass', f: hz(r), d: 1.6 }, { t: b * 4 + 2, k: 'bass', f: hz(f5), d: 1.6 });
      for (const x of [1, 3]) ev.push({ t: b * 4 + x, k: 'chord', fs: tri.map(hz), d: .5 });
    });
    for (let x = 0; x < t; x += .5) ev.push({ t: x, k: 'jingle', a: x % 1 ? .45 : 1 });
    ev.sort((a, b) => a.t - b.t);
    return { ev, len: t };
  })();

  let ac = null, master = null, noise = null, timer = 0, vol = 0.8, muted = false;
  const level = () => muted ? 0 : Math.max(0, Math.min(1, vol)) * 0.55;

  function voice(type, f, t, dur, g, decay) {
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.value = f;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0008, t + decay);
    o.connect(v).connect(master); o.start(t); o.stop(t + decay + 0.05);
  }
  function play(e, t) {
    const d = e.d * BEAT;
    if (e.k === 'mel') {
      voice('triangle', e.f, t, d, 0.32, Math.max(0.35, d * 1.1));          // mélodie
      voice('sine', e.f * 2, t, d, 0.16, 1.2);                               // éclat de clochette
      voice('sine', e.f * 5.4, t, d, 0.035, 0.35);
    } else if (e.k === 'bass') voice('triangle', e.f, t, d, 0.42, d);
    else if (e.k === 'chord') e.fs.forEach(f => voice('sine', f, t, d, 0.06, d));
    else {                                                                     // grelots
      const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), v = ac.createGain();
      s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 6500;
      v.gain.setValueAtTime(0.13 * e.a, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      s.connect(hp).connect(v).connect(master); s.start(t, Math.random() * 0.4, 0.12);
    }
  }
  function startMusic() {
    stopMusic(true);
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC(); ac.resume && ac.resume();
    master = ac.createGain(); master.gain.value = level(); master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
    const ch = noise.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    let i = 0, base = ac.currentTime + 0.15;
    timer = setInterval(() => {
      if (!ac) return;
      const until = ac.currentTime + 0.6;
      while (true) {
        if (i >= SONG.ev.length) { i = 0; base += SONG.len * BEAT + BEAT * 2; }
        const t = base + SONG.ev[i].t * BEAT;
        if (t > until) break;
        if (t > ac.currentTime - 0.05) play(SONG.ev[i], t);
        i++;
      }
    }, 120);
  }
  function stopMusic(now) {
    clearInterval(timer); timer = 0;
    if (!ac) return;
    const a = ac, m = master; ac = null; master = null;
    try { m.gain.cancelScheduledValues(a.currentTime); m.gain.setValueAtTime(m.gain.value, a.currentTime); m.gain.linearRampToValueAtTime(0, a.currentTime + (now ? 0.05 : 0.8)); } catch {}
    setTimeout(() => a.close().catch(() => {}), now ? 100 : 900);
  }

  // ---------- API ----------
  let root = null, stopSnow = null, hideT = 0, finishHide = null;
  const fmt = ms => {
    const t = Math.max(0, Math.round(ms / 1000)), m = Math.floor(t / 60), s = t % 60;
    return m ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`;
  };

  window.EscapeFin = {
    get shown() { return !!root; },
    fmt,
    show(ms, o = {}) {
      if (typeof o.volume === 'number') vol = o.volume;
      if (typeof o.muted === 'boolean') muted = o.muted;
      if (root) { root.querySelector('.xf-time').textContent = fmt(ms); if (master) master.gain.value = level(); return; }
      if (finishHide) { clearTimeout(hideT); finishHide(); }
      if (!document.getElementById('xf-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'xf-css', textContent: CSS }));
      root = document.createElement('div'); root.id = 'xf'; root.setAttribute('role', 'alert');
      root.innerHTML = `<canvas></canvas><div class="xf-lights">${lights()}</div>${tree('l')}${tree('r')}
        <svg class="xf-ground" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 Q15 0 30 3 T60 3 T100 2 V10 H0Z" fill="#eef6ff"/></svg>
        <div class="xf-box"><h1>Bravo, vous avez réussi !</h1>
        <div class="xf-sub">Votre temps est de <span class="xf-time"></span></div>
        <div class="xf-merry">Joyeux Noël ! Hyvää joulua !</div></div>`;
      root.querySelector('.xf-time').textContent = fmt(ms);
      document.body.append(root);
      stopSnow = snow(root.querySelector('canvas'));
      requestAnimationFrame(() => requestAnimationFrame(() => root && root.classList.add('on')));
      startMusic();
    },
    setVolume(v, m) {
      if (typeof v === 'number') vol = v;
      if (typeof m === 'boolean') muted = m;
      if (master && ac) master.gain.setTargetAtTime(level(), ac.currentTime, 0.1);
    },
    hide() {
      if (!root) return;
      const r = root; root = null;
      stopMusic(false);
      r.classList.remove('on');
      const stop = stopSnow; stopSnow = null;
      finishHide = () => { finishHide = null; stop && stop(); r.remove(); };
      hideT = setTimeout(finishHide, 800);
    }
  };
})();
