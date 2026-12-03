// LA TORRE DEI ROBOT – avvio, ascensore, storia, modalità (PC, VR, realtà mista) ed evento.
import * as THREE from 'three';
import { updateTweens, updateEffects, wait, animate, confetti } from '../esterni.js';
import { Torre, CENTRO, RAGGIO } from './torre.js';
import { Comandi } from '../motore/comandi.js';
import { pannello, pulsante, scrittaVolante, COLORI } from '../motore/ui3d.js';
import { sblocca, sfx } from '../motore/suoni.js';
import { leggi, scrivi, nuovaPartita, cancellaTutto, superato, livello, vinto, haModulo, prendiModulo, haIndizio, prendiIndizio } from '../motore/salvataggio.js';
import { nuovaSessione, misura, impostazioni } from '../motore/registro.js';
import { arreda } from './arredi.js';
import { Regia } from './regia.js';
import { Trasmissione } from '../motore/trasmissione.js';
import { Filmato } from './filmato.js';
import { preparaOperatore } from './operatore.js';
import { RobotLaboratorio } from '../robot/laboratorio.js';
import { INTRO, PIANI, TETTO, SOTTOTITOLI_PIANO, NARRAZIONE, MODULI as MODULI_PREMIO, INDIZI, DIARIO } from './testi.js';
import * as pianoEmo from './piani/emo.js';
import * as pianoLoona from './piani/loona.js';
import * as pianoAibi from './piani/aibi.js';
import * as pianoTintan from './piani/tintan.js';
import * as pianoTetto from './piani/tetto.js';

// niente voce sintetica, da nessuna parte (i robot del laboratorio la userebbero)
try { window.speechSynthesis.speak = () => {}; } catch { /* niente */ }

// ---------- motore ----------
// preserveDrawingBuffer: serve alla trasmissione per lo spettatore (si cattura la tela dopo il disegno)
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);
const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 600);
const rig = new THREE.Group(); rig.add(camera); camera.position.set(0, 1.6, 0); scena.add(rig);

const NOMI_PIANI = ['Piano terra', ...PIANI.map((p) => `${p.numero} · ${p.nome}`), `${TETTO.numero} · ${TETTO.nome}`];
const torre = new Torre(scena, PIANI.length + 2);
const comandi = new Comandi({ renderer, camera, rig, scena });
comandi.terreni.push(...torre.piani.map((p) => p.pavimento));
// sul PC si resta dentro la stanza
comandi.limita = (pos) => {
  const d = new THREE.Vector2(pos.x - CENTRO.x, pos.z - CENTRO.z);
  if (d.length() > RAGGIO - 0.5) { d.setLength(RAGGIO - 0.5); pos.x = CENTRO.x + d.x; pos.z = CENTRO.z + d.y; }
};
const regia = new Regia({ scena, camera, comandi, renderer });
// trasmissione a spettatore.html (si attiva dal menu: "📺 Spettatore")
const trasmissione = new Trasmissione({ renderer, scena, camera });
// (usati dai piani mentre si costruiscono)
const segnalati = [], indizi = [], scritte = [], arrediPiani = [];
const geoSegnale = new THREE.TorusGeometry(0.07, 0.015, 6, 20);
let erroriDiFila = 0;
const dom = (id) => document.getElementById(id);
let evento = false, inGioco = false, pianoAttuale = 0, inViaggio = false;

// ---------- sottotitoli (PC) e "radio" di Galaxine (anche nel visore) ----------
let timerSott = 0;
function sottotitolo(nome, testo) {
  const el = dom('sottotitoli'); el.innerHTML = '';
  const b = document.createElement('b'); b.textContent = nome + ': ';
  el.append(b, document.createTextNode(testo)); el.hidden = false;
  trasmissione.invia({ sottotitolo: nome + ': ' + testo });
  timerSott = Math.max(3, testo.length * 0.07);
}
const collega = (r) => { r.alParlare = sottotitolo; return r; };
const radioPannello = new THREE.Group(); scena.add(radioPannello);
let timerRadio = 0;
function radio(testo) {
  radioPannello.clear();
  // sul PC basta il sottotitolo; nel visore il messaggio compare davanti, un po' a sinistra, e resta fermo nel mondo
  if (comandi.modalita !== 'pc') {
    const p = pannello({ titolo: '📻 Galaxine', testo, larghezza: 0.75, colore: '#0f9b8e', dim: 0.85 });
    const q = camera.getWorldQuaternion(new THREE.Quaternion());
    const avanti = new THREE.Vector3(0, 0, -1).applyQuaternion(q); avanti.y = 0; avanti.normalize();
    const sinistra = new THREE.Vector3(avanti.z, 0, -avanti.x);
    const occhi = camera.getWorldPosition(new THREE.Vector3());
    p.position.copy(occhi).addScaledVector(avanti, 1.2).addScaledVector(sinistra, 0.55); p.position.y = occhi.y - 0.1;
    p.lookAt(occhi.x, p.position.y, occhi.z);
    radioPannello.add(p);
  }
  timerRadio = Math.max(6, testo.length * 0.09);
  sottotitolo('📻 Galaxine', testo);
  sfx.clic();
}

