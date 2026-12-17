// Écran Escape Game — processus principal
// - garde l'état du chrono (source de vérité)
// - affiche l'écran joueur (décors : vidéo / hiver / Noël)
// - écoute la télécommande : en Wi-Fi local (HTTP) et par Internet (relais ntfy.sh)
// - deux salles : deux PC avec le même code de salle appliquent les mêmes commandes
//   et se recalent l'un sur l'autre (un PC allumé en cours de partie reprend le chrono)
const { app, BrowserWindow, ipcMain, screen, net, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const os = require('os');
const crypto = require('crypto');
const QRCode = require('qrcode');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const NTFY = process.env.ESCAPE_NTFY || 'https://ntfy.sh'; // ESCAPE_NTFY : uniquement pour les tests
const ID = crypto.randomBytes(6).toString('hex'); // identifie ce PC auprès de l'autre salle
const WEB = path.join(__dirname, 'web');
const BASE = app.isPackaged ? path.dirname(process.execPath) : __dirname;

// ---------- configuration ----------
const cfgPath = () => path.join(app.getPath('userData'), 'config.json');
const statePath = () => path.join(app.getPath('userData'), 'state.json');
let cfg;
function loadConfig() {
  const def = {
    code: 'escape-' + crypto.randomBytes(9).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, 'x'),
    dureeMinutes: 45,
    adminUrl: 'https://gregoirelecossois.github.io/telecommande-escape/',
    video: '',
    ecran: 'auto',
  };
  // un config.json placé à côté du .exe est prioritaire (pratique pour changer la vidéo, la durée…)
  let user = {};
  try { user = JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch {}
  let local = {};
  try { local = JSON.parse(fs.readFileSync(path.join(BASE, 'config.json'), 'utf8')); } catch {}
  cfg = { ...def, ...user, ...local };
  // le code est écrit dans config.json à côté du .exe : en copiant le dossier sur le PC de l'autre salle,
  // les deux écrans partagent le même code (même chrono, même télécommande)
  if (app.isPackaged && !local.code) {
    try { fs.writeFileSync(path.join(BASE, 'config.json'), JSON.stringify({ ...local, code: cfg.code }, null, 2)); } catch {}
  }
  // on ne mémorise que le code de salle : les autres réglages restent ceux de la version installée
  try { fs.mkdirSync(path.dirname(cfgPath()), { recursive: true }); fs.writeFileSync(cfgPath(), JSON.stringify({ code: cfg.code }, null, 2)); } catch {}
}

function videoPath() {
  const cands = [cfg.video, path.join(BASE, 'media', 'video.mp4'), path.join(__dirname, 'media', 'video.mp4')].filter(Boolean);
  return cands.find(p => fs.existsSync(p)) || cands[cands.length - 1];
}

// ---------- état du chrono ----------
const ROOMS = [1, 2, 3]; // décors : 1 « Pour quelques $ » (vidéo), 2 « Hiver, neige », 3 « Noël, cheminée »
let s;
const DUR = () => cfg.dureeMinutes * 60000;
function freshState() {
  return {
    remainingMs: DUR(), endAt: null, running: false, room: 1, muted: false, volume: 0.8, blackout: false, message: '',
    finished: false,  // écran de victoire affiché
    elapsedMs: 0,     // temps de jeu réel (chrono en marche), sans les minutes ajoutées ou retirées
    runAt: null,      // début de la période de jeu en cours
    lastCmd: 0,       // heure (serveur ntfy) de la dernière commande appliquée : sert à recaler les deux salles
  };
}
function loadState() {
  s = freshState();
  try {
    const saved = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
    // reprise après un plantage/redémarrage : seulement si la sauvegarde a moins de 3 h
    if (Date.now() - saved.savedAt < 3 * 3600e3) Object.assign(s, saved.s);
  } catch {}
}
const remaining = () => (s.running ? Math.max(0, s.endAt - Date.now()) : s.remainingMs);
const elapsed = () => (s.elapsedMs || 0) + (s.running && s.runAt ? Date.now() - s.runAt : 0);
function snapshot() {
  return {
    remainingMs: remaining(), durationMs: DUR(), running: s.running, room: s.room,
    muted: s.muted, volume: s.volume, blackout: s.blackout, message: s.message || '', t: Date.now(),
    id: ID, finished: !!s.finished, elapsedMs: elapsed(), lastCmd: s.lastCmd || 0,
  };
}

function pause() { if (s.running) { s.remainingMs = remaining(); s.elapsedMs = elapsed(); s.running = false; s.endAt = null; s.runAt = null; } }
function start() { if (!s.running) { s.running = true; s.endAt = Date.now() + s.remainingMs; s.runAt = Date.now(); } }

// when : heure de la commande (celle du serveur ntfy, identique pour les deux salles)
function applyCmd(c, when = Date.now()) {
  if (!c || typeof c.cmd !== 'string') return;
  const clampMs = v => Math.max(0, Math.min(5 * 3600e3, v));
  switch (c.cmd) {
    case 'start': s.blackout = false; s.finished = false; start(); break;
    case 'pause': pause(); break;
    case 'toggle': s.running ? pause() : (s.blackout = false, s.finished = false, start()); break;
    case 'reset': pause(); s.remainingMs = DUR(); s.elapsedMs = 0; s.finished = false; if (c.go) start(); break;
    case 'add': {
      const d = Number(c.sec) * 1000 || 0;
      if (s.running) s.endAt = Date.now() + clampMs(remaining() + d); else s.remainingMs = clampMs(s.remainingMs + d);
      break;
    }
    case 'set': {
      const v = clampMs(Number(c.ms) || 0);
      if (s.running) s.endAt = Date.now() + v; else s.remainingMs = v;
      break;
    }
    case 'room': s.room = ROOMS.includes(Number(c.room)) ? Number(c.room) : 1; break;
    case 'mute': s.muted = typeof c.on === 'boolean' ? c.on : !s.muted; break;
    case 'volume': s.volume = Math.max(0, Math.min(1, Number(c.v))); if (s.volume > 0 && c.unmute) s.muted = false; break;
    case 'stopall': pause(); s.blackout = true; break;
    case 'resume': s.blackout = false; s.finished = false; start(); break;
    case 'finish': pause(); s.blackout = false; s.finished = true; break; // écran « Bravo, vous avez réussi ! »
    case 'unfinish': s.finished = false; break;
    case 'msg': s.message = String(c.text || '').replace(/\r/g, '').trim().slice(0, 400); break; // message écrit à l'écran (le chrono n'est pas touché)
    case 'msgclear': s.message = ''; break;
    case 'ping': break;
    default: return;
  }
  if (c.cmd !== 'ping') s.lastCmd = when;
  changed(c.cmd === 'ping');
}

let saveTimer;
function changed(onlyStatus) {
  const snap = snapshot();
  if (win && !win.isDestroyed()) win.webContents.send('state', snap);
  publishStatus();
  if (!onlyStatus) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { fs.writeFileSync(statePath(), JSON.stringify({ savedAt: Date.now(), s: { ...s, remainingMs: remaining() } })); } catch {}
    }, 300);
  }
}

