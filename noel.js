// Décor 3 « Noël, cheminée » : salon de Noël, feu de cheminée qui crépite, sapin illuminé,
// chaussettes accrochées à la cheminée, guirlande lumineuse, cadeaux, fenêtre sur la neige.
// Son (synthétisé, aucun fichier) : crépitement du feu + « Mon beau sapin » joué en accéléré,
// de plus en plus vite pendant les 10 dernières minutes pour mettre la pression.
window.EscapeNoel = (() => {
  const cv = document.getElementById('noel'), g = cv.getContext('2d');
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let W = 0, H = 0, bg = null, L = {}, getState = () => null, getRem = () => 0;
  let treeLights = [], topBulbs = [], mantelBulbs = [], flakes = [], sparks = [];

  // ---------- petites lumières (halo pré-dessiné par couleur) ----------
  const COLORS = ['#ff4646', '#ffd23f', '#46c8ff', '#5dff7a', '#ff7de9', '#ffa53d'];
  const glowCache = {};
  function glow(color, r) {
    const k = color + r;
    if (glowCache[k]) return glowCache[k];
    const c = document.createElement('canvas'), s = Math.ceil(r * 2);
    c.width = c.height = s;
    const x = c.getContext('2d'), gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.12, color); gr.addColorStop(.35, color + '55'); gr.addColorStop(1, color + '00');
    x.fillStyle = gr; x.fillRect(0, 0, s, s);
    return (glowCache[k] = c);
  }

  // ---------- décor fixe (dessiné une fois par taille d'écran) ----------
  function build() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const b = c.getContext('2d'), R = rng(12);
    const floorY = H * .86;

    // mur : papier peint bordeaux à motif discret
    const wg = b.createLinearGradient(0, 0, 0, floorY);
    wg.addColorStop(0, '#250910'); wg.addColorStop(.6, '#3d1117'); wg.addColorStop(1, '#4a161b');
    b.fillStyle = wg; b.fillRect(0, 0, W, floorY);
    const step = H * .09;
    b.fillStyle = 'rgba(255,205,150,.045)';
    for (let y = step / 2, row = 0; y < H * .64; y += step, row++)
      for (let x = (row % 2) * step / 2; x < W + step; x += step) {
        b.beginPath(); b.moveTo(x, y - step * .18); b.lineTo(x + step * .1, y); b.lineTo(x, y + step * .18); b.lineTo(x - step * .1, y); b.fill();
      }
    // lambris et cimaise
    b.fillStyle = '#2a110b'; b.fillRect(0, H * .64, W, floorY - H * .64);
    b.strokeStyle = 'rgba(255,220,180,.06)'; b.lineWidth = 2;
    for (let x = W * .02; x < W; x += W * .09) b.strokeRect(x, H * .67, W * .075, floorY - H * .7);
    b.fillStyle = '#5b2e19'; b.fillRect(0, H * .632, W, H * .012);

    // parquet
    const fg = b.createLinearGradient(0, floorY, 0, H);
    fg.addColorStop(0, '#3b2112'); fg.addColorStop(1, '#22120a');
    b.fillStyle = fg; b.fillRect(0, floorY, W, H - floorY);
    b.strokeStyle = 'rgba(0,0,0,.35)'; b.lineWidth = 1.5;
    for (let i = -14; i <= 14; i++) { b.beginPath(); b.moveTo(W / 2 + i * W * .045, floorY); b.lineTo(W / 2 + i * W * .11, H); b.stroke(); }
    b.fillStyle = '#1a0d07'; b.fillRect(0, floorY - 2, W, 5);

    // tapis devant la cheminée
    const rx = W * .3, ry = H * .05, ryc = H * .955;
    b.fillStyle = '#5e1419'; b.beginPath(); b.ellipse(W / 2, ryc, rx, ry, 0, 0, 7); b.fill();
    b.strokeStyle = '#c9a14a'; b.lineWidth = H * .005; b.beginPath(); b.ellipse(W / 2, ryc, rx * .9, ry * .78, 0, 0, 7); b.stroke();
    b.fillStyle = '#1d4a2c'; b.beginPath(); b.ellipse(W / 2, ryc, rx * .55, ry * .45, 0, 0, 7); b.fill();

    // cheminée en briques
    const fw = Math.min(W * .42, H * .85), fx0 = W / 2 - fw / 2, top = H * .515, bot = H * .885;
    b.fillStyle = '#6a3124'; b.fillRect(fx0, top, fw, bot - top);
    const bh = H * .027, bw = fw / 8;
    for (let y = top, row = 0; y < bot; y += bh, row++)
      for (let x = fx0 - (row % 2) * bw / 2; x < fx0 + fw; x += bw) {
        const x0 = Math.max(x, fx0), x1 = Math.min(x + bw, fx0 + fw);
        b.fillStyle = `rgba(${R() < .5 ? '255,170,120' : '40,10,5'},${R() * .14})`;
        b.fillRect(x0 + 1, y + 1, x1 - x0 - 2, bh - 2);
        b.strokeStyle = 'rgba(28,10,6,.6)'; b.lineWidth = 2; b.strokeRect(x0, y, x1 - x0, bh);
      }
    // foyer (ouverture voûtée)
    const ow = fw * .58, ox = W / 2 - ow / 2, oy = H * .62, ob = H * .878;
    L.open = { x: ox, y: oy, w: ow, b: ob };
    const openPath = p => { p.beginPath(); p.moveTo(ox, ob); p.lineTo(ox, oy + ow * .12); p.quadraticCurveTo(W / 2, oy - ow * .1, ox + ow, oy + ow * .12); p.lineTo(ox + ow, ob); p.closePath(); };
    L.openPath = openPath;
    b.fillStyle = '#4b2a1c'; b.save(); b.translate(0, 0); openPath(b); b.lineWidth = H * .02; b.strokeStyle = '#3a1d12'; b.stroke(); b.restore();
    const og = b.createLinearGradient(0, oy, 0, ob);
    og.addColorStop(0, '#080302'); og.addColorStop(1, '#1e0a04');
    b.fillStyle = og; openPath(b); b.fill();
    // âtre
    b.fillStyle = '#58524d'; b.fillRect(W / 2 - fw * .58, H * .874, fw * 1.16, H * .03);
    b.fillStyle = '#7d756f'; b.fillRect(W / 2 - fw * .58, H * .874, fw * 1.16, H * .006);
    // chenet / bûches (devant le feu, dessinées dans l'animation) : rien ici

    // manteau de la cheminée
    const mw = fw * 1.2, my = H * .487, mh = H * .03;
    L.mantel = { x: W / 2 - mw / 2, y: my, w: mw, h: mh };
    b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(W / 2 - mw / 2 + 6, my + mh, mw - 12, H * .012);
    b.fillStyle = '#4a2814'; b.fillRect(W / 2 - mw / 2, my, mw, mh);
    b.fillStyle = '#74432a'; b.fillRect(W / 2 - mw / 2, my, mw, mh * .25);
    // bougies aux deux bouts du manteau
    L.candles = [];
    for (const k of [-.43, .43]) {
      const cx = W / 2 + mw * k, ch = H * .06, cw = H * .018;
      b.fillStyle = '#c9a14a'; b.fillRect(cx - cw * 1.1, my - H * .006, cw * 2.2, H * .006);
      const cg = b.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
      cg.addColorStop(0, '#d9cbb0'); cg.addColorStop(.5, '#fff6e2'); cg.addColorStop(1, '#cbbd9f');
      b.fillStyle = cg; b.fillRect(cx - cw / 2, my - H * .006 - ch, cw, ch);
      b.fillStyle = '#222'; b.fillRect(cx - 1, my - H * .006 - ch - H * .008, 2, H * .008);
      L.candles.push({ x: cx, y: my - H * .006 - ch - H * .008 });
    }
    // guirlande de sapin sur le manteau
    const swag = (x0, x1, y, sag, n) => {
      const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t; pts.push([x, y + Math.sin(t * Math.PI) * sag]); }
      return pts;
    };
    const fir = (pts, thick) => {
      for (const [x, y] of pts)
        for (let k = 0; k < 9; k++) {
          const a = R() * 6.28, l = thick * (.4 + R() * .7);
          b.strokeStyle = ['#0f3b20', '#18552e', '#22683a', '#0b2e18'][Math.floor(R() * 4)];
          b.lineWidth = Math.max(1.5, thick * .12);
          b.beginPath(); b.moveTo(x, y); b.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); b.stroke();
        }
    };
    mantelBulbs = [];
    const segs = 4, sx0 = W / 2 - mw / 2, segW = mw / segs;
    for (let s = 0; s < segs; s++) {
      const pts = swag(sx0 + s * segW, sx0 + (s + 1) * segW, my + mh * .9, H * .035, 26);
      fir(pts, H * .022);
      for (let i = 3; i < pts.length - 2; i += 5) mantelBulbs.push({ x: pts[i][0], y: pts[i][1] + H * .006, c: COLORS[(s * 3 + i) % COLORS.length], p: R() * 6.28 });
    }
    for (let s = 0; s <= segs; s++) bow(b, sx0 + s * segW, my + mh * .9, H * .022);

    // chaussettes accrochées au manteau
    const sw = fw * .085, sh = H * .12;
    [[-.36, '#b3202c', '#f4efe6', 'stripes'], [-.12, '#1f6b3a', '#f4efe6', 'dots'], [.12, '#b3202c', '#f4efe6', 'dots'], [.36, '#1f6b3a', '#f4efe6', 'stripes']]
      .forEach(([k, col, cuff, pat], i) => stocking(b, W / 2 + fw * k, my + mh + H * .006, sw, sh, col, cuff, pat, i % 2 ? -1 : 1));

    // fenêtre sur la nuit enneigée
    const wx = W * .79, wy = H * .13, wW = W * .165, wH = H * .37;
    L.win = { x: wx, y: wy, w: wW, h: wH };
    const sky = b.createLinearGradient(0, wy, 0, wy + wH);
    sky.addColorStop(0, '#071430'); sky.addColorStop(1, '#2a5278');
    b.fillStyle = sky; b.fillRect(wx, wy, wW, wH);
    b.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 40; i++) b.fillRect(wx + R() * wW, wy + R() * wH * .5, 1.3, 1.3);
    b.fillStyle = '#dfeaf3'; b.beginPath(); b.moveTo(wx, wy + wH);
    for (let x = 0; x <= wW; x += 4) b.lineTo(wx + x, wy + wH * .82 - Math.sin(x / wW * 5) * wH * .05);
    b.lineTo(wx + wW, wy + wH); b.fill();
    for (let i = 0; i < 4; i++) { // petits sapins dehors
      const x = wx + wW * (.15 + i * .24), y = wy + wH * (.84 - (i % 2) * .03), h = wH * (.16 + (i % 2) * .05);
      b.fillStyle = '#10263a'; b.beginPath(); b.moveTo(x, y - h); b.lineTo(x + h * .3, y); b.lineTo(x - h * .3, y); b.fill();
    }
    // cadre, croisillons, appui
    b.strokeStyle = '#5a3520'; b.lineWidth = H * .016; b.strokeRect(wx, wy, wW, wH);
    b.lineWidth = H * .008; b.beginPath(); b.moveTo(wx + wW / 2, wy); b.lineTo(wx + wW / 2, wy + wH); b.moveTo(wx, wy + wH * .45); b.lineTo(wx + wW, wy + wH * .45); b.stroke();
    b.fillStyle = '#6b3f25'; b.fillRect(wx - W * .01, wy + wH + H * .006, wW + W * .02, H * .018);
    // rideaux
    for (const side of [-1, 1]) {
      const x = side < 0 ? wx - W * .012 : wx + wW + W * .012;
      b.fillStyle = '#7d1820';
      b.beginPath(); b.moveTo(x, wy - H * .03);
      b.quadraticCurveTo(x - side * W * .04, wy + wH * .35, x - side * W * .008, wy + wH * .62);
      b.quadraticCurveTo(x + side * W * .015, wy + wH * .9, x + side * W * .006, wy + wH + H * .07);
      b.lineTo(x + side * W * .03, wy + wH + H * .07); b.lineTo(x + side * W * .03, wy - H * .03); b.fill();
      b.strokeStyle = 'rgba(0,0,0,.25)'; b.lineWidth = 2;
      for (let k = 1; k < 4; k++) { b.beginPath(); b.moveTo(x + side * W * .007 * k, wy - H * .02); b.lineTo(x + side * W * .007 * k, wy + wH + H * .06); b.stroke(); }
      b.fillStyle = '#c9a14a'; b.fillRect(x - W * .006 + side * W * .008, wy + wH * .6, W * .025, H * .01);
    }
    b.fillStyle = '#3a2013'; b.fillRect(wx - W * .035, wy - H * .04, wW + W * .07, H * .012);
    flakes = [];
    for (let i = 0; i < 70; i++) flakes.push({ x: R() * wW, y: R() * wH, s: .4 + R() * 1.2, r: 1 + R() * 2.2, a: R() * 6.28 });

    // sapin décoré
    const tx = W * .135, tb = H * .875, th = H * .64, tw = Math.min(W * .25, H * .5);
    L.tree = { x: tx, b: tb, h: th, w: tw };
    b.fillStyle = '#3a2213'; b.fillRect(tx - tw * .05, tb - H * .05, tw * .1, H * .06);
    // pot
    b.fillStyle = '#8f1c22'; b.beginPath(); b.moveTo(tx - tw * .17, tb - H * .035); b.lineTo(tx + tw * .17, tb - H * .035); b.lineTo(tx + tw * .13, tb + H * .02); b.lineTo(tx - tw * .13, tb + H * .02); b.fill();
    b.fillStyle = '#c9a14a'; b.fillRect(tx - tw * .17, tb - H * .035, tw * .34, H * .008);
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const k = t / tiers, by = tb - H * .045 - k * th * .82, w = tw * (1 - k * .8), h = th * .3;
      const tg = b.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0);
      tg.addColorStop(0, '#0b2f19'); tg.addColorStop(.45, '#1a5a32'); tg.addColorStop(1, '#0d3a20');
      b.fillStyle = tg; b.beginPath(); b.moveTo(tx, by - h);
      const teeth = 7;
      b.lineTo(tx + w / 2, by);
      for (let i = teeth; i >= 0; i--) { const x = tx - w / 2 + w * i / teeth; b.lineTo(x, by + (i % 2 ? -h * .06 : 0)); }
      b.closePath(); b.fill();
      for (let i = 0; i < 70; i++) { // aiguilles
        const yy = by - R() * h, half = (by - yy) / h, xx = tx + (R() - .5) * w * (1 - half);
        b.strokeStyle = R() < .5 ? 'rgba(80,170,100,.35)' : 'rgba(5,30,15,.5)'; b.lineWidth = 1.4;
        b.beginPath(); b.moveTo(xx, yy); b.lineTo(xx + (R() - .5) * H * .02, yy + H * .012); b.stroke();
      }
    }
    const apex = tb - H * .045 - (tiers - 1) / tiers * th * .82 - th * .3;
    L.tree.apex = apex;
    const inTree = (x, y) => { if (y < apex + th * .06 || y > tb - H * .06) return false; const half = (y - apex) / (tb - H * .045 - apex) * tw / 2 * .82; return Math.abs(x - tx) < half; };
    // guirlandes dorées
    b.strokeStyle = 'rgba(230,190,90,.75)'; b.lineWidth = H * .004; b.setLineDash([H * .006, H * .004]);
    for (let i = 1; i <= 4; i++) {
      const y = apex + (tb - apex) * i / 5.2, half = (y - apex) / (tb - apex) * tw / 2 * .85;
      b.beginPath(); b.moveTo(tx - half, y - H * .02); b.quadraticCurveTo(tx, y + H * .035, tx + half, y + H * .01); b.stroke();
    }
    b.setLineDash([]);
    // boules
    let n = 0, guard = 0;
    while (n < 26 && guard++ < 2000) {
      const x = tx + (R() - .5) * tw, y = apex + R() * (tb - apex);
      if (!inTree(x, y)) continue;
      const r = H * (.011 + R() * .008), col = ['#c4161c', '#d4a72c', '#2a6fdb', '#d9d9e0', '#b02aa8'][n % 5];
      const bg2 = b.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
      bg2.addColorStop(0, '#ffffff'); bg2.addColorStop(.25, col); bg2.addColorStop(1, '#00000088');
      b.strokeStyle = 'rgba(220,200,150,.6)'; b.lineWidth = 1; b.beginPath(); b.moveTo(x, y - r); b.lineTo(x, y - r * 1.8); b.stroke();
      b.fillStyle = bg2; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill();
      n++;
    }
    // lumières du sapin (animées)
    treeLights = []; guard = 0;
    while (treeLights.length < 46 && guard++ < 3000) {
      const x = tx + (R() - .5) * tw, y = apex + R() * (tb - apex);
      if (inTree(x, y)) treeLights.push({ x, y, c: COLORS[treeLights.length % COLORS.length], p: R() * 6.28, s: 1 + R() * 2 });
    }
    // étoile (le halo est animé)
    star(b, tx, apex - H * .005, H * .032, '#ffd84a');

    // cadeaux sous le sapin et près de la cheminée
    [[tx - tw * .36, tb + H * .03, H * .085, H * .07, '#c4161c', '#f2d16b'],
     [tx + tw * .02, tb + H * .045, H * .11, H * .06, '#1f5fbf', '#f4f4f4'],
     [tx + tw * .4, tb + H * .035, H * .07, H * .09, '#1f6b3a', '#d9272e'],
     [tx - tw * .1, tb + H * .07, H * .075, H * .045, '#e8d6a4', '#b3202c'],
     [W * .73, H * .93, H * .1, H * .085, '#7a1fa8', '#f2d16b'],
     [W * .82, H * .935, H * .13, H * .065, '#c4161c', '#ffffff'],
     [W * .905, H * .925, H * .08, H * .11, '#1f6b3a', '#f2d16b'],
     [W * .865, H * .875, H * .07, H * .055, '#2a6fdb', '#f4f4f4'],
    ].forEach(a => gift(b, ...a));

    bg = c;

    // guirlande en haut de l'écran (dessinée ici, ampoules animées)
    topBulbs = [];
    const anchors = 4;
    for (let s = 0; s < anchors - 1; s++) {
      const pts = swag(W * s / (anchors - 1), W * (s + 1) / (anchors - 1), H * .012, H * .075, 60);
      fir(pts, H * .028);
      for (let i = 2; i < pts.length - 1; i += 5) topBulbs.push({ x: pts[i][0], y: pts[i][1] + H * .018, c: COLORS[topBulbs.length % COLORS.length] });
    }
    for (let s = 0; s < anchors; s++) bow(b, W * s / (anchors - 1), H * .014, H * .03);
    // douilles des ampoules du haut
    for (const l of topBulbs) { b.fillStyle = '#2b2b2b'; b.fillRect(l.x - H * .0035, l.y - H * .014, H * .007, H * .008); }
  }

  function bow(b, x, y, s) {
    b.fillStyle = '#c4161c';
    b.beginPath(); b.ellipse(x - s * .55, y, s * .6, s * .35, -.35, 0, 7); b.fill();
    b.beginPath(); b.ellipse(x + s * .55, y, s * .6, s * .35, .35, 0, 7); b.fill();
    b.beginPath(); b.moveTo(x - s * .1, y); b.lineTo(x - s * .45, y + s * 1.2); b.lineTo(x - s * .15, y + s * 1.05); b.fill();
    b.beginPath(); b.moveTo(x + s * .1, y); b.lineTo(x + s * .45, y + s * 1.2); b.lineTo(x + s * .15, y + s * 1.05); b.fill();
    b.fillStyle = '#8f0f14'; b.beginPath(); b.arc(x, y, s * .22, 0, 7); b.fill();
  }
  function star(b, x, y, r, col) {
    b.fillStyle = col; b.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; b.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    b.fill();
  }
  function stocking(b, x, y, w, h, col, cuff, pat, dir) {
    b.save();
    b.fillStyle = col; b.beginPath();
    b.moveTo(x - w / 2, y); b.lineTo(x + w / 2, y); b.lineTo(x + w / 2, y + h * .62);
    b.quadraticCurveTo(x + w / 2 + dir * w * .9, y + h * .66, x + w / 2 + dir * w * .85, y + h * .88);
    b.quadraticCurveTo(x + w / 2 + dir * w * .6, y + h * 1.02, x, y + h * .95);
    b.quadraticCurveTo(x - w / 2 - dir * w * .05, y + h * .9, x - w / 2, y + h * .7);
    b.closePath(); b.fill();
    b.clip();
    b.fillStyle = 'rgba(255,255,255,.85)';
    if (pat === 'stripes') for (let yy = y + h * .3; yy < y + h; yy += h * .14) b.fillRect(x - w * 2, yy, w * 4, h * .045);
    else for (let yy = y + h * .3, r = 0; yy < y + h; yy += h * .1, r++) for (let xx = x - w + (r % 2) * w * .15; xx < x + w * 2; xx += w * .3) { b.beginPath(); b.arc(xx, yy, w * .045, 0, 7); b.fill(); }
    b.restore();
    // revers en fourrure
    b.fillStyle = cuff;
    for (let i = 0; i < 7; i++) { b.beginPath(); b.arc(x - w * .55 + i * w * .183, y + h * .1 + (i % 2) * h * .02, w * .16, 0, 7); b.fill(); }
    b.fillRect(x - w * .6, y, w * 1.2, h * .16);
    b.strokeStyle = '#c9a14a'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(x, y); b.lineTo(x, y - h * .03); b.stroke();
  }
  function gift(b, x, by, w, h, col, rib) {
    const y = by - h, d = w * .22;
    b.fillStyle = 'rgba(0,0,0,.35)'; b.beginPath(); b.ellipse(x + d * .3, by, w * .62, h * .08, 0, 0, 7); b.fill();
    b.fillStyle = col; b.fillRect(x - w / 2, y, w, h);
    b.fillStyle = 'rgba(255,255,255,.18)'; b.beginPath(); b.moveTo(x - w / 2, y); b.lineTo(x - w / 2 + d, y - d * .6); b.lineTo(x + w / 2 + d, y - d * .6); b.lineTo(x + w / 2, y); b.fill();
    b.fillStyle = col; b.globalAlpha = .7; b.fill(); b.globalAlpha = 1;
    b.fillStyle = 'rgba(0,0,0,.28)'; b.beginPath(); b.moveTo(x + w / 2, y); b.lineTo(x + w / 2 + d, y - d * .6); b.lineTo(x + w / 2 + d, by - d * .6); b.lineTo(x + w / 2, by); b.fill();
    b.fillStyle = rib; b.fillRect(x - w * .07, y, w * .14, h); b.fillRect(x - w / 2, y + h * .42, w, h * .14);
    b.beginPath(); b.moveTo(x - w * .07, y); b.lineTo(x - w * .07 + d, y - d * .6); b.lineTo(x + w * .07 + d, y - d * .6); b.lineTo(x + w * .07, y); b.fill();
    b.save(); b.translate(x + d * .5, y - d * .3);
    b.beginPath(); b.ellipse(-w * .13, -h * .06, w * .14, h * .08, -.5, 0, 7); b.fill();
    b.beginPath(); b.ellipse(w * .13, -h * .06, w * .14, h * .08, .5, 0, 7); b.fill();
    b.restore();
  }

  // ---------- animation ----------
  function resize() { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; build(); }

  function fire(t) {
    const o = L.open, base = o.b - H * .045, cx = o.x + o.w / 2, fw = o.w * .62;
    g.save(); L.openPath(g); g.clip();
    // braises au fond
    const eg = g.createRadialGradient(cx, o.b, 0, cx, o.b, o.w * .5);
    eg.addColorStop(0, `rgba(255,120,30,${.55 + .1 * Math.sin(t * 3)})`); eg.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = eg; g.fillRect(o.x, o.y, o.w, o.b - o.y);
    g.globalCompositeOperation = 'lighter';
    for (let row = 0; row < 2; row++) {
      const n = row ? 7 : 6, hmax = (o.b - o.y) * (row ? .72 : .95);
      for (let i = 0; i < n; i++) {
        const p = i * 1.7 + row * 4.1, x = cx - fw / 2 + fw * (i + .5) / n + Math.sin(t * 1.3 + p) * fw * .02;
        const h = hmax * (.5 + .22 * Math.sin(t * 3.1 + p) + .14 * Math.sin(t * 7.7 + p * 2) + .08 * Math.sin(t * 13.3 + p)) * (1 - Math.abs(i - (n - 1) / 2) / n * .9);
        const w = fw / n * (row ? 1.5 : 1.9), sway = Math.sin(t * 2.4 + p) * w * .45 + Math.sin(t * 5.1 + p) * w * .15;
        const gr = g.createLinearGradient(0, base, 0, base - h);
        if (row) { gr.addColorStop(0, 'rgba(255,245,200,.95)'); gr.addColorStop(.35, 'rgba(255,190,60,.8)'); gr.addColorStop(.75, 'rgba(240,90,20,.45)'); gr.addColorStop(1, 'rgba(180,30,10,0)'); }
        else { gr.addColorStop(0, 'rgba(255,170,60,.8)'); gr.addColorStop(.5, 'rgba(230,70,15,.55)'); gr.addColorStop(1, 'rgba(140,20,5,0)'); }
        g.fillStyle = gr; g.beginPath();
        g.moveTo(x - w / 2, base);
        g.bezierCurveTo(x - w / 2, base - h * .45, x + sway - w * .15, base - h * .7, x + sway, base - h);
        g.bezierCurveTo(x + sway + w * .1, base - h * .65, x + w / 2, base - h * .4, x + w / 2, base);
        g.fill();
      }
    }
    // étincelles
    if (Math.random() < .25) sparks.push({ x: cx + (Math.random() - .5) * fw * .7, y: base - H * .02, vx: (Math.random() - .5) * .6, vy: -(1 + Math.random() * 2), l: 1 });
    for (const s of sparks) {
      s.x += s.vx + Math.sin(t * 6 + s.y) * .3; s.y += s.vy; s.l -= .012;
      g.fillStyle = `rgba(255,${150 + Math.random() * 80 | 0},60,${Math.max(0, s.l)})`; g.fillRect(s.x, s.y, 2, 2);
    }
    sparks = sparks.filter(s => s.l > 0);
    g.globalCompositeOperation = 'source-over';
    // bûches devant les flammes
    const ly = o.b - H * .022;
    for (const [dx, wv, ang] of [[-.12, .5, .08], [.1, .48, -.1], [0, .42, 0]]) {
      g.save(); g.translate(cx + dx * o.w, ly - (ang === 0 ? H * .02 : 0)); g.rotate(ang);
      const lw = o.w * wv, lh = H * .028;
      const lg = g.createLinearGradient(0, -lh / 2, 0, lh / 2);
      lg.addColorStop(0, '#6a3b1f'); lg.addColorStop(.5, '#3f2210'); lg.addColorStop(1, '#1e0f06');
      g.fillStyle = lg; g.beginPath(); g.roundRect(-lw / 2, -lh / 2, lw, lh, lh / 2); g.fill();
      g.fillStyle = '#b07a4a'; g.beginPath(); g.ellipse(lw / 2, 0, lh * .3, lh / 2, 0, 0, 7); g.fill();
      g.fillStyle = `rgba(255,110,30,${.35 + .2 * Math.sin(t * 4 + dx * 10)})`; g.fillRect(-lw / 2, -lh / 2, lw, lh * .18);
      g.restore();
    }
    g.restore();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const st = getState();
    if (!st || st.room !== 3 || st.blackout || !bg) return;
    const t = now / 1000;
    g.drawImage(bg, 0, 0);

    // neige derrière la fenêtre
    const w = L.win;
    g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip();
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flakes) {
      f.y += f.s * .6; f.a += .02; if (f.y > w.h) { f.y = -4; f.x = Math.random() * w.w; }
      g.beginPath(); g.arc(w.x + f.x + Math.sin(f.a) * 3, w.y + f.y, f.r, 0, 7); g.fill();
    }
    g.restore();

    fire(t);

    // lueur du feu dans la pièce (vacille)
    const o = L.open, fl = .8 + .12 * Math.sin(t * 5.3) + .06 * Math.sin(t * 11.7) + .05 * Math.sin(t * 17.9);
    g.globalCompositeOperation = 'lighter';
    let rg = g.createRadialGradient(W / 2, o.b - H * .05, 0, W / 2, o.b - H * .05, W * .65);
    rg.addColorStop(0, `rgba(255,120,40,${.2 * fl})`); rg.addColorStop(.4, `rgba(255,90,30,${.07 * fl})`); rg.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);

    // bougies
    for (const c of L.candles) {
      const k = 1 + .15 * Math.sin(t * 9 + c.x) + .08 * Math.sin(t * 23 + c.x);
      const im = glow('#ffb347', H * .09 * k); g.globalAlpha = .55; g.drawImage(im, c.x - im.width / 2, c.y - H * .01 - im.height / 2);
      g.globalAlpha = 1; g.fillStyle = '#fff1b8';
      g.beginPath(); g.ellipse(c.x + Math.sin(t * 7 + c.x) * 1.2, c.y - H * .008 * k, H * .004, H * .011 * k, 0, 0, 7); g.fill();
    }
    // étoile du sapin
    const tr = L.tree, sg = glow('#ffd84a', H * (.16 + .02 * Math.sin(t * 2)));
    g.globalAlpha = .6; g.drawImage(sg, tr.x - sg.width / 2, tr.apex - H * .005 - sg.height / 2);
    // lumières du sapin : scintillement doux
    for (const l of treeLights) {
      const a = .35 + .65 * Math.max(0, Math.sin(t * l.s + l.p));
      const im = glow(l.c, H * .035); g.globalAlpha = a; g.drawImage(im, l.x - im.width / 2, l.y - im.height / 2);
    }
    // guirlande du haut : chenillard
    const chase = Math.floor(t * 2.5);
    topBulbs.forEach((l, i) => {
      const on = (i + chase) % 3 !== 0;
      const im = glow(l.c, H * .05); g.globalAlpha = on ? .95 : .18; g.drawImage(im, l.x - im.width / 2, l.y - im.height / 2);
    });
    for (const l of mantelBulbs) {
      const im = glow(l.c, H * .03); g.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 1.6 + l.p)); g.drawImage(im, l.x - im.width / 2, l.y - im.height / 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // ---------- son ----------
  const BASE_BPM = 168; // « Mon beau sapin » se joue vers 96 : ici en accéléré
  let ac = null, master, fireGain, music, noise, timer = null, playing = false, cur = null, popAt = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // mélodie (noires = 1 temps, 3/4, levée sur le temps 0) : boucle de 48 temps
  const A = [[0, 67, 1], [1, 72, .75], [1.75, 72, .25], [2, 72, 1], [3, 74, 1], [4, 76, .75], [4.75, 76, .25], [5, 76, 1.5], [6.5, 76, .5],
    [7, 74, .5], [7.5, 76, .5], [8, 77, 1], [9, 71, 1], [10, 74, 1], [11, 72, 1]];
  const MID = [[24, 79, 1], [25, 79, .5], [25.5, 76, .5], [26, 81, 1.5], [27.5, 79, .5], [28, 79, .5], [28.5, 77, .5], [29, 77, 1.5], [30.5, 77, .5],
    [31, 77, .5], [31.5, 74, .5], [32, 79, 1.5], [33.5, 77, .5], [34, 77, .5], [34.5, 76, .5], [35, 76, 1]];
  const LOOP = 48, EV = [];
  for (const off of [0, 12, 36]) for (const [b, n, d] of A) EV.push({ b: b + off, k: 'm', n, d });
  for (const [b, n, d] of MID) EV.push({ b, k: 'm', n, d });
  const CH = { C: { bass: 36, notes: [52, 55, 60] }, G: { bass: 43, notes: [53, 59, 62] } };
  'CCGCCCGCCGGCCCGC'.split('').forEach((ch, bar) => {
    const d = 1 + bar * 3;
    EV.push({ b: d % LOOP, k: 'b', n: CH[ch].bass }, { b: (d + 1) % LOOP, k: 'c', ns: CH[ch].notes }, { b: (d + 2) % LOOP, k: 'c', ns: CH[ch].notes });
  });
  for (let b = 0; b < LOOP; b++) EV.push({ b, k: 's', acc: (b - 1) % 3 === 0 });
  EV.sort((x, y) => x.b - y.b);

  function env(t, peak, dur, attack = .004) {
    const gn = ac.createGain();
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(peak, t + attack); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    return gn;
  }
  function osc(type, f, t, peak, dur, dest) {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f;
    o.connect(env(t, peak, dur)).connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  function noiseHit(t, peak, dur, type, freq, q, dest) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f).connect(env(t, peak, dur, .001)).connect(dest);
    s.start(t, Math.random() * 2, dur + .05);
  }
  function playEv(e, t, beat) {
    if (e.k === 'm') { const d = Math.min(1.1, e.d * beat * 1.6 + .15); osc('sine', hz(e.n), t, .24, d, music); osc('sine', hz(e.n) * 2, t, .07, d * .5, music); osc('triangle', hz(e.n + 12), t, .03, d * .3, music); }
    else if (e.k === 'b') osc('triangle', hz(e.n), t, .3, beat * 1.2, music);
    else if (e.k === 'c') for (const n of e.ns) osc('triangle', hz(n), t, .06, beat * .45, music);
    else noiseHit(t, e.acc ? .1 : .065, .05, 'highpass', 7000, .7, music); // grelots
  }
  function bpm() {
    const r = getRem();
    return r <= 600000 ? BASE_BPM + 62 * (1 - r / 600000) : BASE_BPM; // de plus en plus vite sur les 10 dernières minutes
  }
  function tick() {
    if (!playing) return;
    const now = ac.currentTime, ahead = now + .3;
    // crépitements : petits claquements au hasard, parfois en rafale
    if (popAt < now) popAt = now + .02;
    while (popAt < ahead) {
      const big = Math.random() < .12;
      noiseHit(popAt, big ? .9 + Math.random() * .6 : .2 + Math.random() * .45, .004 + Math.random() * (big ? .04 : .018), 'bandpass', 900 + Math.random() * 3800, .6 + Math.random() * 2, fireGain);
      if (big && Math.random() < .5) noiseHit(popAt, .5, .08, 'lowpass', 260, .7, fireGain); // petit « pop » sourd
      popAt += Math.random() < .2 ? .012 + Math.random() * .03 : .05 + Math.random() * (.25 + .2 * Math.sin(now * .3));
    }
    // musique
    const beat = 60 / bpm();
    if (cur.time < now - .1) cur.time = now + .05; // l'onglet a pris du retard : on repart sans rafale
    while (cur.time < ahead) {
      const e = EV[cur.i];
      playEv(e, cur.time, beat);
      const nb = cur.i + 1 < EV.length ? EV[cur.i + 1].b : LOOP + EV[0].b;
      cur.time += (nb - e.b) * beat;
      cur.i = (cur.i + 1) % EV.length;
    }
  }
  function setup(ctx) {
    if (ac) return;
    ac = ctx;
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    fireGain = ac.createGain(); fireGain.gain.value = .55; fireGain.connect(master);
    music = ac.createGain(); music.gain.value = 1; music.connect(master);
    const len = ac.sampleRate * 3; noise = ac.createBuffer(1, len, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // souffle du feu : bruit brun filtré, qui ondule doucement
    const bl = ac.createBuffer(1, len, ac.sampleRate), bd = bl.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    const src = ac.createBufferSource(); src.buffer = bl; src.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    const rumble = ac.createGain(); rumble.gain.value = .5;
    const lfo = ac.createOscillator(); lfo.frequency.value = .23; const la = ac.createGain(); la.gain.value = .18; lfo.connect(la).connect(rumble.gain);
    src.connect(lp).connect(rumble).connect(fireGain); src.start(); lfo.start();
    timer = setInterval(tick, 40);
  }
  // level : volume voulu (0 = silence) ; on : décor Noël affiché
  function audio(ctx, level, on) {
    setup(ctx);
    const active = on && level > 0;
    master.gain.setTargetAtTime(active ? level * .6 : 0, ac.currentTime, .25);
    if (active && !playing) { playing = true; cur = { i: 0, time: ac.currentTime + .25 }; }
    else if (!active && playing) playing = false;
  }

  function init(opts) {
    getState = opts.state; getRem = opts.rem;
    addEventListener('resize', resize); resize();
    requestAnimationFrame(frame);
  }
  return { init, audio };
})();