// ---------- personaggi del laboratorio ----------
const personaggi = {
  // (gli effetti di Binot e Galaxine, come gli sbuffi d'aria, stanno nell'atrio: così salgono con la torre)
  binot: collega(new RobotLaboratorio('binot', { scena: torre.piani[0].arredi, camera, altezza: 0.95 })),
  galaxine: collega(new RobotLaboratorio('galaxine', { scena: torre.piani[0].arredi, camera, altezza: 0.95 })),
  fred: collega(new RobotLaboratorio('fred', { scena, camera, altezza: 1.0 })),
  tintan: collega(new RobotLaboratorio('tintan', { scena, camera, altezza: 1.15 })),
};

// ---------- piano terra (atrio) ----------
const atrio = torre.piani[0].arredi;
function preparaAtrio() {
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), new THREE.MeshStandardMaterial({ color: 0xe8eefc, roughness: 0.7 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); atrio.add(pav);
  const insegna = pannello({ titolo: 'La torre dei robot', testo: 'Laboratorio di robotica · 5 piani', larghezza: 3.2, colore: COLORI.viola, dim: 1.2 });
  insegna.position.set(0, 3.2, -7.9); atrio.add(insegna);
  // la bacheca con i piani
  const bacheca = pannello({ titolo: 'Piani', testo: PIANI.map((p) => `${p.numero}. ${p.nome}`).join('\n') + `\n${TETTO.numero}. ${TETTO.nome}`, larghezza: 1.1, colore: COLORI.blu, dim: 0.85 });
  bacheca.position.set(-2.9, 1.7, -5.6); bacheca.lookAt(0, 1.7, -1); atrio.add(bacheca);
  const banco = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  banco.position.set(0, 0.475, -4.4); banco.castShadow = true; atrio.add(banco);
  for (const [x, z] of [[-3.6, -1.2], [3.6, -1.2], [3.2, -6.4]]) {
    const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0xff9a3d })); vaso.position.set(x, 0.25, z);
    const pianta = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({ color: 0x5fb35f, flatShading: true })); pianta.position.set(x, 0.85, z);
    atrio.add(vaso, pianta);
  }
  // oggetti vivi dell'atrio: il campanello sul banco (Binot arriva di corsa) e la bacheca dei piani
  const campanello = new THREE.Group(); campanello.position.set(0.5, 0.95, -4.3); atrio.add(campanello);
  campanello.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.8, roughness: 0.2 })));
  setTimeout(() => oggettoVivo(campanello, () => { sfx.scintilla(); personaggi.binot.fai('aiuta', 'Din din! Eccomi! Serve aiuto? L’ascensore è dietro di voi.'); }, 0.25));
  setTimeout(() => oggettoVivo(bacheca, () => personaggi.galaxine.dici('Ogni piano custodisce una capacità dei robot. Si sale in ordine: l’ascensore ha energia per un piano alla volta.', 6), 0.5));
  // l'indizio del piano terra: un disegno strappato, vicino alla pianta in fondo
  // arredi dell'atrio; l'indizio (il disegno strappato) è nella cassetta delle lettere
  setTimeout(() => arredaPiano(0, [
    { tipo: 'tappeto', x: 0, z: -2.6, r: 1.5, colore: 0xffe3b0 },
    { tipo: 'posta', x: -3.3, z: -3.0, indizio: true },
    { tipo: 'divano', x: 3.4, z: -3.5 },
    { tipo: 'lampada', x: 3.85, z: -2.2 },
    { tipo: 'pouf', x: 2.6, z: -1.0, colore: 0xff5fa8 },
    { tipo: 'acqua', x: -2.2, z: -6.6 },
    { tipo: 'scatoloni', x: -3.4, z: -4.6 },
    { tipo: 'scatola', x: 2.0, z: -6.9 },
    { tipo: 'regalo', x: -1.2, z: -6.9 },
    { tipo: 'giocattolo', x: -1.0, z: -1.0 },
    { tipo: 'libri', x: 2.9, z: -4.7 },
  ]));
  const { binot, galaxine } = personaggi;
  atrio.add(binot.gruppo, galaxine.gruppo);
  binot.gruppo.position.set(-1.25, 0, -2.4); galaxine.gruppo.position.set(1.25, 0, -2.4);
  for (const r of [binot, galaxine]) {
    r.pronto.then(() => r.guarda(new THREE.Vector3(0, 0, 0)));
    r.gruppo.userData.clic = () => r.robot && r.fai(r.azioni[Math.floor(Math.random() * r.azioni.length)]);
    comandi.registra(r.gruppo);
  }
}
preparaAtrio();
let turnoIntro = 0;
async function intro() {
  const t = ++turnoIntro;
  await Promise.all([personaggi.binot.pronto, personaggi.galaxine.pronto]);
  for (const [chi, testo] of INTRO) {
    if (t !== turnoIntro || pianoAttuale !== 0) return;
    personaggi[chi].dici(testo, Math.max(4, testo.length * 0.075));
    await wait(Math.max(4, testo.length * 0.075));
  }
}