// ---------- serveur de test (uniquement avec ESCAPE_DEBUG, jamais en usage normal) ----------
// L'appli n'ouvre aucun port : elle ne fait que des connexions sortantes vers ntfy.sh,
// donc le pare-feu Windows ne demande rien.
function startDebugServer() {
  http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    if (url === '/api/shot') return win.webContents.capturePage().then(img => { res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(img.resize({ width: 960 }).toPNG()); });
    if (url === '/api/state') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(snapshot())); }
    if (req.method === 'POST' && url === '/api/cmd') {
      let body = '';
      req.on('data', d => { body += d; });
      req.on('end', () => { try { applyCmd(JSON.parse(body)); } catch {} res.writeHead(200); res.end(JSON.stringify(snapshot())); });
      return;
    }
    res.writeHead(404); res.end();
  }).listen(8045, '127.0.0.1');
}

// ---------- télécommande par Internet (relais ntfy.sh) ----------
let ntfyOk = false;
// Écart entre l'horloge du PC et celle du serveur ntfy (s). Les PC des salles ne sont pas toujours
// à l'heure : on ne compare jamais l'heure d'un message à l'horloge du PC, mais à celle du serveur.
let skew = 0;
// Limite du relais ntfy.sh atteinte (HTTP 429) : jusqu'à quand (ms), pour l'afficher à l'écran
let relayFullUntil = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// écoute en continu un sujet ntfy ; onMsg(contenu, heure du serveur en ms)
async function listen(topic, onMsg, onOpen, onClose) {
  for (;;) {
    const ctrl = new AbortController();
    let watchdog;
    const kick = () => { clearTimeout(watchdog); watchdog = setTimeout(() => ctrl.abort(), 90000); };
    let opened = false;
    try {
      kick();
      const res = await net.fetch(`${NTFY}/${cfg.code}${topic}/json`, { signal: ctrl.signal, cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      opened = true; onOpen && onOpen();
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        kick();
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line) continue;
          try {
            const m = JSON.parse(line);
            // « open » et « keepalive » donnent l'heure du serveur : on en déduit l'écart avec le PC
            if ((m.event === 'open' || m.event === 'keepalive') && typeof m.time === 'number') { skew = Date.now() / 1000 - m.time; continue; }
            if (m.event !== 'message') continue;
            if (Math.abs(Date.now() / 1000 - skew - m.time) > 120) continue; // ancien message rejoué : ignoré
            onMsg(JSON.parse(m.message), m.time * 1000);
          } catch {}
        }
      }
    } catch (e) { /* hors ligne ou coupure : on réessaie */ }
    clearTimeout(watchdog);
    if (opened && onClose) onClose();
    await sleep(5000);
  }
}
const post = (topic, body, headers = {}) =>
  net.fetch(`${NTFY}/${cfg.code}${topic}`, { method: 'POST', body: JSON.stringify(body), headers: { Firebase: 'no', ...headers } })
    .then(r => {
      if (r.status === 429) {
        // quota du relais atteint pour l'adresse IP de l'établissement : l'écran reçoit encore les commandes,
        // mais la télécommande ne reçoit plus son état (« Écran injoignable »)
        const ra = Number(r.headers.get('retry-after')) || 600;
        relayFullUntil = Date.now() + ra * 1000; sendInfo();
      } else if (r.ok && relayFullUntil) { relayFullUntil = 0; sendInfo(); }
      if (!r.ok) throw new Error('HTTP ' + r.status);
    });

