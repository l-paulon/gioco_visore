// SUONI: tutto sintetizzato, nessun file audio e NESSUNA voce finta.
// I robot "parlano" come i robot veri: bip, cinguettii e versi, ognuno con il suo timbro;
// le parole si leggono nei fumetti.
let ctx = null, master = null;
function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function sblocca() { ac(); }

function nota(freq, dur, { tipo = 'sine', vol = 0.15, quando = 0, a = null, attacco = 0.012, filtro = null } = {}) {
  const c = ac(); if (!c || c.state !== 'running') return;
  const t0 = c.currentTime + quando;
  const o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, t0);
  if (a) o.frequency.exponentialRampToValueAtTime(a, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attacco);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let nodo = o;
  if (filtro) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; o.connect(f); nodo = f; }
  nodo.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
function rumore(dur, { vol = 0.1, quando = 0, passa = 2000, tipo = 'bandpass' } = {}) {
  const c = ac(); if (!c || c.state !== 'running') return;
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = buf;
  const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = passa;
  const g = c.createGain(); const t0 = c.currentTime + quando;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f).connect(g).connect(master); s.start(t0);
}

// ---------- le "voci" dei robot ----------
const r = (a, b) => a + Math.random() * (b - a);
const TIMBRI = {
  emo: (i, t) => nota(r(900, 1500), 0.07, { tipo: 'square', vol: 0.05, quando: t, a: r(1100, 1900), filtro: 3000 }),
  loona: (i, t) => (i % 4 === 3 ? (nota(r(500, 650), 0.12, { tipo: 'sawtooth', vol: 0.06, quando: t, a: 300, filtro: 1400 }), rumore(0.06, { vol: 0.04, quando: t, passa: 900 }))
    : nota(r(700, 1000), 0.13, { tipo: 'sine', vol: 0.12, quando: t, a: r(1100, 1500) })),
  aibi: (i, t) => nota(i % 2 ? 620 : 830, 0.11, { tipo: 'sine', vol: 0.11, quando: t, a: i % 2 ? 700 : 760 }),
  tintan: (i, t) => nota(r(170, 300), 0.1, { tipo: 'sawtooth', vol: 0.06, quando: t, a: r(120, 380), filtro: 1200 }),
  fred: (i, t) => nota(r(420, 700), 0.09, { tipo: 'triangle', vol: 0.12, quando: t, a: r(500, 800) }),
  binot: (i, t) => nota(r(300, 520), 0.08, { tipo: 'square', vol: 0.045, quando: t, filtro: 1800 }),
  galaxine: (i, t) => (nota(r(900, 1300), 0.09, { tipo: 'sine', vol: 0.1, quando: t, a: r(700, 1500) }), i % 3 === 0 && rumore(0.1, { vol: 0.03, quando: t, passa: 4000 })),
};
// "dice" una frase: tante sillabe quanto è lunga (al massimo 10), con un'intonazione finale
export function voce(chi, testo = '') {
  const timbro = TIMBRI[chi] || TIMBRI.aibi;
  const n = Math.max(2, Math.min(10, Math.round(testo.length / 9)));
  for (let i = 0; i < n; i++) timbro(i, i * 0.11 + Math.random() * 0.03);
  if (/[?]/.test(testo)) nota(600, 0.15, { tipo: 'sine', vol: 0.08, quando: n * 0.11, a: 1100 });
}

