// PIANO 3 – LA STANZA DELLE EMOZIONI (boss: AIBI)
// AIBI gigante non riconosce più nessuno: parla a pezzi e ha gli occhi confusi.
//  A) TELECAMERA: AIBI mostra un'emozione con gli occhi (o, rigiocando, racconta una situazione).
//     Sulla mensola ci sono le maschere con gli occhi da robot: si prende quella giusta e la si mostra ad AIBI,
//     che la guarda con la telecamera. Quattro emozioni, sempre in ordine diverso.
//  B) MEMORIA: il glitch ha cancellato i ricordi di AIBI: tre domande sul percorso fatto insieme.
import * as THREE from 'three';
import { creaRobot, estendiVolto } from '../../robot/simulato.js';
import { sfx } from '../../motore/suoni.js';
import { scegli, mescola, pescaNuovi } from '../../motore/casuale.js';
import { AIBI as T, EMOZIONI, SITUAZIONI, DOMANDE } from '../testi.js';
import { Face, canvasTex, roundRect } from '../../esterni.js';
import { animate, wait, pannello, pulsante, COLORI, v3, mat, piedistallo, scintilla, Fasi, toccatoConMano } from './comune.js';

const POS_BOSS = v3(0, 0, -4.1);
const MENSOLA_Z = -1.65; // la mensola delle maschere, un metro davanti a chi gioca

// maschera: una faccia-schermo con gli occhi da robot (come quelli di AIBI) e il nome dell'emozione
function maschera(em) {
  const f = new Face({ w: 288, h: 200, bg: '#10131c', eyeColor: '#89f971', shape: { type: 'rounded', r: 0.2 }, eyeW: 0.124, eyeH: 0.43, gap: 0.386, round: 0.5, eyeY: 0.48 });
  estendiVolto(f);
  f.draw(em.id);
  const g = new THREE.Group();
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.03), mat(0xffffff));
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.215), new THREE.MeshBasicMaterial({ map: f.texture }));
  schermo.position.set(0, 0.02, 0.017);
  const nome = pannello({ titolo: em.nome, larghezza: 0.4, colore: '#ffffff', dim: 1.15 });
  nome.position.set(0, -0.23, 0.02);
  g.add(cornice, schermo, nome);
  g.userData.em = em.id;
  return g;
}

