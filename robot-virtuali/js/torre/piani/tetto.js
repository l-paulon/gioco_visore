// IL TETTO: finale e ripasso del percorso.
// Fred atterra dallo spazio, tutti fanno festa, e intorno al parapetto ci sono i "ricordi" (cosa abbiamo imparato).
// EMO, Loona e AIBI sono qui alla loro grandezza vera, come quelli che abbiamo in classe.
import * as THREE from 'three';
import { creaRobot, INFO } from '../../robot/simulato.js';
import { sfx, musicaFesta } from '../../motore/suoni.js';
import { FINALE, RICORDI, PIANI, INDIZI, DIARIO } from '../testi.js';
import { haIndizio } from '../../motore/salvataggio.js';
import { confetti } from '../../esterni.js';
import { animate, wait, pannello, pulsante, COLORI, v3, mat, piedistallo } from './comune.js';

export function crea(ctx) {
  const { stanza } = ctx;
  const p = ctx.personaggi;
  // pavimento a scacchi e luci della festa
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), mat(0xfff3d6, { roughness: 0.8 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); stanza.add(pav);
  const festoni = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 3), mat([0xff5fa8, 0xffd23f, 0x7df9ff, 0x8b5cf6][i % 4]));
    b.rotation.x = Math.PI; b.position.set(Math.sin(a) * 4.9, 2.4 + Math.sin(i) * 0.1, -3.4 + Math.cos(a) * 4.9); stanza.add(b); festoni.push(b);
  }
  // i tre robot veri, piccoli, sui piedistalli
  const veri = [];
  ['emo', 'loona', 'aibi'].forEach((tipo, i) => {
    const ped = piedistallo(INFO[tipo].colore); ped.position.set(-0.9 + i * 0.9, 0, -2.4); stanza.add(ped);
    const r = creaRobot(tipo); ctx.collega(r);
    r.gruppo.position.set(-0.9 + i * 0.9, ped.userData.altezza, -2.4); stanza.add(r.gruppo);
    const nome = pannello({ titolo: INFO[tipo].nome, larghezza: 0.32, colore: INFO[tipo].colore, dim: 0.9 });
    nome.position.set(-0.9 + i * 0.9, 0.55, -2.03); stanza.add(nome);
    r.gruppo.userData.clic = () => { if (!toccaVero(i)) (Math.random() < 0.5 ? r.accarezzato() : r.balla(2.5)); };
    ctx.registra(r.gruppo);
    veri.push(r);
  });
  // i ricordi tutto intorno
  const ricordi = new THREE.Group(); stanza.add(ricordi);
  function costruisciRicordi() {
    ricordi.clear();
    const stato = ctx.stato();
    RICORDI.forEach((r, i) => {
      const a = Math.PI + (i - (RICORDI.length - 1) / 2) * 0.42;
      const acceso = !r.piano || stato.piani[r.piano];
      const pan = pannello({ titolo: r.titolo, testo: acceso ? r.testo : 'Si accende quando superate il piano ' + (PIANI.find((x) => x.id === r.piano)?.numero ?? ''), larghezza: 1.0, colore: acceso ? COLORI.giallo : COLORI.grigio, sfondo: acceso ? '#fffdf3' : '#e9ebf0', dim: 0.8 });
      const g = new THREE.Group(); g.position.set(Math.sin(a) * 4.1, 0, -3.4 + Math.cos(a) * 4.1); g.lookAt(0, 0, -3.4);
      pan.position.y = 1.55; g.add(pan);
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.55 - pan.userData.altezza / 2, 8), mat(0xffffff)); asta.position.y = (1.55 - pan.userData.altezza / 2) / 2; g.add(asta);
      pan.userData.clic = () => (p.fred && p.fred.robot ? p.fred.dici(r.titolo + ': ' + r.testo, 6) : null);
      pan.userData.sopra = (s) => pan.scale.setScalar(s ? 1.05 : 1);
      ricordi.add(g);
    });
    ctx.registra(ricordi);
  }
  // riepilogo e pulsanti
  // il riepilogo sta in alto e lontano (prima era a un metro dalla faccia: copriva tutto e "rubava" i clic)
  const centro = new THREE.Group(); centro.position.set(0, 0, -5.6); stanza.add(centro);
  function costruisciRiepilogo() {
    centro.clear();
    const s = ctx.stato();
    const stelle = PIANI.reduce((n, x) => n + (s.piani[x.id]?.stelle || 0), 0);
    const fatti = PIANI.filter((x) => s.piani[x.id]).length;
    const ind = INDIZI.filter((i) => haIndizio(i.id)).length;
    const pan = pannello({ titolo: `🏆 ${fatti} piani su ${PIANI.length} · ⭐ ${stelle} · 📜 ${ind}/${INDIZI.length}`, testo: ind < INDIZI.length ? 'Toccate un ricordo per riascoltarlo. Mancano alcuni indizi della trama: chissà cosa succede se li trovate tutti...' : 'Toccate un ricordo per riascoltarlo. Avete tutti gli indizi: cercate la botola viola!', larghezza: 1.05, colore: COLORI.giallo, dim: 0.8 });
    pan.position.y = 2.7; pan.scale.setScalar(1.5); centro.add(pan);
    ctx.registra(centro);
  }

  // ---------- il gioco segreto di Tintan (si sblocca con tutti gli indizi) ----------
  // Una sequenza di robot che si illuminano: bisogna ripeterla nello stesso ordine (come il test di Corsi).
  // Ogni volta la sequenza si allunga di uno; si misura la lunghezza massima ricordata.
  const segreto = new THREE.Group(); stanza.add(segreto);
  const botola = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x8b5cf6, emissiveIntensity: 0.6 }));
  botola.position.set(2.0, 0.03, -2.0); segreto.add(botola);
  let sequenza = [], inserita = [], mostraSeq = false, record = 0;
  function tuttiGliIndizi() { return INDIZI.every((i) => haIndizio(i.id)); }
  async function avviaSegreto() {
    if (mostraSeq || sequenza.length) return;
    p.tintan && p.tintan.dici('Avete trovato il mio diario! Allora giochiamo al MIO gioco: ripetete la sequenza dei robot!', 5);
    sequenza = []; record = 0;
    await wait(4); prossimo();
  }
  async function prossimo() {
    sequenza.push(Math.floor(Math.random() * veri.length)); inserita = [];
    mostraSeq = true;
    await wait(0.8);
    for (const i of sequenza) { veri[i].salta(); sfx.giusto(); await wait(0.75); }
    mostraSeq = false;
  }
  function toccaVero(i) {
    if (!sequenza.length || mostraSeq) return false;
    inserita.push(i); veri[i].contento();
    const k = inserita.length - 1;
    if (sequenza[k] !== i) {
      sfx.sbagliato(); ctx.misura('corsi', { esito: 'fine', span: record });
      p.tintan && p.tintan.dici(`Bravissimi! Avete ricordato ${record} robot di fila. Riprovate quando volete!`, 5);
      sequenza = []; return true;
    }
    if (inserita.length === sequenza.length) { record = sequenza.length; sfx.vittoria(); ctx.scritta('🧠 ' + record, v3(0, 1.6, -2.4), '#8b5cf6'); setTimeout(prossimo, 900); }
    return true;
  }
  botola.userData.clic = () => avviaSegreto();
  ctx.registra(segreto); ctx.segnala(botola, 0.4);

  let festaFatta = false;
  async function festa() {
    festaFatta = true;
    musicaFesta(true);
    const fred = p.fred;
    if (fred) {
      await fred.pronto;
      stanza.add(fred.gruppo); fred.gruppo.position.set(2.3, 9, -4.4);
      fred.fai('vola', '');
      await animate(3.5, (t) => { fred.gruppo.position.y = 9 * (1 - t) * (1 - t); fred.gruppo.rotation.y += 0.04; });
      fred.gruppo.position.y = 0; fred.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
      fred.fai('ciao', '');
    }
    for (const [x, z, id] of [[-1.6, -3.4, 'tintan'], [-2.4, -2.2, 'galaxine'], [2.4, -2.2, 'binot']]) {
      const r = p[id]; if (!r) continue;
      stanza.add(r.gruppo); r.gruppo.position.set(x, 0, z); r.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    }
    confetti(stanza, v3(0, 2.6, -2.6), ctx.comandi.modalita === 'pc' ? 200 : 60, 2); sfx.vittoria(); // nel visore meno coriandoli (fluidità)
    for (const [chi, testo] of FINALE) { p[chi] && p[chi].dici(testo, 5); await wait(Math.max(3.5, testo.length * 0.07)); }
    veri.forEach((r) => r.balla(6));
    p.fred && p.fred.fai('danza', ''); p.tintan && p.tintan.fai('amico', '');
    await wait(8);
    musicaFesta(false);
  }

  return {
    nome: 'tetto',
    async inizia() { await ctx.posiziona(0, -0.6, 0, { pitchPC: -0.2 }); ctx.fermo(false); },
    entra() {
      costruisciRicordi(); costruisciRiepilogo();
      segreto.visible = tuttiGliIndizi();
      if (segreto.visible) {
        const d = pannello({ titolo: '📜 Il diario di Tintan', testo: DIARIO.replace('Il diario di Tintan: ', ''), larghezza: 1.1, colore: '#8b5cf6', dim: 0.8 });
        d.position.set(2.0, 1.7, -2.2); d.lookAt(0, 1.7, 0.5); segreto.add(d);
      }
      if (!festaFatta) festa();
      else for (const id of ['fred', 'tintan', 'galaxine', 'binot']) if (p[id] && p[id].gruppo.parent !== stanza) stanza.add(p[id].gruppo);
    },
    esci() { musicaFesta(false); },
    aiuto() { return 'Ce l’avete fatta! Toccate i ricordi intorno al tetto per ripassare tutto.'; },
    update(dt, now) {
      veri.forEach((r) => r.update(dt, now));
      festoni.forEach((b, i) => (b.position.y = 2.4 + Math.sin(now * 2 + i) * 0.08));
    },
    prova: { festa },
  };
}
