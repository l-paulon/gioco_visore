// MISSIONE "CARTE DI PROGRAMMAZIONE" (Prato di Loona)
// Si compone un programma con le carte e una Loona in miniatura lo esegue sulla griglia, fino all'osso.
// I percorsi sono generati ogni volta (e controllati: si possono sempre risolvere); due percorsi per missione,
// il secondo più difficile. Rigiocando la difficoltà sale e arrivano le carte "Ripeti".
import * as THREE from 'three';
import { Tavolo, generaLivello, esegui } from '../griglia.js';
import { pannello, pulsante, COLORI } from '../ui3d.js';
import { robotino, attesa, sfx } from '../pezzi.js';

export const SIMBOLI = { F: '⬆', L: '↶', R: '↷', REP2: '🔁2', REP3: '🔁3', END: '⏹' };
export const ETICHETTE = { F: '⬆ Avanti', L: '↶ Sinistra', R: '↷ Destra', REP2: '🔁 Ripeti 2', REP3: '🔁 Ripeti 3', END: '⏹ Fine ripeti' };
export const COLORI_CARTE = { F: '#2fbf71', L: '#3d8bff', R: '#ff7a3d', REP2: '#8b5cf6', REP3: '#8b5cf6', END: '#5a5f6e' };

// lavagna dietro al tavolo, con una riga di carte
export function rigaCarte(gruppo, carte, y, { larghezzaMax = 1.15, clic = null, evidenzia = -1 } = {}) {
  const riga = new THREE.Group(); riga.position.set(0, y, 0); gruppo.add(riga);
  const n = Math.max(1, carte.length), w = Math.min(0.11, larghezzaMax / n);
  carte.forEach((c, i) => {
    const b = pulsante(SIMBOLI[c] || '·', clic ? () => clic(i) : null, { larghezza: w * 0.92, colore: i === evidenzia ? '#ff3b3b' : COLORI_CARTE[c] || '#cfd6e4', W: 200, dim: 1.6 });
    b.geometry.dispose(); b.geometry = new THREE.PlaneGeometry(w * 0.92, w * 0.92 * 1.1);
    b.position.x = (i - (n - 1) / 2) * w;
    if (!clic) b.userData.clic = undefined;
    riga.add(b);
  });
  return riga;
}

export function lavagna(palco, colore) {
  const g = new THREE.Group(); g.position.set(0, 0, -1.28); palco.add(g);
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.95), new THREE.MeshBasicMaterial({ color: 0xfbfaf6 }));
  fondo.position.y = 1.2; g.add(fondo);
  const cornice = new THREE.Mesh(new THREE.PlaneGeometry(1.41, 1.01), new THREE.MeshBasicMaterial({ color: colore }));
  cornice.position.set(0, 1.2, -0.005); g.add(cornice);
  for (const s of [-1, 1]) { const gamba = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.2, 0.04), new THREE.MeshStandardMaterial({ color: 0xb98a5e })); gamba.position.set(s * 0.66, 0.6, -0.03); g.add(gamba); }
  return g;
}

