// LA STORIA DEL MONDO DEI ROBOT: "Fred contro Tintan" – versione dinamica
// Il mondo cambia intorno a chi guarda (in VR chi gioca resta fermo: si muovono cielo, luci e personaggi,
// così nessuno ha il mal di mare).
//  1. Giorno di festa: Binot e Galaxine volano sopra la piazza, i robot saltano.
//  2. Arriva Tintan: il cielo diventa tempesta, Tintan fa il giro della piazza di corsa, spuntano i suoi muri.
//  3. Arriva Fred in volo dallo spazio: cielo stellato, atterra al centro, si apre il PORTALE della missione.
//  4. Festa finale: i muri spariscono, tramonto colorato, fuochi d'artificio, tutti ballano in cerchio.
// Le battute sono nelle tabelle SCENA_*: frasi brevi, le leggono i robot ad alta voce.
import * as THREE from 'three';
import { playDance, stopMusic, canvasTex, FONT } from '../../robot-vr/lab/common.js';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const lisc = (t) => t * t * (3 - 2 * t);
let A = null;            // ambiente (scena, luci, prato...) passato da main.js
let inCorso = false;
const animazioni = [];   // funzioni (dt, now) => true quando finite
export const cliccabili = []; // oggetti 3D cliccabili creati dalla storia (il portale)

// animazione generica: fn(p) con p da 0 a 1 in "sec" secondi
function anima(sec, fn) {
  return new Promise((res) => {
    let t = 0;
    animazioni.push((dt) => { t += dt; const p = Math.min(1, t / sec); fn(p); if (p >= 1) { res(); return true; } return false; });
  });
}

// ---------- cielo e luci ----------
const CIELI = {
  giorno:   { cielo: 0xdfeefc, emi: 0xffffff, terra: 0xbfd6a8, sole: 0xffffff, forza: 1.6, prato: 0xbfe3a0, piazza: 0xf3e6cf, stelle: 0 },
  tempesta: { cielo: 0x3b3550, emi: 0x8a86a8, terra: 0x3a3a48, sole: 0x9aa0c8, forza: 0.7, prato: 0x5d6b55, piazza: 0x8d8796, stelle: 0 },
  spazio:   { cielo: 0x0b1030, emi: 0x7f8cff, terra: 0x20244a, sole: 0xc8d4ff, forza: 0.9, prato: 0x2f4a45, piazza: 0x6c6a8a, stelle: 1 },
  festa:    { cielo: 0xffb3c8, emi: 0xfff1d6, terra: 0xffc3a0, sole: 0xffe0b0, forza: 1.7, prato: 0xc7e89a, piazza: 0xffe7c7, stelle: 0.4 },
};
let stelle = null;
function creaStelle() {
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 0.95), r = 40;
    pos.set([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stelle = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, transparent: true, opacity: 0, fog: false }));
  A.scena.add(stelle);
}
function cielo(nome, sec = 2) {
  const da = {
    cielo: A.scena.background.clone(), emi: A.emi.color.clone(), terra: A.emi.groundColor.clone(), sole: A.sole.color.clone(),
    forza: A.sole.intensity, prato: A.prato.material.color.clone(), piazza: A.piazza.material.color.clone(), stelle: stelle.material.opacity,
  };
  const a = CIELI[nome], c = (h) => new THREE.Color(h);
  return anima(sec, (p) => {
    const k = lisc(p);
    A.scena.background.copy(da.cielo).lerp(c(a.cielo), k);
    A.scena.fog.color.copy(A.scena.background);
    A.emi.color.copy(da.emi).lerp(c(a.emi), k); A.emi.groundColor.copy(da.terra).lerp(c(a.terra), k);
    A.sole.color.copy(da.sole).lerp(c(a.sole), k); A.sole.intensity = da.forza + (a.forza - da.forza) * k;
    A.prato.material.color.copy(da.prato).lerp(c(a.prato), k); A.piazza.material.color.copy(da.piazza).lerp(c(a.piazza), k);
    stelle.material.opacity = da.stelle + (a.stelle - da.stelle) * k;
  });
}
// lampo morbido (niente luci intermittenti veloci: rispetto per chi è sensibile ai flash)
async function lampo() {
  const base = A.emi.intensity;
  await anima(0.25, (p) => (A.emi.intensity = base + Math.sin(p * Math.PI) * 1.6));
  A.emi.intensity = base;
}