// ---------- i piani ----------
const MODULI = [null, pianoEmo, pianoLoona, pianoAibi, pianoTintan, pianoTetto];
const piani = [];
for (let k = 1; k < MODULI.length; k++) {
  const id = k <= PIANI.length ? PIANI[k - 1].id : 'tetto';
  const ctx = {
    id, stanza: torre.piani[k].arredi, scena, camera, comandi, personaggi, collega, radio,
    superato: false,
    livello: (sfida) => livello(sfida),
    stato: () => leggi(),
    registra: (o) => comandi.registra(o),
    mani: () => comandi.mani(),
    sguardoPC: (p) => { if (comandi.modalita === 'pc') { comandi.pitch = p; comandi.applicaSguardo(); } },
    scritta: (testo, posLocale, colore) => { const p = torre.piani[k].arredi.localToWorld(posLocale.clone()); scritte.push(scrittaVolante(scena, testo, p, colore)); },
    // punto davanti agli occhi (per mostrare le maschere ad AIBI)
    davantiAgliOcchi: (d = 0.45) => { const p = new THREE.Vector3(0, 0, -d).applyMatrix4(camera.matrixWorld); return p; },
    // dove tiene la palla chi gioca: la mano destra nel visore, davanti a destra sul PC (nello spazio di "rispetto")
    posizioneMano: (rispetto) => {
      const m = comandi.mani();
      const p = m.length ? m[m.length - 1].clone() : new THREE.Vector3(0.25, -0.25, -0.55).applyMatrix4(camera.matrixWorld);
      return rispetto.worldToLocal(p);
    },
    fine: (stelle) => pianoSuperato(k, id, stelle),
    // porta chi gioca nel posto giusto per la fase (coordinate della stanza), con dissolvenza
    posiziona: (x, z, yaw = 0, opz = {}) => regia.posiziona(new THREE.Vector3(x, 0, z), yaw, opz),
    // registra una prova per l'area operatore
    misura: (prova, valori) => misura(id, prova, { livello: livello(id), ...valori }),
    // cambia la luce del piano (es. la sala dei server si accende quando Tintan diventa amico)
    luce: (v) => { torre.emi.intensity = v; torre.sole.intensity = v * 0.8; },
    // un errore: dopo alcuni errori di fila, se l'operatore lo vuole, Galaxine aiuta da sola
    errore: () => contaErrore(k),
    giusto: () => (erroriDiFila = 0),
    // posto fisso: durante le carte non ci si sposta per sbaglio (la consolle resta sotto la mano e la vista sulla griglia)
    fermo: (v) => { comandi.teletrasporto = !v && comandi.modalita !== 'ar'; comandi.camminata = null; },
    haModulo,
    segnala: (obj, h = 0.4) => segnala(obj, h),
    oggettoVivo: (obj, reazione, h) => oggettoVivo(obj, reazione, h),
    indizio: (x, y, z) => mettiIndizio(k, torre.piani[k].arredi, x, y, z),
    // riempie la stanza di arredi; il contenitore con indizio:true nasconde l'indizio del piano
    arreda: (lista) => arredaPiano(k, lista),
  };
  piani[k] = { ctx, gioco: MODULI[k].crea(ctx), id };
}
const filmato = new Filmato({ renderer, scena, camera, torre, personaggi, piani, comandi });

// ---------- arredi delle stanze (js/torre/arredi.js) ----------
function arredaPiano(k, lista) {
  const stanza = torre.piani[k].arredi;
  arrediPiani[k] = arreda(stanza, lista, {
    vivo: (obj, reazione, h) => oggettoVivo(obj, reazione, h),
    indizio: (x, y, z) => mettiIndizio(k, stanza, x, y, z, true),
    sfx,
    scritta: (testo, pos) => scritte.push(scrittaVolante(scena, testo, pos, COLORI.viola)),
    coriandoli: (pos, genitore) => confetti(genitore, pos, 40, 0.5),
    // il robot del piano (o Binot e Galaxine nell'atrio) si gira a guardare cosa avete trovato
    guarda: (p) => {
      const chi = k === 0 ? [personaggi.binot, personaggi.galaxine] : [piani[k]?.gioco?.boss, k === PIANI.length ? personaggi.tintan : null];
      chi.forEach((r) => r && r.guarda && r.guarda(p));
    },
    dici: (testo) => sottotitolo('🔊', testo),
  });
}
// ---------- oggetti vivi, Sonar di EMO, indizi della trama ----------
// oggetto vivo: si tocca e reagisce (rimbalzo, suono, e quello che il piano decide)
function oggettoVivo(obj, reazione, h = 0.4) {
  obj.userData.clic = () => {
    const s0 = obj.scale.clone();
    animate(0.35, (t) => obj.scale.copy(s0).multiplyScalar(1 + Math.sin(t * Math.PI) * 0.15)).then(() => obj.scale.copy(s0));
    sfx.clic(); comandi.ultimoInput = performance.now();
    reazione && reazione();
  };
  obj.userData.sopra = (on) => obj.traverse((m) => m.material && m.material.emissive && m.material.emissive.setHex(on ? 0x333344 : 0x000000));
  comandi.registra(obj);
  segnala(obj, h);
  return obj;
}
// con il Sonar di EMO, sopra le cose che si possono toccare compare un segnale che pulsa
function segnala(obj, h) {
  const m = new THREE.Mesh(geoSegnale, new THREE.MeshBasicMaterial({ color: 0xb79bff, transparent: true, opacity: 0.9, depthWrite: false }));
  m.userData.ignora = true; m.visible = false; m.position.y = h; m.userData.h = h;
  obj.add(m); segnalati.push(m);
}
function mettiIndizio(k, stanza, x, y, z, nascosto = false) {
  const def = INDIZI.find((i) => i.piano === k);
  if (!def) return null;
  const g = new THREE.Group(); g.position.set(x, y, z); stanza.add(g);
  const foglio = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe08a, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  foglio.rotation.set(-0.3, 0.4, 0.1); g.add(foglio);
  const luccichio = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23f })); luccichio.position.set(0.1, 0.16, 0); g.add(luccichio);
  g.userData.anima = (now) => { foglio.position.y = Math.sin(now * 1.5) * 0.03; luccichio.visible = Math.sin(now * 4) > 0; };
  g.userData.clic = () => {
    if (!g.visible) return;
    prendiIndizio(def.id); sfx.scintilla();
    misura(PIANI[k - 1]?.id || 'atrio', 'indizio', { esito: 'trovato', indizio: def.id });
    const n = leggi().indizi.length;
    const extra = n === 1 ? ' Chissà cosa succede se li trovo tutti...' : n === INDIZI.length ? ' Li avete trovati tutti! Sul tetto vi aspetta una sorpresa...' : '';
    radio(`📜 ${def.titolo} (${n} di ${INDIZI.length}). ${def.testo}${extra}`);
    g.visible = false; aggiornaBraccialetto();
  };
  g.userData.nascosto = nascosto;
  g.userData.daPrendere = () => !haIndizio(def.id);
  g.visible = !haIndizio(def.id) && !nascosto;
  comandi.registra(g); segnala(g, 0.3);
  indizi.push(g);
  return g;
}
// errori di fila → aiuto automatico (se l'operatore lo ha attivato)
function contaErrore(k) {
  erroriDiFila++;
  const imp = impostazioni();
  if (imp.aiutiAutomatici && erroriDiFila >= imp.erroriPrimaDellAiuto) {
    erroriDiFila = 0;
    const g = piani[k]; if (g) { radio(g.gioco.aiuto()); misura(g.id, 'aiuto', { esito: 'aiuto', automatico: true }); }
  }
}

