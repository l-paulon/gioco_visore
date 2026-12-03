// MISSIONE "TROVA L'ERRORE" (Officina volante) – il debug.
// Il glitch di Tintan ha cambiato UNA carta di un programma che funzionava. Si prova il programma,
// si guarda dove il robot sbaglia, si tocca la carta sbagliata per cambiarla (Avanti → Sinistra → Destra) e si riprova.
// Programmi e errori sono generati ogni volta; rigiocando arrivano programmi più lunghi e con "Ripeti".
import * as THREE from 'three';
import { Tavolo, generaLivello, esegui } from '../griglia.js';
import { pannello, pulsante, COLORI } from '../ui3d.js';
import { robotino, attesa, sfx } from '../pezzi.js';
import { mescola } from '../casuale.js';
import { lavagna, rigaCarte } from './carte.js';

const GIRO = { F: 'L', L: 'R', R: 'F' };

// un programma giusto con una carta sbagliata
export function conBug(liv) {
  const posti = mescola(liv.soluzione.map((c, i) => i).filter((i) => 'FLR'.includes(liv.soluzione[i])));
  for (const i of posti) for (const alt of mescola(['F', 'L', 'R'].filter((c) => c !== liv.soluzione[i]))) {
    const p = [...liv.soluzione]; p[i] = alt;
    if (esegui(liv, p).esito !== 'ok') return { programma: p, posto: i };
  }
  return null;
}

export function crea(ctx) {
  const { palco, livello, zona } = ctx;
  const tavolo = new Tavolo({ colore: 0x3d6dff, oggettoArrivo: 'stella' });
  tavolo.gruppo.position.set(0, 0, -0.78);
  palco.add(tavolo.gruppo);
  const lav = lavagna(palco, zona.colore);
  const aibi = robotino('aibi', 0.09);
  const difficolta = [1, 2, livello >= 3 ? Math.min(5, livello) : 2].map((d, i) => Math.min(5, d + (livello > 1 && i < 2 ? 1 : 0)));
  const ROUND = 3;
  let round = 0, liv, bug, programma, errori = 0, inCorsa = false, tentativi = 0, evidenzia = -1;

  function nuovoRound() {
    for (let k = 0; k < 20 && !bug; k++) { liv = generaLivello(difficolta[round], 'errore'); bug = conBug(liv); }
    programma = [...bug.programma]; tentativi = 0; evidenzia = -1;
    tavolo.mostra(liv, aibi);
    disegna();
    ctx.dici(round === 0 ? 'Premete Prova e guardate dove sbaglia il robot. Poi toccate la carta sbagliata per cambiarla!' : 'Un altro bug! Trovatelo!');
  }
  function disegna() {
    lav.clear();
    lav.add(...lavagna(new THREE.Group(), zona.colore).children);
    const t = pannello({ titolo: `🐞 Bug ${round + 1} di ${ROUND}`, testo: 'Una carta è sbagliata: toccala per cambiarla', larghezza: 1.2, colore: zona.colore, dim: 0.75, sfondo: 'rgba(255,255,255,0)' });
    t.position.y = 1.56; lav.add(t);
    rigaCarte(lav, programma, 1.3, { clic: cambia, evidenzia });
    const spiega = pannello({ testo: '⬆ Avanti   ↶ Sinistra   ↷ Destra   🔁 Ripeti', larghezza: 1.0, colore: '#ffffff', sfondo: 'rgba(255,255,255,0)', dim: 0.7 });
    spiega.position.y = 1.12; lav.add(spiega);
    const riga = new THREE.Group(); riga.position.y = 0.92; lav.add(riga);
    [['▶ Prova', prova, COLORI.verde], ['↺ Rimetti', rimetti, COLORI.grigio], ['💡 Aiuto', aiuto, COLORI.giallo]]
      .forEach(([tt, f, col], i, a) => { const b = pulsante(tt, f, { larghezza: 0.28, colore: col, chiaro: col === COLORI.grigio }); b.position.x = (i - (a.length - 1) / 2) * 0.31; riga.add(b); });
  }
  function cambia(i) {
    if (inCorsa || !GIRO[programma[i]]) return;
    programma[i] = GIRO[programma[i]];
    sfx.turn(); disegna();
  }
  function rimetti() { if (inCorsa) return; programma = [...bug.programma]; evidenzia = -1; sfx.remove(); disegna(); }
  function aiuto() {
    if (inCorsa) return;
    evidenzia = bug.posto; errori++; sfx.click(); disegna();
    ctx.dici('Il bug è nella carta rossa! Toccatela finché il programma funziona.');
  }
  async function prova() {
    if (inCorsa) return;
    inCorsa = true;
    const { esito, passi } = esegui(liv, programma);
    tavolo.rimetti();
    await tavolo.anima(passi, esito, attesa);
    if (esito === 'ok') {
      const corretto = programma.join() !== bug.programma.join();
      if (corretto) {
        sfx.win();
        ctx.scritta('Bug schiacciato!', new THREE.Vector3(0, 1.0, -0.8), COLORI.verde);
        if (ctx.aiutante) ctx.aiutante.fai('danza');
        round++; bug = null;
        await attesa(1.3); inCorsa = false;
        if (round >= ROUND) ctx.fine({ stelle: errori <= 1 ? 3 : errori <= 4 ? 2 : 1 });
        else nuovoRound();
        return;
      }
    }
    tentativi++;
    if (programma.join() !== bug.programma.join()) errori++; // si conta solo se avevano già cambiato qualcosa
    sfx.bump();
    ctx.dici(tentativi === 1 && programma.join() === bug.programma.join()
      ? 'Visto? Il robot sbaglia strada. Quale carta lo ha fatto sbagliare?'
      : 'Non ancora! Guardate bene dove il robot si allontana dalla stella.');
    if (tentativi === 3) ctx.dici('Provate il pulsante Aiuto!');
    await attesa(0.8); tavolo.rimetti(); inCorsa = false;
  }
  nuovoRound();
  return {
    update: (dt, now) => tavolo.update(dt, now),
    prova: { aggiusta: () => { programma = [...liv.soluzione]; disegna(); }, prova, bug: () => bug },
  };
}