// ---------- i muri di Tintan ----------
const muri = [];
function creaMuri() {
  const colori = [0x6b3fa0, 0x3d6dff, 0xe0457b, 0x2fbf71];
  const angoli = [-100, -60, -20, 20, 60, 100].map((g) => (g * Math.PI) / 180); // nessun muro davanti a chi guarda
  for (let i = 0; i < angoli.length; i++) {
    const a = angoli[i];
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.16), new THREE.MeshStandardMaterial({ color: colori[i % 4], roughness: 0.5, emissive: colori[i % 4], emissiveIntensity: 0.15 }));
    m.position.set(Math.sin(a) * 0.9, -0.5, -1.4 - Math.cos(a) * 0.9);
    m.rotation.y = a; m.castShadow = true; m.visible = false;
    A.scena.add(m); muri.push(m);
  }
}
async function spuntaMuri() {
  muri.forEach((m) => (m.visible = true));
  await anima(1.6, (p) => muri.forEach((m, i) => {
    const q = Math.min(1, Math.max(0, p * 1.6 - i * 0.08));
    m.position.y = -0.5 + lisc(q) * 0.92; m.rotation.z = Math.sin(q * 20) * 0.05 * (1 - q);
  }));
}
async function spariscanoMuri() {
  await anima(1.4, (p) => muri.forEach((m, i) => { m.position.y = 0.42 - lisc(p) * 1.0; m.scale.setScalar(1 - p * 0.3); }));
  muri.forEach((m) => { m.visible = false; m.scale.setScalar(1); });
}

// ---------- il portale della missione ----------
let portale = null;
function creaPortale() {
  portale = new THREE.Group();
  const anello = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 16, 48), new THREE.MeshStandardMaterial({ color: 0xff7a3d, emissive: 0xff7a3d, emissiveIntensity: 0.9 }));
  const { g, tex } = canvasTex(512, 512);
  const grad = g.createRadialGradient(256, 256, 20, 256, 256, 250);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.4, '#9b5cff'); grad.addColorStop(1, 'rgba(61,109,255,0.2)');
  g.fillStyle = grad; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.fillStyle = '#1d2433'; g.font = `800 64px ${FONT}`; g.textAlign = 'center'; g.fillText('MISSIONE', 256, 276); tex.needsUpdate = true;
  const velo = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  portale.add(anello, velo);
  portale.position.set(0, 1.25, -1.4);
  portale.scale.setScalar(0.01); portale.visible = false;
  velo.userData.pulsante = 'missione'; anello.userData.pulsante = 'missione';
  portale.userData.velo = velo;
  A.scena.add(portale);
  cliccabili.push(velo, anello);
}
async function apriPortale() {
  portale.visible = true;
  await anima(1.2, (p) => portale.scale.setScalar(0.01 + lisc(p)));
}

// ---------- muovere i personaggi nel mondo ----------
const tmp = new THREE.Vector3();
function staccaDalPiedistallo(x) {
  if (x.p.gruppo.parent !== A.scena) A.scena.attach(x.p.gruppo);
  return x.p.gruppo;
}
async function rimettiSulPiedistallo(x, sec = 1.2) {
  const g = x.p.gruppo;
  const da = g.position.clone(), dove = x.posto.localToWorld(tmp.set(0, 0.5, 0)).clone();
  await anima(sec, (p) => { g.position.lerpVectors(da, dove, lisc(p)); g.position.y += Math.sin(p * Math.PI) * 0.6; });
  x.posto.attach(g);
  g.position.set(0, 0.5, 0); g.rotation.set(0, 0, 0);
}
function voloVerso(g, dove, sec, alto = 1) {
  const da = g.position.clone();
  return anima(sec, (p) => { g.position.lerpVectors(da, dove, lisc(p)); g.position.y += Math.sin(p * Math.PI) * alto; });
}
function guardaIl(g, x, z) { g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z); }

// ---------- fuochi d'artificio ----------
const scintille = [];
function fuoco() {
  const colore = new THREE.Color().setHSL(Math.random(), 0.9, 0.6);
  const centro = new THREE.Vector3((Math.random() - 0.5) * 8, 3.5 + Math.random() * 2.5, -3 - Math.random() * 5);
  const mat = new THREE.MeshBasicMaterial({ color: colore, transparent: true, fog: false });
  const geo = new THREE.SphereGeometry(0.05, 6, 4);
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Mesh(geo, mat);
    s.position.copy(centro);
    s.userData.v = new THREE.Vector3().randomDirection().multiplyScalar(1.5 + Math.random());
    s.userData.vita = 1.6;
    A.scena.add(s); scintille.push(s);
  }
}