function pianoAperto(k) {
  if (evento || k === 0) return true;
  if (k === MODULI.length - 1) return superato('tintan');
  return k === 1 || superato(PIANI[k - 2].id);
}
function pianoSuperato(k, id, stelle) {
  if (id !== 'tetto') {
    const nuovo = !superato(id);
    vinto(id, stelle, [id]);
    misura(id, 'piano', { esito: 'ok', stelle });
    sfx.scintilla();
    torre.illumina(k, 'acceso');
    const prossimo = NOMI_PIANI[k + 1];
    // il premio: un modulo-potenziamento che vola da chi è guarito fino al braccialetto
    const premio = Object.entries(MODULI_PREMIO).find(([, m]) => m.da === id);
    setTimeout(() => {
      if (premio && !haModulo(premio[0])) {
        prendiModulo(premio[0]); aggiornaBraccialetto();
        regia.cartello('Nuovo modulo: ' + premio[1].nome, premio[1].testo);
        sfx.vittoria();
      }
    }, 4000);
    setTimeout(() => radio(`${'⭐'.repeat(stelle)} Bravissimi! ${nuovo ? 'L’ascensore ha energia per un piano in più. ' : ''}Prossimo piano: ${prossimo}.`), 8500);
  }
  aggiornaPulsantiera();
}