export function crea(ctx) {
  const { palco, livello, zona } = ctx;
  const tavolo = new Tavolo({ colore: 0xff9a3d, oggettoArrivo: 'osso' });
  tavolo.gruppo.position.set(0, 0, -0.78);
  palco.add(tavolo.gruppo);
  const lav = lavagna(palco, zona.colore);
  const loona = robotino('loona', 0.085);

  const difficolta = [Math.min(5, livello), Math.min(5, livello + 1)];
  let round = 0, liv, programma = [], errori = 0, inCorsa = false, tentativiRound = 0;
  let titolo, rigaProg, comandi = [];

  function nuovoRound() {
    liv = generaLivello(difficolta[round], 'carte');
    programma = []; tentativiRound = 0;
    tavolo.mostra(liv, loona);
    disegna();
    ctx.dici(round === 0 ? 'Portami all’osso! Metti le carte in ordine e premi Via.' : 'Bravissimi! Ora un percorso più difficile!');
  }
  function disegna(evidenzia = -1) {
    lav.clear();
    const fondo = lavagna(new THREE.Group(), zona.colore); // ricrea sfondo e cornice
    lav.add(...fondo.children);
    titolo = pannello({ titolo: `Percorso ${round + 1} di 2`, testo: `Porta Loona all’osso 🦴 · al massimo ${liv.max} carte`, larghezza: 1.2, colore: zona.colore, dim: 0.75, sfondo: 'rgba(255,255,255,0)' });
    titolo.position.y = 1.58; lav.add(titolo);
    // il programma (le carte messe) e gli spazi vuoti
    const vista = [...programma];
    while (vista.length < liv.max) vista.push('·');
    rigaProg = rigaCarte(lav, vista, 1.36, { evidenzia });
    // le carte che si possono usare
    const palette = new THREE.Group(); palette.position.y = 1.14; lav.add(palette);
    liv.carte.forEach((c, i) => {
      const b = pulsante(ETICHETTE[c], () => aggiungi(c), { larghezza: 0.2, colore: COLORI_CARTE[c], dim: 1.0 });
      b.position.x = (i - (liv.carte.length - 1) / 2) * 0.215;
      palette.add(b);
    });
    // comandi
    const riga = new THREE.Group(); riga.position.y = 0.92; lav.add(riga);
    comandi = [
      ['▶ Via!', vai, COLORI.verde], ['⌫ Togli', togli, COLORI.grigio], ['🗑 Svuota', svuota, COLORI.grigio], ['💡 Aiuto', aiuto, COLORI.giallo],
    ].map(([t, f, col], i, a) => { const b = pulsante(t, f, { larghezza: 0.25, colore: col, chiaro: col === COLORI.grigio }); b.position.x = (i - (a.length - 1) / 2) * 0.28; riga.add(b); return b; });
  }
  function aggiungi(c) {
    if (inCorsa) return;
    if (programma.length >= liv.max) { sfx.bump(); ctx.dici('Il programma è pieno! Togli una carta.'); return; }
    programma.push(c); sfx.place(); disegna();
  }
  function togli() { if (inCorsa || !programma.length) return; programma.pop(); sfx.remove(); disegna(); }
  function svuota() { if (inCorsa) return; programma = []; sfx.remove(); disegna(); }
  function aiuto() {
    if (inCorsa) return;
    // mostra le prime carte giuste (sempre una in più a ogni aiuto)
    const giuste = liv.soluzione;
    let k = 0; while (k < programma.length && programma[k] === giuste[k]) k++;
    programma = giuste.slice(0, Math.min(giuste.length, k + 1));
    errori++; sfx.click(); disegna();
    ctx.dici('Ecco un aiutino: ho messo la carta giusta!');
  }
  async function vai() {
    if (inCorsa) return;
    if (!programma.length) { ctx.dici('Prima metti qualche carta!'); return; }
    inCorsa = true;
    const { esito, passi } = esegui(liv, programma);
    tavolo.rimetti();
    await tavolo.anima(passi, esito, attesa);
    if (esito === 'ok') {
      sfx.win();
      ctx.scritta(round === 0 ? 'Bravi!' : 'Fantastico!', new THREE.Vector3(0, 1.0, -0.8), COLORI.verde);
      round++;
      await attesa(1.2);
      inCorsa = false;
      if (round >= 2) ctx.fine({ stelle: errori === 0 ? 3 : errori <= 2 ? 2 : 1 });
      else nuovoRound();
      return;
    }
    errori++; tentativiRound++;
    sfx.bump();
    ctx.dici({ muro: 'Ahi! Ho sbattuto contro un muro. Controllate le carte!', fuori: 'Ops, sono uscita dalla griglia!', corto: 'Quasi! Non sono ancora arrivata all’osso.' }[esito]);
    if (tentativiRound === 2) ctx.dici('Se volete, toccate Aiuto!');
    await attesa(0.8);
    tavolo.rimetti();
    inCorsa = false;
  }
  nuovoRound();
  return {
    update: (dt, now) => tavolo.update(dt, now),
    // per le prove automatiche
    prova: { soluzione: () => liv.soluzione, metti: (prog) => { programma = [...prog]; disegna(); }, vai },
  };
}