function ntfyLoop() {
  // commandes de la télécommande (et du clavier de l'autre salle)
  listen('-c', (c, when) => applyCmd(c, when),
    () => { ntfyOk = true; sendInfo(); publishStatus(); },
    () => { ntfyOk = false; sendInfo(); });
  // états publiés par l'autre salle : on écoute pour se recaler.
  // À la connexion, un « ping » fait répondre l'autre PC : un écran allumé en cours de partie reprend le chrono.
  listen('-s', onPeer, () => post('-c', { cmd: 'ping' }).catch(() => {}));
}

// ---------- deux salles : recalage sur l'autre écran ----------
function onPeer(p) {
  if (!p || p.id === ID || typeof p.remainingMs !== 'number' || typeof p.lastCmd !== 'number') return;
  const mine = s.lastCmd || 0;
  const differs = p.running !== s.running || p.room !== s.room || p.blackout !== s.blackout || !!p.finished !== !!s.finished
    || (p.message || '') !== (s.message || '') || p.muted !== s.muted || Math.abs(p.remainingMs - remaining()) > 1500;
  // l'autre a reçu une commande plus récente (ce PC vient de s'allumer ou a raté une commande) : on le suit.
  // Même dernière commande mais un écart : c'est le PC au plus petit identifiant qui fait foi.
  if (p.lastCmd > mine || (p.lastCmd === mine && p.id < ID && differs)) adopt(p);
}
function adopt(p) {
  const now = Date.now();
  Object.assign(s, {
    running: !!p.running, remainingMs: Math.max(0, p.remainingMs), endAt: p.running ? now + Math.max(0, p.remainingMs) : null,
    elapsedMs: p.elapsedMs || 0, runAt: p.running ? now : null,
    room: ROOMS.includes(p.room) ? p.room : 1, muted: !!p.muted, volume: typeof p.volume === 'number' ? p.volume : s.volume,
    blackout: !!p.blackout, message: p.message || '', finished: !!p.finished, lastCmd: p.lastCmd,
  });
  changed(false);
}