// ---------- ascensore ----------
// pulsantiera nella cabina: un pulsante per piano (il tetto in alto), poi "Chiedi a Galaxine"
const NOMI_CORTI = ['Terra', ...PIANI.map((p) => p.nome.replace(/^(La |Il )/, '')), 'Tetto'];
const pulsanti = new THREE.Group(); torre.pulsantiera.add(pulsanti);
function aggiornaPulsantiera() {
  pulsanti.clear();
  NOMI_CORTI.forEach((nome, k) => {
    const aperto = pianoAperto(k), qui = k === pianoAttuale;
    const fatto = k > 0 && k <= PIANI.length && superato(PIANI[k - 1].id);
    const etichetta = `${k === 0 ? 'T' : k}  ${nome}${fatto ? ' ✓' : ''}${aperto ? '' : ' 🔒'}`;
    const b = pulsante(etichetta, () => vaiAlPiano(k),
      { larghezza: 0.36, colore: qui ? COLORI.verde : PIANI[k - 1]?.colore || (k ? COLORI.giallo : COLORI.blu), W: 760, dim: 1.05, chiaro: !aperto });
    b.position.set(0, 1.12 + k * 0.088, 0.005); // il tetto in alto, il piano terra in basso
    if (!aperto) b.material.opacity = 0.6;
    pulsanti.add(b);
  });
  const aiuto = pulsante('💡 Chiedi a Galaxine', chiediAiuto, { larghezza: 0.36, colore: '#0f9b8e', W: 760, dim: 1.05 });
  aiuto.position.set(0, 1.0, 0.005); pulsanti.add(aiuto);
  const g = piani[pianoAttuale];
  if (g && g.ctx.superato && g.gioco.rigioca) {
    const r = pulsante('↻ Rigioca il piano', () => { g.gioco.rigioca(); aggiornaPulsantiera(); }, { larghezza: 0.36, colore: COLORI.viola, W: 760, dim: 1.05, chiaro: true });
    r.position.set(0, 0.9, 0.005); pulsanti.add(r);
  }
  comandi.registra(torre.pulsantiera);
  torre.lucePedana.color.set(pianoAperto(pianoAttuale + 1) && pianoAttuale < NOMI_PIANI.length - 1 ? 0x7dffb0 : 0x7df9ff);
  aggiornaBarraPiani();
}
// sul PC i piani sono anche nella barra in alto: si possono scegliere da qualunque punto della stanza
function aggiornaBarraPiani() {
  const el = dom('piani'); if (!el) return;
  el.innerHTML = '';
  NOMI_CORTI.forEach((nome, k) => {
    const b = document.createElement('button');
    b.className = 'piano' + (k === pianoAttuale ? ' qui' : '') + (pianoAperto(k) ? '' : ' chiuso');
    b.textContent = (k === 0 ? 'T' : k) + ' ' + nome; b.title = NOMI_PIANI[k];
    b.onclick = () => vaiAlPiano(k);
    el.prepend(b);
  });
}
function chiediAiuto() {
  const g = piani[pianoAttuale];
  if (!g) return radio(pianoAttuale === 0 ? 'Toccate il piano 1 sulla pulsantiera dell’ascensore, alla vostra destra. Per camminare usate la levetta sinistra (sul PC: clic sul pavimento).' : '');
  misura(g.id, 'aiuto', { esito: 'aiuto' });
  radio(g.gioco.aiuto());
}
async function vaiAlPiano(k) {
  if (inViaggio || k === pianoAttuale) return;
  if (!pianoAperto(k)) {
    sfx.sbagliato();
    radio(k === MODULI.length - 1 ? 'Il tetto si apre quando Tintan torna buono.' : `L’ascensore non ha ancora energia: prima bisogna aiutare il robot del piano ${k - 1}!`);
    return;
  }
  inViaggio = true;
  const vecchio = piani[pianoAttuale];
  if (vecchio && vecchio.gioco.esci) vecchio.gioco.esci();
  comandi.suTerreno = null; comandi.teletrasporto = false;
  // si rientra in cabina (dissolvenza), le porte si chiudono, si sale, le porte si aprono sul piano nuovo
  await regia.posiziona(new THREE.Vector3(0, 0, 0), 0, { pitchPC: -0.1 });
  regia.posto = null;
  sfx.porta(); await torre.porte(false);
  const ar = comandi.modalita === 'ar';
  if (ar) for (const p of torre.piani) p.arredi.visible = false;
  const su = k > pianoAttuale;
  torre.display(NOMI_CORTI[k].toUpperCase(), su ? '▲' : '▼');
  sfx.ascensore(Math.min(6, 2.4 * Math.abs(k - pianoAttuale)));
  // durante il viaggio il piano di arrivo si prepara (così all'apertura delle porte il boss è già lì)
  const g = piani[k];
  if (g) { g.ctx.superato = g.id !== 'tetto' && superato(g.id); }
  await torre.vaiAlPiano(k);
  pianoAttuale = k;
  torre.display((k === 0 ? 'T' : k) + ' · ' + NOMI_CORTI[k].toUpperCase());
  if (ar) torre.piani.forEach((p, i) => (p.arredi.visible = i === k));
  entraNelPiano();
  sfx.scintilla();
  await torre.porte(true);
  regia.cartello(NOMI_PIANI[k], SOTTOTITOLI_PIANO[k]);
  comandi.teletrasporto = !ar;
  inViaggio = false;
  // micro-narrazione: cosa è successo al robot + zoom sulla cosa da usare (solo se il piano è ancora da risolvere)
  const n = g && NARRAZIONE[g.id];
  if (n && !g.ctx.superato && g.gioco.strumento && impostazioni().narrazione !== false) {
    await wait(1.2);
    if (pianoAttuale !== k) return;
    radio(n.storia);
    await wait(2.2);
    if (pianoAttuale !== k) return;
    await regia.zoom(g.gioco.strumento(), { titolo: n.titolo, testo: n.strumento, sec: 5 });
    if (pianoAttuale !== k) return;
  }
  if (g) g.gioco.inizia ? g.gioco.inizia() : null;
}
// luce di ogni piano: la sala della musica e quella dei server sono buie
const LUCE = [1.5, 0.35, 1.5, 1.4, 0.45, 1.7];
function entraNelPiano() {
  const g = piani[pianoAttuale];
  torre.emi.intensity = LUCE[pianoAttuale]; torre.sole.intensity = LUCE[pianoAttuale] * 0.8;
  aggiornaPulsantiera();
  dom('piano').textContent = NOMI_PIANI[pianoAttuale];
  trasmissione.invia({ piano: NOMI_PIANI[pianoAttuale] });
  if (!g) return;
  erroriDiFila = 0;
  g.ctx.superato = g.id !== 'tetto' && superato(g.id);
  g.gioco.entra();
  if (g.id === 'tetto') { g.gioco.giaUsato = true; scrivi((s) => { s.finale = true; }); }
}