export function crea(ctx) {
  const { stanza } = ctx;
  const fasi = new Fasi();
  let errori = 0, round = 0, sfide = [], inScansione = false, nDomanda = 0, domande = [];

  // ---------- la stanza: specchi che fanno facce ----------
  // con il glitch fanno facce matte (linguacce, pirata, occhi storti); quando AIBI guarisce diventano ritratti tranquilli
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), mat(0xdff5e6, { roughness: 0.6 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); stanza.add(pav);
  const specchi = [];
  const MATTE = ['linguaccia', 'pirata', 'storti', 'spirale', 'sottosopra'];
  function disegnaFaccia(sp, tipo) {
    const { g, W, H } = sp; g.clearRect(0, 0, W, H);
    if (tipo === 'ritratto') {
      // un ritratto "normale": un cagnolino in una cornice, sfondo caldo
      g.fillStyle = ['#ffe8c2', '#d9f2ff', '#ffe0ec', '#e6ffd9', '#efe5ff'][sp.i % 5]; g.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.55, pel = ['#c98b4b', '#8a6a52', '#f2d3a1', '#555b66', '#e8e8e8'][sp.i % 5];
      g.fillStyle = pel; g.beginPath(); g.ellipse(cx - 70, cy - 60, 36, 70, -0.4, 0, Math.PI * 2); g.ellipse(cx + 70, cy - 60, 36, 70, 0.4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx, cy, 90, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx, cy + 40, 50, 38, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1d2433'; g.beginPath(); g.arc(cx - 32, cy - 15, 11, 0, Math.PI * 2); g.arc(cx + 32, cy - 15, 11, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx, cy + 22, 16, 11, 0, 0, Math.PI * 2); g.fill();
    } else {
      // faccia matta con gli occhi da robot (verdi su nero)
      g.fillStyle = '#0d1016'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#89f971'; g.strokeStyle = '#89f971'; g.lineWidth = 14; g.lineCap = 'round';
      const occhio = (x, y) => { roundRect(g, x - 26, y - 45, 52, 90, 22); g.fill(); };
      if (tipo === 'sottosopra') { g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI); g.translate(-W / 2, -H / 2); }
      if (tipo === 'pirata') { occhio(W / 2 + 60, H * 0.42); g.fillStyle = '#1d2433'; g.fillRect(W / 2 - 110, H * 0.3, 110, 80); g.strokeStyle = '#1d2433'; g.beginPath(); g.moveTo(10, H * 0.2); g.lineTo(W - 10, H * 0.45); g.stroke(); }
      else if (tipo === 'spirale') { for (const x of [-60, 60]) { g.beginPath(); for (let t = 0; t < 14; t += 0.2) g.lineTo(W / 2 + x + Math.cos(t) * t * 3.5, H * 0.42 + Math.sin(t) * t * 3.5); g.stroke(); } }
      else if (tipo === 'storti') { occhio(W / 2 - 60, H * 0.36); occhio(W / 2 + 60, H * 0.5); }
      else { occhio(W / 2 - 60, H * 0.4); occhio(W / 2 + 60, H * 0.4); }
      g.strokeStyle = '#89f971'; g.beginPath(); g.arc(W / 2, H * 0.62, 60, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      if (tipo === 'linguaccia') { g.fillStyle = '#ff5fa8'; g.beginPath(); g.ellipse(W / 2 + 10, H * 0.8, 30, 40, 0.2, 0, Math.PI * 2); g.fill(); }
      if (tipo === 'sottosopra') g.restore();
    }
    sp.tex.needsUpdate = true;
  }
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i - 3) * 0.42;
    const { g, tex } = canvasTex(320, 440);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.375), new THREE.MeshBasicMaterial({ map: tex }));
    sp.position.set(Math.sin(a) * 4.55, 1.6, -3.4 + Math.cos(a) * 4.55); sp.lookAt(0, 1.6, -3.4); stanza.add(sp);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.5, 0.05), mat(0x2fbf71)); cornice.position.copy(sp.position); cornice.quaternion.copy(sp.quaternion); cornice.translateZ(-0.03); stanza.add(cornice);
    const s = { mesh: sp, g, tex, W: 320, H: 440, i, tipo: MATTE[i % MATTE.length] };
    specchi.push(s);
    disegnaFaccia(s, s.tipo);
    ctx.oggettoVivo(sp, () => {
      if (fasi.fase !== 'calmo') { s.tipo = MATTE[(MATTE.indexOf(s.tipo) + 1) % MATTE.length]; disegnaFaccia(s, s.tipo); sfx.glitch(); aibi.dici('H3 h3... qu3llo s0no io?', 2); }
      else { sfx.cuore(); aibi.dici('Che bel ritratto! Sembra un cagnolino vero.', 3); }
    }, 0.85);
  }
  function specchiNormali(normali) { specchi.forEach((s) => disegnaFaccia(s, normali ? 'ritratto' : s.tipo)); }
  // indizio: la foto del laboratorio su un tavolino
  const tavolino = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 20), mat(0xffffff)); tavolino.position.set(3.0, 0.35, -5.4); stanza.add(tavolino);
  // arredi: la toletta (l'indizio, la foto, è nel cassetto), cuccia, cesto dei giochi, cappelli...
  ctx.arreda([
    { tipo: 'cassettiera', x: -3.6, z: -2.4, indizio: true },
    { tipo: 'cuscino', x: 3.4, z: -3.0 },
    { tipo: 'cassa', x: -3.0, z: -5.8, colore: 0xf3d36a },
    { tipo: 'regalo', x: 2.2, z: -6.9, colore: 0x8b5cf6 },
    { tipo: 'attaccapanni', x: 3.6, z: -1.4 },
    { tipo: 'pianta', x: -3.4, z: -0.8 },
    { tipo: 'pianta', x: -1.4, z: -7.4, colore: 0x8b5cf6 },
    { tipo: 'pouf', x: 2.6, z: -0.5, colore: 0xf3b6d0 },
    { tipo: 'libri', x: -2.3, z: -6.9 },
    { tipo: 'giocattolo', x: 2.4, z: -4.3, colore: 0x2fbf71 },
    { tipo: 'tappeto', x: 0, z: -3.2, r: 1.2, colore: 0xffe8f0 },
  ]);

  // ---------- AIBI ----------
  const aibi = creaRobot('aibi', { altezza: 1.3 });
  ctx.collega(aibi);
  aibi.gruppo.position.copy(POS_BOSS); stanza.add(aibi.gruppo);
  // raggio della telecamera (si vede quando AIBI "guarda")
  const raggio = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  raggio.visible = false; stanza.add(raggio);

  // ---------- la mensola con le maschere ----------
  const mensola = new THREE.Group(); stanza.add(mensola);
  const asse = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.3), mat(0xb98a5e)); asse.position.set(0, 0.8, MENSOLA_Z); mensola.add(asse);
  for (const x of [-1.1, 1.1]) { const gamba = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), mat(0xb98a5e)); gamba.position.set(x, 0.4, MENSOLA_Z); mensola.add(gamba); }
  const maschere = [];
  function preparaMaschere(quante) {
    maschere.forEach((m) => mensola.remove(m)); maschere.length = 0;
    const lista = EMOZIONI.slice(0, quante);
    mescola(lista).forEach((em, i, a) => {
      const m = maschera(em);
      m.position.set((i - (a.length - 1) / 2) * 0.42, 1.06, MENSOLA_Z); m.rotation.x = -0.25;
      m.userData.casa = m.position.clone();
      m.userData.clic = () => mostra(m);
      m.userData.sopra = (s) => m.scale.setScalar(s ? 1.08 : 1);
      mensola.add(m); maschere.push(m); ctx.segnala(m, 0.3);
    });
  }
  function preparaSfide() {
    const liv = ctx.livello('aibi');
    const quante = EMOZIONI.length; // tutte le maschere sulla mensola: ogni faccia che AIBI fa è tra quelle disponibili
    preparaMaschere(quante);
    const ammesse = EMOZIONI.slice(0, quante).map((e) => e.id);
    const nSituazioni = liv >= 3 ? 3 : liv >= 2 ? 2 : 1;
    const nSfide = liv >= 2 ? 5 : 4;
    const facce = pescaNuovi('torre-aibi-facce', EMOZIONI.filter((e) => ammesse.includes(e.id)), nSfide - nSituazioni, (e) => e.id).map((e) => ({ tipo: 'faccia', emozione: e.id }));
    const sit = pescaNuovi('torre-aibi-sit', SITUAZIONI.filter((s) => ammesse.includes(s.emozione)), nSituazioni, (s) => s.id).map((s) => ({ tipo: 'situazione', emozione: s.emozione, testo: s.testo }));
    sfide = [...facce, ...sit];
  }
  let tSfida = 0;
  function proponi() {
    const s = sfide[round]; tSfida = performance.now();
    aibi.setTilt(0);
    if (s.tipo === 'faccia') {
      aibi.espressione(s.emozione);
      // dal livello 3 la faccia si vede solo per qualche secondo: bisogna ricordarla
      if (ctx.livello('aibi') >= 3) setTimeout(() => { if (sfide[round] === s && !inScansione) aibi.espressione('normal'); }, 3500);
      aibi.dici(round === 0 ? 'Mi... mi sento così. Mostratemi la stessa faccia!' : 'E ora? Come mi sento?', 3.5);
    } else {
      aibi.espressione('normal'); // faccia neutra: l'emozione va capita dalla storia
      aibi.dici(s.testo + ' Come mi sento?', 5);
    }
  }
  async function mostra(m) {
    if (fasi.fase !== 'emozioni' || inScansione) return;
    inScansione = true; sfx.clic();
    // la maschera si mette davanti alla faccia di chi gioca
    const da = m.position.clone(), davanti = mensola.worldToLocal(ctx.davantiAgliOcchi(0.45));
    await animate(0.5, (t) => { m.position.lerpVectors(da, davanti, t); m.rotation.x = -0.25 * (1 - t); m.lookAt(mensola.worldToLocal(aibi.gruppo.getWorldPosition(new THREE.Vector3()).setY(1.3))); });
    // AIBI la guarda con la telecamera
    const occhio = v3(0, aibi.altezza * 0.85, POS_BOSS.z);
    const bersaglio = stanza.worldToLocal(m.getWorldPosition(new THREE.Vector3()));
    raggio.position.copy(occhio).lerp(bersaglio, 0.5);
    raggio.scale.set(1, occhio.distanceTo(bersaglio) / 2.4, 1);
    raggio.lookAt(stanza.localToWorld(bersaglio.clone())); raggio.rotateX(-Math.PI / 2);
    raggio.visible = true; aibi.espressione('focus'); sfx.ronzio();
    await wait(1.2);
    raggio.visible = false;
    const s = sfide[round];
    ctx.misura('emozione', { esito: m.userData.em === s.emozione ? 'giusto' : 'sbagliato', rt: Math.round(performance.now() - tSfida), tipo: s.tipo, attesa: s.emozione, scelta: m.userData.em });
    if (m.userData.em === s.emozione) {
      sfx.giusto(); round++; ctx.giusto();
      aibi.espressione('happy', 2); aibi.dici(T.giusto[(round - 1) % T.giusto.length], 2.2);
      ctx.scritta('✓ ' + round + '/' + sfide.length, v3(0, 2.2, POS_BOSS.z), COLORI.verde);
      await aibi.contento();
    } else {
      errori++; ctx.errore(); aibi.scossa(); aibi.dici(scegli(T.sbagliato), 2.2);
      await wait(1.2);
    }
    await animate(0.4, (t) => m.position.lerpVectors(davanti, m.userData.casa, t));
    m.rotation.set(-0.25, 0, 0);
    inScansione = false;
    if (round >= sfide.length) return faseMemoria();
    proponi();
  }
  aibi.gruppo.userData.clic = () => {
    if (fasi.fase === 'emozioni') { aibi.dici('Non toccatemi... fatemi VEDERE: usate le maschere!', 2.5); }
    else if (fasi.fase === 'calmo') aibi.accarezzato();
  };

  // ---------- fase B: la memoria ----------
  const quiz = new THREE.Group(); quiz.position.set(0, 0, -1.9); stanza.add(quiz);
  const frammenti = new THREE.Group(); stanza.add(frammenti);
  function faseMemoria() {
    fasi.vai('memoria');
    mensola.visible = false;
    aibi.setTilt(0.3);
    aibi.dici(T.faseMemoria, 4.5);
    domande = pescaNuovi('torre-aibi-domande', DOMANDE, 3, (d) => d.id);
    nDomanda = 0;
    setTimeout(domanda, 1800);
  }
  function domanda() {
    quiz.clear();
    const d = domande[nDomanda];
    const p = pannello({ titolo: `Ricordo ${nDomanda + 1} di 3`, testo: d.d, larghezza: 1.2, colore: COLORI.verde, dim: 0.85 });
    p.position.y = 1.75; quiz.add(p);
    mescola(d.r.map((t, i) => ({ t, giusta: i === 0 }))).forEach((r, i) => {
      const b = pulsante(r.t, () => risposta(r, b), { larghezza: 1.1, colore: [COLORI.viola, COLORI.blu, COLORI.arancio][i], W: 1024, dim: 0.95 });
      b.userData.giusta = r.giusta;
      b.position.y = 1.75 - p.userData.altezza / 2 - 0.12 - i * 0.2; quiz.add(b);
    });
    ctx.registra(quiz);
  }
  async function risposta(r, b) {
    if (b.userData.disattivo || fasi.fase !== 'memoria') return;
    ctx.misura('memoria', { esito: r.giusta ? 'giusto' : 'sbagliato', domanda: domande[nDomanda].id });
    if (!r.giusta) { errori++; ctx.errore(); sfx.sbagliato(); b.userData.attivo(false); aibi.dici('Mmm... non mi sembra giusto.', 2); return; }
    sfx.giusto(); ctx.giusto();
    quiz.children.forEach((x) => x.userData.attivo && x.userData.attivo(false));
    // un frammento di memoria vola dentro AIBI
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0x7dffb0, emissive: 0x2fbf71, emissiveIntensity: 1 }));
    frammenti.add(f);
    const da = v3(0, 1.4, -1.9), a = v3(0, aibi.altezza * 0.8, POS_BOSS.z);
    await animate(0.9, (t) => { f.position.lerpVectors(da, a, t); f.position.y += Math.sin(t * Math.PI) * 0.6; f.rotation.y = t * 6; });
    frammenti.remove(f);
    aibi.espressione('happy', 1.5); aibi.setTilt(0.3 * (1 - (nDomanda + 1) / 3));
    nDomanda++;
    if (nDomanda >= 3) { quiz.clear(); return guarito(); }
    domanda();
  }

  // ---------- fine ----------
  const ped = piedistallo('#2fbf71'); ped.position.set(0.75, 0, -2.0); ped.visible = false; stanza.add(ped);
  const scint = scintilla('#2fbf71'); scint.position.set(0.75, 1.45, -2.0); scint.userData.y0 = 1.45; scint.visible = false; stanza.add(scint);
  async function guarito() {
    fasi.vai('guarendo'); aibi.setTilt(0); sfx.vittoria(); aibi.espressione('love', 3);
    specchiNormali(true);
    const da = aibi.gruppo.position.clone();
    ped.visible = true; ped.scale.y = 0.01;
    await Promise.all([aibi.cresci(0.13, 2.0), animate(2.0, (p) => { ped.scale.y = p; aibi.gruppo.position.set(da.x + (0.75 - da.x) * p, p * ped.userData.altezza, da.z + (-2.0 - da.z) * p); })]);
    calmo();
    aibi.dici(T.guarito, 5); sfx.scintilla();
    ctx.fine(errori <= 2 ? 3 : errori <= 5 ? 2 : 1);
  }
  function calmo() {
    fasi.vai('calmo');
    mensola.visible = false; quiz.clear();
    ped.visible = true; ped.scale.y = 1; scint.visible = true;
    aibi.setTilt(0); aibi.setAltezza(0.13);
    aibi.gruppo.position.set(0.75, ped.userData.altezza, -2.0); aibi.gruppo.rotation.set(0, -0.3, 0);
    specchiNormali(true);
    ctx.registra(aibi.gruppo);
  }

  return {
    strumento: () => mensola,
    nome: 'aibi',
    entra() {
      if (ctx.superato) { calmo(); return; }
      errori = 0; round = 0; inScansione = false;
      ped.visible = false; scint.visible = false; mensola.visible = true; quiz.clear();
      aibi.setAltezza(1.3); aibi.gruppo.position.copy(POS_BOSS); aibi.gruppo.rotation.set(0, 0, 0);
      aibi.setTilt(1);
      preparaSfide(); specchiNormali(false);
      ctx.registra(mensola); ctx.registra(aibi.gruppo);
      fasi.vai('arrivo');
    },
    async inizia() {
      if (ctx.superato) { await ctx.posiziona(0, -1.0, 0, { pitchPC: -0.3 }); return; }
      await ctx.posiziona(0, -0.6, 0, { pitchPC: -0.15 });
      aibi.dici(T.arrivo[0], 3.5);
      setTimeout(() => { if (fasi.fase === 'arrivo') { fasi.vai('emozioni'); proponi(); } }, 3500);
    },
    rigioca() { ctx.superato = false; this.entra(); this.inizia(); },
    boss: aibi,
    aiuto() { return fasi.fase === 'memoria' ? fasi.aiuto(T.aiutiMemoria) : fasi.aiuto(T.aiuti); },
    update(dt, now) {
      aibi.update(dt, now);
      if (scint.visible) scint.userData.anima(dt, now);
      if (fasi.fase === 'calmo' && toccatoConMano(aibi.testa, ctx.mani(), 0.1)) aibi.accarezzato();
    },
    prova: { fasi, sfide: () => sfide, maschere, mostra, quiz, round: () => round, inizia: () => { fasi.vai('emozioni'); proponi(); } },
  };
}
