// LA STORIA DEL MONDO DEI ROBOT: "Fred contro Tintan"
// 1. Inizio: Tintan arriva, fa un dispetto e mette muri dappertutto; i tre amici sono tristi; Fred chiede aiuto.
// 2. Missione: si va ai livelli (missione.html) per guidare i tre amici oltre i muri di Tintan.
// 3. Festa finale: Tintan diventa amico, tutti ballano, coriandoli.
// Le battute si cambiano qui sotto (SCENA_INIZIO e SCENA_FESTA): frasi brevi, le leggono i robot ad alta voce.
import * as THREE from 'three';
import { playDance } from '../../robot-vr/lab/common.js';

// ogni battuta: chi parla (id in personaggi.js), cosa fa (azione facoltativa), cosa dice
const SCENA_INIZIO = [
  { chi: 'aibi', dice: 'Che bella giornata nella piazza dei robot!' },
  { chi: 'tintan', fa: 'ride', dice: 'Ih ih ih! Sono Tintan, il più veloce del mondo!' },
  { chi: 'tintan', fa: 'dispetto', dice: 'Ho messo muri dappertutto: nessuno troverà i suoi tesori!' },
  { chi: 'emo', triste: true, dice: 'Oh no! Le mie note!' },
  { chi: 'loona', triste: true, dice: 'E il mio osso?' },
  { chi: 'fred', fa: 'pollice', dice: 'Niente paura! Sono Fred e con il coding sistemiamo tutto.' },
  { chi: 'fred', dice: 'Premete il pulsante Missione e guidate i robot oltre i muri!' },
];
const SCENA_FESTA = [
  { chi: 'fred', fa: 'pollice', dice: 'Missione compiuta! Tutti i tesori sono tornati a casa!' },
  { chi: 'tintan', fa: 'amico', dice: 'Va bene... volevo solo giocare con voi. Amici?' },
  { chi: 'aibi', dice: 'Certo, Tintan! Adesso facciamo festa tutti insieme!' },
];

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
let inCorso = false;

async function recita(scena, trova) {
  for (const b of scena) {
    const p = trova(b.chi);
    if (!p) continue; // personaggio non presente: si salta la battuta
    if (b.fa) p.fai(b.fa);
    if (b.triste && p.triste) p.triste();
    if (b.dice) p.parla(b.dice);
    await pausa(1200 + (b.dice || '').length * 65);
  }
}

export async function inizioStoria(posti) {
  if (inCorso) return;
  inCorso = true;
  try { await recita(SCENA_INIZIO, trovaIn(posti)); } finally { inCorso = false; }
}

export async function festaFinale(posti, scena) {
  if (inCorso) return;
  inCorso = true;
  try {
    await recita(SCENA_FESTA, trovaIn(posti));
    playDance(8, 124);
    for (const { p } of posti) { try { p.festa(); } catch (e) { /* non sa ballare */ } }
    coriandoli(scena);
    await pausa(6000);
  } finally { inCorso = false; }
}

function trovaIn(posti) {
  return (id) => {
    const x = posti.find(({ p }) => p.voce.id === id);
    return x ? x.p : null;
  };
}

// ---------- coriandoli ----------
const pezzi = [];
function coriandoli(scena) {
  const colori = [0xff5d5d, 0xffd23f, 0x4d8dff, 0x2fbf71, 0xb08cff, 0xff8ad8];
  const geo = new THREE.PlaneGeometry(0.05, 0.03);
  for (let i = 0; i < 160; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colori[i % colori.length], side: THREE.DoubleSide }));
    const a = Math.random() * Math.PI * 2, r = Math.random() * 3.2;
    m.position.set(Math.sin(a) * r, 2.5 + Math.random() * 2, -Math.cos(a) * r);
    m.userData.v = 0.4 + Math.random() * 0.5;
    m.userData.giro = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scena.add(m);
    pezzi.push(m);
  }
}
export function aggiornaStoria(dt) {
  for (let i = pezzi.length - 1; i >= 0; i--) {
    const m = pezzi[i];
    m.position.y -= m.userData.v * dt;
    m.rotation.x += m.userData.giro.x * dt; m.rotation.y += m.userData.giro.y * dt;
    if (m.position.y < 0.02) { m.parent.remove(m); m.material.dispose(); pezzi.splice(i, 1); }
  }
}