// ---------- braccialetto: moduli e indizi (sul PC in alto a destra) ----------
// Nel visore è un PANNELLO FERMO NEL MONDO (non attaccato al polso: tremava e si leggeva male).
// Si apre e si chiude col tasto laterale (grip) di un controller; compare davanti, un po' in basso.
const polso = new THREE.Group(); polso.visible = false; scena.add(polso);
function mostraPolso(on = !polso.visible) {
  if (on) {
    aggiornaBraccialetto();
    const occhi = camera.getWorldPosition(new THREE.Vector3());
    const q = camera.getWorldQuaternion(new THREE.Quaternion());
    const avanti = new THREE.Vector3(0, 0, -1).applyQuaternion(q); avanti.y = 0; avanti.normalize();
    polso.position.copy(occhi).addScaledVector(avanti, 0.75); polso.position.y = occhi.y - 0.3;
    polso.lookAt(occhi.x, polso.position.y, occhi.z);
    sfx.clic();
  }
  polso.visible = on;
}
function aggiornaBraccialetto() {
  const s = leggi();
  const el = dom('moduli');
  if (el) {
    el.innerHTML = '';
    for (const [id, m] of Object.entries(MODULI_PREMIO)) {
      const c = document.createElement('span'); c.className = 'modulo' + (s.moduli.includes(id) ? ' preso' : '');
      c.textContent = m.nome; c.title = m.testo; c.style.setProperty('--c', m.colore); el.append(c);
    }
    const i = document.createElement('span'); i.className = 'modulo preso'; i.style.setProperty('--c', '#c9a227');
    i.textContent = `📜 ${s.indizi.length}/${INDIZI.length}`; i.title = 'Indizi della trama trovati'; el.append(i);
  }
  polso.clear();
  const dg = window.__diagnostica;
  const testo = Object.entries(MODULI_PREMIO).map(([id, m]) => (s.moduli.includes(id) ? '● ' : '○ ') + m.nome).join('\n') + `\n📜 Indizi ${s.indizi.length}/${INDIZI.length}` + (dg ? `\n⚙ ${dg.fps} fps · problemi: ${dg.errori.length}` : '');
  const p = pannello({ titolo: 'Braccialetto', testo, larghezza: 0.42, colore: '#8b5cf6', dim: 0.9 });
  p.rotation.x = -0.35; polso.add(p);
  const y0 = -p.userData.altezza / 2 - 0.07;
  const azioni = [
    ['🛗 Ascensore', () => { mostraPolso(false); regia.posiziona(new THREE.Vector3(0, 0, 0), 0); }, COLORI.blu],
    ['💡 Aiuto', () => { mostraPolso(false); chiediAiuto(); }, '#0f9b8e'],
    ['✕ Chiudi', () => mostraPolso(false), COLORI.grigio],
  ];
  azioni.forEach(([t, fn, col], i) => {
    const b = pulsante(t, fn, { larghezza: 0.135, colore: col, dim: 1.0 });
    b.position.set((i - 1) * 0.145, y0, 0.03); b.rotation.x = -0.35; polso.add(b);
  });
  comandi.registra(polso);
}
// tasto laterale (grip) di un controller: apre/chiude il braccialetto
comandi.controller.forEach((c) => c.addEventListener('squeezestart', () => { comandi.ultimoInput = performance.now(); mostraPolso(); }));

// ---------- partita ----------
function ricomincia(tipo) {
  if (tipo !== 'continua') nuovaPartita();
  for (const g of piani) if (g && g.gioco.esci) g.gioco.esci();
  comandi.suTerreno = null;
  torre.vaiSubito(0); pianoAttuale = 0;
  comandi.vaiA(new THREE.Vector3(0, 0, 0), 0);
  // i personaggi tornano al loro posto
  atrio.add(personaggi.binot.gruppo, personaggi.galaxine.gruppo);
  personaggi.binot.gruppo.position.set(-1.25, 0, -2.4); personaggi.galaxine.gruppo.position.set(1.25, 0, -2.4);
  personaggi.fred.gruppo.parent && personaggi.fred.gruppo.parent.remove(personaggi.fred.gruppo);
  // il tetto ricomincia da capo (i piani si preparano quando ci si arriva)
  const t = piani[piani.length - 1];
  if (t.gioco.giaUsato) { t.ctx.stanza.clear(); t.gioco = pianoTetto.crea(t.ctx); }
  // la torre vista da fuori: rossa dove c'è ancora il glitch, accesa dove i robot sono stati aiutati
  torre.piani.forEach((p, k) => torre.illumina(k, k === 0 || (k <= PIANI.length && superato(PIANI[k - 1].id)) ? 'acceso' : 'glitch'));
  indizi.forEach((g) => { const def = INDIZI.find((i) => i.piano === torre.piani.findIndex((p) => p.arredi === g.parent)); g.visible = !(def && haIndizio(def.id)) && !g.userData.nascosto; });
  torre.porte(true, 0.01); torre.display('T · TERRA');
  regia.posto = null;
  entraNelPiano();
  aggiornaBraccialetto();
  nuovaSessione({ modo: evento ? 'evento' : tipo, dispositivo: comandi.modalita });
}
async function avvia(tipo) {
  ricomincia(tipo);
  const imp = impostazioni();
  // il filmato iniziale: per chi comincia (saltabile in qualunque momento)
  if (tipo !== 'continua' && imp.filmato) { await filmato.avvia(); scrivi((s) => { s.filmatoVisto = true; }); }
  if (tipo === 'continua' && Object.keys(leggi().piani).length) radio('Bentornati! L’ascensore vi porta ai piani che avete già liberato.');
  else intro();
}