let pubTimer, lastPub = 0;
function publishStatus() {
  if (!ntfyOk) return;
  clearTimeout(pubTimer);
  // regroupe les rafales (ex. curseur de volume) : au plus un envoi toutes les 0,8 s
  const wait = Math.max(150, 800 - (Date.now() - lastPub));
  pubTimer = setTimeout(async () => {
    lastPub = Date.now();
    try {
      await post('-s', snapshot(), { Cache: 'no' });
    } catch {}
  }, wait);
}
// Pas de signe de vie périodique : ntfy.sh limite le nombre de messages par jour et par adresse IP,
// et les PC des salles sortent sur Internet par la même adresse. L'écran ne publie son état qu'après
// une commande ou un « ping » ; la télécommande ouverte envoie un ping après 4 min sans nouvelles.

// ---------- fenêtre ----------
let win;
function pickDisplay(next) {
  const all = screen.getAllDisplays();
  if (next && win) {
    const cur = screen.getDisplayMatching(win.getBounds());
    const i = all.findIndex(d => d.id === cur.id);
    return all[(i + 1) % all.length];
  }
  if (cfg.ecran === 'principal' || all.length < 2) return screen.getPrimaryDisplay();
  const prim = screen.getPrimaryDisplay();
  return all.find(d => d.id !== prim.id) || prim; // « auto » : écran secondaire (TV / vidéoprojecteur) s'il existe
}
function placeOn(d) {
  win.setFullScreen(false);
  win.setBounds(d.bounds);
  win.setFullScreen(true);
}

async function sendInfo() {
  if (!win || win.isDestroyed()) return;
  const online = cfg.adminUrl ? `${cfg.adminUrl}#${cfg.code}` : '';
  win.webContents.send('info', {
    code: cfg.code, ntfyOk, online, relayFull: relayFullUntil > Date.now(),
    qr: online ? await QRCode.toDataURL(online, { margin: 1, width: 300, color: { dark: '#000', light: '#fff' } }) : '',
    cfgFile: path.join(BASE, 'config.json'), packaged: app.isPackaged,
  });
}

function createWindow() {
  const d = pickDisplay();
  const dbg = !!process.env.ESCAPE_DEBUG; // tests : petite fenêtre, sans plein écran
  win = new BrowserWindow({
    x: d.bounds.x, y: d.bounds.y, width: dbg ? 1280 : d.bounds.width, height: dbg ? 720 : d.bounds.height,
    fullscreen: !dbg, useContentSize: true, backgroundColor: '#000000', autoHideMenuBar: true, title: 'Écran Escape Game',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.removeMenu();
  win.loadFile(path.join(WEB, 'player.html'));
  win.webContents.on('did-finish-load', () => { changed(true); sendInfo(); });
  if (dbg) win.webContents.on('console-message', (e, ...a) => console.log('[page]', e.message ?? a[1]));
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'Escape' && win.isFullScreen()) { win.setFullScreen(false); e.preventDefault(); }
    if ((input.control && input.key.toLowerCase() === 'q')) app.quit();
    if (input.key.toLowerCase() === 'd' && !input.control) placeOn(pickDisplay(true));
  });
}

// clavier du PC : la commande passe par le relais pour que l'écran de l'autre salle la reçoive aussi
ipcMain.on('cmd', (_e, c) => {
  if (!c || typeof c.cmd !== 'string') return;
  // commandes relatives rendues absolues : les deux écrans doivent arriver au même résultat
  if (c.cmd === 'toggle') c = { cmd: s.running ? 'pause' : 'start' };
  if (c.cmd === 'mute' && typeof c.on !== 'boolean') c = { cmd: 'mute', on: !s.muted };
  if (!ntfyOk) return applyCmd(c);
  post('-c', c).catch(() => applyCmd(c));
});
ipcMain.handle('video', () => require('url').pathToFileURL(videoPath()).href);
ipcMain.on('info?', () => sendInfo());

if (process.env.ESCAPE_DEBUG) app.setPath('userData', path.join(os.tmpdir(), 'ecran-escape-debug'));
app.whenReady().then(() => {
  loadConfig();
  loadState();
  createWindow();
  if (process.env.ESCAPE_DEBUG) startDebugServer();
  ntfyLoop();
});
app.on('window-all-closed', () => app.quit());