// ---------- coriandoli ----------
const pezzi = [];
function coriandoli() {
  const colori = [0xff5d5d, 0xffd23f, 0x4d8dff, 0x2fbf71, 0xb08cff, 0xff8ad8];
  const geo = new THREE.PlaneGeometry(0.05, 0.03);
  for (let i = 0; i < 160; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colori[i % colori.length], side: THREE.DoubleSide }));
    const a = Math.random() * Math.PI * 2, r = Math.random() * 3.2;
    m.position.set(Math.sin(a) * r, 2.5 + Math.random() * 2, -Math.cos(a) * r);
    m.userData.v = 0.4 + Math.random() * 0.5;
    m.userData.giro = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    A.scena.add(m); pezzi.push(m);
  }
}

// ---------- battute ----------
function trovaIn(posti) { return (id) => posti.find(({ p }) => p.voce.id === id) || null; }
async function battuta(x, testo, extra = 0) {
  if (!x) return;
  x.p.parla(testo);
  await pausa(900 + testo.length * 60 + extra);
}

// ================= LE SCENE =================
export function preparaStoria(ambiente) {
  A = ambiente;
  creaStelle(); creaMuri(); creaPortale();
}

export async function inizioStoria(posti) {
  if (inCorso || !A) return;
  inCorso = true;
  const chi = trovaIn(posti);
  const [emo, loona, aibi, fred, tintan, binot, galaxine] = ['emo', 'loona', 'aibi', 'fred', 'tintan', 'binot', 'galaxine'].map(chi);
  try {
    // 1. Giorno di festa: i robot volanti girano sopra la piazza
    await cielo('giorno', 1);
    await battuta(aibi, 'Che bella giornata nella piazza dei robot!');
    const volanti = [binot, galaxine].filter(Boolean);
    volanti.forEach((x) => staccaDalPiedistallo(x));
    if (binot) binot.p.fai('vola');
    const giro = anima(5, (p) => volanti.forEach((x, i) => {
      const a = p * Math.PI * 2 + i * Math.PI, g = x.p.gruppo;
      g.position.set(Math.sin(a) * 1.4, 1.7 + Math.sin(p * Math.PI * 4 + i) * 0.2, -1.5 - Math.cos(a) * 1.4);
      g.rotation.y = a + Math.PI / 2;
    }));
    [emo, loona].filter(Boolean).forEach((x) => x.p.fai('salta'));
    await battuta(emo, 'Guardate, Binot e Galaxine volano!');
    await giro;
    await Promise.all(volanti.map((x) => rimettiSulPiedistallo(x)));

    // 2. Arriva Tintan: tempesta, corsa intorno alla piazza, spuntano i muri
    await Promise.all([cielo('tempesta', 2.5), lampo()]);
    if (tintan) {
      const g = staccaDalPiedistallo(tintan);
      tintan.p.fai('ride');
      await battuta(tintan, 'Ih ih ih! Sono Tintan, il più veloce del mondo!');
      const da = g.position.clone();
      await voloVerso(g, new THREE.Vector3(0, 0, -0.2), 1.2, 0.8);
      await anima(3.5, (p) => {
        const a = p * Math.PI * 4;
        g.position.set(Math.sin(a) * 0.7, Math.abs(Math.sin(p * 40)) * 0.05, -1.4 + Math.cos(a) * 0.7);
        g.rotation.y = a + Math.PI / 2;
      });
      lampo();
      tintan.p.fai('dispetto');
      g.position.set(0, 0, -1.4); guardaIl(g, 0, 0);
      await Promise.all([spuntaMuri(), battuta(tintan, 'Ho messo muri dappertutto: nessuno troverà i suoi tesori!')]);
      [emo, loona, aibi].filter(Boolean).forEach((x) => x.p.triste && x.p.triste());
      await battuta(emo, 'Oh no! Le mie note!');
      await battuta(loona, 'E il mio osso?');
      g.position.copy(da); // Tintan scappa di corsa e torna al suo posto
      await rimettiSulPiedistallo(tintan, 0.8);
    }

    // 3. Fred arriva in volo dallo spazio
    await cielo('spazio', 2.5);
    if (fred) {
      const g = staccaDalPiedistallo(fred);
      const casa = g.position.clone();
      g.position.set(0, 7, -9);
      fred.p.fai('vola');
      await voloVerso(g, new THREE.Vector3(0, 0, -0.5), 3.2, 1.5);
      guardaIl(g, 0, 1.5);
      fred.p.fai('pollice');
      await battuta(fred, 'Niente paura! Sono Fred e con il coding sistemiamo tutto.');
      await apriPortale();
      await battuta(fred, 'Entrate nel portale della missione e guidate i robot oltre i muri!');
      g.position.copy(casa);
      await rimettiSulPiedistallo(fred, 0.8);
    } else {
      await apriPortale();
    }
  } finally { inCorso = false; }
}