// ---------- effetti ----------
export const sfx = {
  clic() { nota(720, 0.07, { tipo: 'triangle', vol: 0.12 }); },
  giusto() { nota(660, 0.09, { tipo: 'triangle' }); nota(990, 0.12, { tipo: 'triangle', quando: 0.07 }); },
  sbagliato() { nota(220, 0.25, { tipo: 'sawtooth', vol: 0.08, a: 110, filtro: 900 }); },
  vittoria() { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 0.25, { tipo: 'triangle', vol: 0.16, quando: i * 0.11 })); },
  glitch() { rumore(0.25, { vol: 0.12, passa: 1500 }); nota(80, 0.3, { tipo: 'square', vol: 0.05, a: 40, filtro: 600 }); },
  scintilla() { [1568, 2093, 2637].forEach((f, i) => nota(f, 0.2, { vol: 0.08, quando: i * 0.07 })); },
  lancio() { rumore(0.25, { vol: 0.06, passa: 3000, tipo: 'highpass' }); },
  tonfo() { nota(110, 0.18, { tipo: 'sine', vol: 0.2, a: 60 }); },
  porta() { rumore(0.6, { vol: 0.05, passa: 500, tipo: 'lowpass' }); nota(180, 0.5, { tipo: 'sine', vol: 0.06, a: 140 }); },
  ascensore(sec = 3) { nota(90, sec, { tipo: 'sawtooth', vol: 0.03, a: 160, filtro: 400, attacco: 0.4 }); nota(1320, 0.3, { vol: 0.08, quando: sec - 0.2 }); nota(1760, 0.4, { vol: 0.08, quando: sec + 0.05 }); },
  ronzio() { nota(140, 0.5, { tipo: 'sawtooth', vol: 0.025, filtro: 500 }); },
  boing() { nota(180, 0.45, { tipo: 'sine', vol: 0.16, a: 620 }); nota(620, 0.3, { tipo: 'sine', vol: 0.08, quando: 0.12, a: 300 }); },
  squit() { nota(1400, 0.12, { tipo: 'square', vol: 0.05, a: 1900, filtro: 3000 }); nota(1900, 0.1, { tipo: 'square', vol: 0.05, quando: 0.13, a: 1300, filtro: 3000 }); },
  fruscio() { rumore(0.5, { vol: 0.09, passa: 4000, tipo: 'highpass' }); },
  apri() { nota(320, 0.2, { tipo: 'triangle', vol: 0.08, a: 420 }); rumore(0.18, { vol: 0.05, passa: 900 }); },
  chiudi() { rumore(0.12, { vol: 0.07, passa: 600 }); nota(140, 0.12, { tipo: 'sine', vol: 0.12, a: 90 }); },
  interruttore() { nota(2400, 0.03, { tipo: 'square', vol: 0.05 }); },
  bip() { nota(990, 0.08, { tipo: 'square', vol: 0.05, filtro: 2500 }); nota(1320, 0.08, { tipo: 'square', vol: 0.05, quando: 0.1, filtro: 2500 }); },
  melodia() { [523, 659, 784, 659, 880, 784].forEach((f, i) => nota(f, 0.2, { tipo: 'triangle', vol: 0.09, quando: i * 0.18 })); },
  din() { nota(1047, 0.35, { vol: 0.1 }); nota(784, 0.5, { vol: 0.1, quando: 0.18 }); },
  cuore() { nota(520, 0.12, { vol: 0.12, a: 780 }); nota(780, 0.2, { vol: 0.12, quando: 0.1, a: 1040 }); },
};

// ---------- ritmi (piano di EMO) ----------
// pattern: 8 colpi, 1 = suona. strumento: 'cassa' | 'campana' | 'battito' | 'fischio'
const STRUMENTI = {
  cassa: (t) => nota(140, 0.16, { tipo: 'sine', vol: 0.3, quando: t, a: 50 }),
  campana: (t) => nota(1320, 0.18, { tipo: 'triangle', vol: 0.12, quando: t }),
  battito: (t) => rumore(0.08, { vol: 0.14, quando: t, passa: 2500 }),
  fischio: (t) => nota(880, 0.14, { tipo: 'sine', vol: 0.1, quando: t, a: 1180 }),
};
export function ritmo(pattern, strumento = 'cassa', passo = 0.22) {
  pattern.forEach((x, i) => { if (x) STRUMENTI[strumento](i * passo); });
  return pattern.length * passo;
}

// ---------- musica di festa (in loop finché non si ferma) ----------
let festa = null;
export function musicaFesta(on = true) {
  if (festa) { clearInterval(festa); festa = null; }
  if (!on) return;
  const melodia = [523, 659, 784, 659, 587, 698, 880, 698];
  let i = 0;
  const giro = () => {
    for (let k = 0; k < 8; k++) {
      const t = k * 0.25;
      if (k % 2 === 0) STRUMENTI.cassa(t); else STRUMENTI.battito(t);
      nota(melodia[(i + k) % 8], 0.2, { tipo: 'triangle', vol: 0.07, quando: t });
    }
    i += 2;
  };
  giro(); festa = setInterval(giro, 2000);
}