// ---------- visore: VR e realtà mista ----------
async function entra(tipo) {
  if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
  sblocca();
  const sessione = await navigator.xr.requestSession(tipo, { optionalFeatures: ['local-floor', 'hand-tracking'] });
  comandi.modalita = tipo === 'immersive-ar' ? 'ar' : 'vr';
  // nel visore conta la fluidità più di tutto (sotto i 72 fotogrammi al secondo l'immagine "trema"):
  // niente ombre, rendering più leggero ai bordi della vista (foveazione)
  impostaQualita(false);
  renderer.xr.setFoveation(1);
  await renderer.xr.setSession(sessione);
  preparaModalita();
  sessione.addEventListener('end', () => { comandi.modalita = 'pc'; impostaQualita(true); preparaModalita(); });
}
function impostaQualita(alta) {
  renderer.shadowMap.enabled = alta;
  scena.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => (mt.needsUpdate = true)); });
}
function preparaModalita() {
  const ar = comandi.modalita === 'ar';
  // realtà mista: niente muri, cielo e paesaggio. Restano i robot e le cose del piano, nella stanza vera.
  torre.cielo.visible = !ar; torre.paesaggio.visible = !ar;
  scena.fog = ar ? null : new THREE.Fog(0xdff1ff, 60, 260);
  torre.gruppo.children.forEach((o) => { if (o !== torre.paesaggio && !torre.piani.some((p) => p.gruppo === o)) o.visible = !ar; });
  for (const p of torre.piani) {
    p.muri.visible = !ar;
    p.gruppo.children.forEach((o) => { if (o !== p.arredi && o !== p.muri) o.visible = !ar; });
    p.arredi.visible = !ar || p.k === pianoAttuale;
  }
  comandi.teletrasporto = !ar && !inViaggio;
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
  if (comandi.modalita === 'pc') { camera.position.set(0, 1.6, 0); comandi.yaw = 0; comandi.pitch = -0.12; comandi.applicaSguardo(); }
  aggiornaBarra();
}

// ---------- menu e barra (PC) ----------
function aggiornaBarra() { dom('barra').hidden = !inGioco; }
async function inizia(modo, dove) {
  sblocca();
  evento = modo === 'evento';
  dom('menu').hidden = true; inGioco = true;
  aggiornaBarra();
  if (dove === 'vr') await entra('immersive-vr').catch((e) => console.warn(e));
  if (dove === 'ar') await entra('immersive-ar').catch((e) => console.warn(e));
  avvia(modo === 'continua' ? 'continua' : 'nuova');
}
function mostraMenu() {
  if (renderer.xr.isPresenting) return;
  dom('bContinua').hidden = !leggi().iniziata;
  dom('menu').hidden = false; inGioco = false; aggiornaBarra();
}
let dove = 'pc';
document.querySelectorAll('[data-dove]').forEach((b) => (b.onclick = () => {
  dove = b.dataset.dove;
  document.querySelectorAll('[data-dove]').forEach((x) => x.classList.toggle('scelto', x === b));
}));
dom('bContinua').onclick = () => inizia('continua', dove);
dom('bNuova').onclick = () => inizia('nuova', dove);
dom('bEvento').onclick = () => inizia('evento', dove);
dom('bCancella').onclick = () => { if (confirm('Cancellare tutti i progressi salvati su questo dispositivo?')) { cancellaTutto(); mostraMenu(); } };
dom('bMenu').onclick = mostraMenu;
dom('bAiuto').onclick = chiediAiuto;
dom('bVR').onclick = () => entra('immersive-vr');
dom('bAR').onclick = () => entra('immersive-ar');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { dom('bVR').hidden = !ok; dom('dVR').disabled = !ok; }).catch(() => {});
  navigator.xr.isSessionSupported('immersive-ar').then((ok) => { dom('bAR').hidden = !ok; dom('dAR').disabled = !ok; }).catch(() => {});
}
aggiornaPulsantiera();
preparaOperatore(dom('operatore'), PIANI);
dom('bOperatore').onclick = () => (dom('operatore').hidden = false);
// vista spettatore: codice da scrivere in spettatore.html (sullo schermo del proiettore)
const linkSpettatore = new URL('spettatore.html', location.href).href;
trasmissione.alCambio = (t) => {
  const info = dom('spettInfo'), barra = dom('spettBarra');
  const testi = {
    avvio: 'collegamento in corso…',
    attiva: `Codice <b>${t.codice}</b> · sul proiettore apri <a href="${linkSpettatore}" target="_blank">${linkSpettatore.replace(/^https?:\/\//, '')}</a> · <button id="bSpettFerma">ferma</button>`,
    collegata: `🔴 In onda · codice <b>${t.codice}</b> · <button id="bSpettFerma">ferma</button>`,
    errore: 'Non riesco a collegarmi (serve internet). Riprova tra poco.',
    spenta: '',
  };
  info.innerHTML = testi[t.stato] || '';
  dom('bSpettatore').hidden = t.attiva || t.stato === 'avvio';
  const f = dom('bSpettFerma'); if (f) f.onclick = () => trasmissione.ferma();
  barra.hidden = !t.attiva; barra.textContent = t.stato === 'collegata' ? `🔴 In onda · ${t.codice}` : `📺 ${t.codice}`;
};
dom('bSpettatore').onclick = () => trasmissione.avvia().catch(() => {});
mostraMenu();