export async function festaFinale(posti) {
  if (inCorso || !A) return;
  inCorso = true;
  const chi = trovaIn(posti);
  const [aibi, fred, tintan] = ['aibi', 'fred', 'tintan'].map(chi);
  try {
    if (portale.visible) await anima(0.8, (p) => portale.scale.setScalar(1 - p * 0.99));
    portale.visible = false;
    await battuta(fred, 'Missione compiuta! Tutti i tesori sono tornati a casa!');
    await Promise.all([spariscanoMuri(), cielo('festa', 3)]);
    if (tintan) { tintan.p.fai('amico'); await battuta(tintan, 'Volevo solo giocare con voi. Amici?', 600); }
    await battuta(aibi, 'Certo, Tintan! Adesso tutti in pista!');

    // tutti scendono dai piedistalli e ballano in cerchio intorno al centro
    const ballerini = posti.filter((x) => x.p.voce.tipo !== 'in-arrivo');
    playDance(8, 124);
    coriandoli();
    const n = ballerini.length;
    ballerini.forEach((x) => staccaDalPiedistallo(x));
    await Promise.all(ballerini.map((x, i) => {
      const a = (i / n) * Math.PI * 2;
      return voloVerso(x.p.gruppo, new THREE.Vector3(Math.sin(a) * 0.95, 0, -1.45 - Math.cos(a) * 0.95), 1.2, 0.8);
    }));
    ballerini.forEach((x) => { try { x.p.festa(); } catch (e) { /* non sa ballare */ } });
    let prossimoFuoco = 0;
    await anima(9, (p) => {
      ballerini.forEach((x, i) => {
        const a = (i / n) * Math.PI * 2 + p * Math.PI * 2, g = x.p.gruppo;
        g.position.set(Math.sin(a) * 0.95, Math.abs(Math.sin(p * 30 + i)) * 0.08, -1.45 - Math.cos(a) * 0.95);
        guardaIl(g, 0, -1.45); g.rotation.y += Math.PI; // guardano verso l'esterno del cerchio, cioè verso di noi
      });
      if (p > prossimoFuoco) { fuoco(); prossimoFuoco += 0.07; }
    });
    await Promise.all(ballerini.map((x) => rimettiSulPiedistallo(x, 1.2)));
    stopMusic();
    await cielo('giorno', 3);
  } finally { inCorso = false; }
}

// chiamata a ogni fotogramma da main.js
export function aggiornaStoria(dt, now) {
  for (let i = animazioni.length - 1; i >= 0; i--) if (animazioni[i](dt)) animazioni.splice(i, 1);
  if (portale && portale.visible) { portale.rotation.y = Math.sin(now * 0.8) * 0.3; portale.children[0].rotation.z = now * 2; }
  if (stelle) stelle.rotation.y = now * 0.01;
  for (let i = pezzi.length - 1; i >= 0; i--) {
    const m = pezzi[i];
    m.position.y -= m.userData.v * dt; m.rotation.x += m.userData.giro.x * dt; m.rotation.y += m.userData.giro.y * dt;
    if (m.position.y < 0.02) { A.scena.remove(m); m.material.dispose(); pezzi.splice(i, 1); }
  }
  for (let i = scintille.length - 1; i >= 0; i--) {
    const s = scintille[i];
    s.userData.vita -= dt; s.userData.v.y -= 1.2 * dt;
    s.position.addScaledVector(s.userData.v, dt);
    s.scale.setScalar(Math.max(0.05, s.userData.vita / 1.6));
    if (s.userData.vita <= 0) { A.scena.remove(s); scintille.splice(i, 1); }
  }
}