// ---------- ciclo ----------
const orologio = new THREE.Clock();
// ---------- entrare in ascensore: si accende la pulsantiera e si sceglie il piano ----------
// Si può tornare in cabina camminando (levetta sinistra nel visore) da qualunque punto della stanza.
comandi.terreni.push(torre.pedana);
let inCabina = true;
const occhi = new THREE.Vector3();
function controllaCabina(now) {
  camera.getWorldPosition(occhi);
  const dentro = Math.hypot(occhi.x, occhi.z) < 0.6;
  torre.alone.material.opacity = dentro && inGioco && !inViaggio ? 0.28 + Math.sin(now * 4) * 0.18 : 0;
  if (inViaggio || !inGioco || filmato.attivo) { inCabina = dentro; return; }
  if (dentro === inCabina) return;
  inCabina = dentro;
  if (dentro) {
    sfx.din();
    torre.display('SCEGLI IL PIANO', '▲▼');
    sottotitolo('🛗 Ascensore', 'Tocca un piano sulla pulsantiera qui a destra.');
    if (comandi.modalita === 'pc') comandi.giraVerso(Math.atan2(-0.56, 0.42)); // sul PC lo sguardo va sulla pulsantiera
  } else torre.display(NOMI_CORTI[pianoAttuale].toUpperCase());
}
// ---------- STABILITÀ: un errore in una parte non deve bloccare tutto il gioco ----------
// Ogni pezzo del ciclo gira "protetto": se si rompe, l'errore viene annotato (area operatore → Diagnostica)
// e il resto continua. Se un pezzo si rompe di continuo, viene messo da parte.
const diagnostica = { errori: [], conteggi: {}, spenti: new Set(), fps: 0 };
function annota(chi, e) {
  const msg = `${chi}: ${(e && e.message) || e}`;
  diagnostica.conteggi[chi] = (diagnostica.conteggi[chi] || 0) + 1;
  if (!diagnostica.errori.some((x) => x.msg === msg)) {
    diagnostica.errori.push({ msg, quando: new Date().toLocaleTimeString(), piano: NOMI_PIANI[pianoAttuale], modalita: comandi.modalita });
    if (diagnostica.errori.length > 30) diagnostica.errori.shift();
    console.error('[torre]', msg, e);
  }
  if (diagnostica.conteggi[chi] > 120) diagnostica.spenti.add(chi);
}
function protetto(chi, fn) { if (diagnostica.spenti.has(chi)) return; try { fn(); } catch (e) { annota(chi, e); } }
addEventListener('error', (e) => annota('pagina', e.error || e.message));
addEventListener('unhandledrejection', (e) => annota('promessa', e.reason));
window.__diagnostica = diagnostica;

function passo(dt, now) {
  protetto('animazioni', () => { updateTweens(dt); updateEffects(dt); });
  protetto('comandi', () => comandi.update(dt));
  protetto('torre', () => torre.update(dt, now));
  for (const [nome, r] of Object.entries(personaggi)) protetto('robot ' + nome, () => r.update(dt, now));
  // si aggiornano solo il piano attuale e quelli accanto
  for (let k = Math.max(1, pianoAttuale - 1); k <= Math.min(piani.length - 1, pianoAttuale + 1); k++) protetto('piano ' + piani[k].id, () => piani[k].gioco.update(dt, now));
  protetto('scritte', () => { for (let i = scritte.length - 1; i >= 0; i--) if (scritte[i].userData.anima(dt)) scritte.splice(i, 1); });
  if (timerRadio > 0) { timerRadio -= dt; if (timerRadio <= 0) radioPannello.clear(); }
  protetto('regia', () => regia.update(dt));
  protetto('filmato', () => filmato.update(dt));
  protetto('ascensore', () => controllaCabina(now));
  // Sonar di EMO: i segnali sopra le cose da toccare
  const sonar = haModulo('sonar');
  for (const m of segnalati) { m.visible = sonar; if (sonar) { m.position.y = m.userData.h + Math.sin(now * 3) * 0.04; m.rotation.x = Math.PI / 2; m.material.opacity = 0.5 + Math.sin(now * 5) * 0.4; } }
  for (const g of indizi) if (g.visible) g.userData.anima(now);
  for (const k of [pianoAttuale - 1, pianoAttuale, pianoAttuale + 1]) if (arrediPiani[k]) protetto('arredi ' + k, () => arrediPiani[k].update(dt, now));
  if (timerSott > 0) { timerSott -= dt; if (timerSott <= 0) dom('sottotitoli').hidden = true; }
}
let fpsT = 0, fpsN = 0;
renderer.setAnimationLoop(() => {
  const dtVero = orologio.getDelta(), dt = Math.min(0.05, dtVero), now = performance.now() / 1000;
  fpsT += dtVero; fpsN++; if (fpsT > 1) { diagnostica.fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; }
  passo(dt, now);
  // modalità evento: dopo 3 minuti senza toccare niente si ricomincia da capo per il visitatore dopo
  if (evento && inGioco && !inViaggio && performance.now() - comandi.ultimoInput > 180000) { comandi.ultimoInput = performance.now(); avvia('nuova'); }
  try { renderer.render(scena, filmato.cameraAttiva || camera); } catch (e) { annota('disegno', e); }
  protetto('spettatore', () => trasmissione.dopoIlRender(dt));
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// per le prove automatiche
window.__tv = {
  filmato, regia, avvia, indizi,
  torre, comandi, camera, rig, scena, renderer, piani, personaggi, vaiAlPiano, ricomincia, radio, stato: () => leggi(),
  avanza(sec) { for (let t = 0; t < sec; t += 0.05) passo(0.05, performance.now() / 1000 + t); },
  modalita(m) { comandi.modalita = m; preparaModalita(); },
};
