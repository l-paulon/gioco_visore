// MISSIONE "MEMORY E QUIZ" (Fortezza di Tintan)
// 1) Memory: si girano le carte e si abbinano le coppie "parte del robot ↔ cosa fa".
// 2) Quiz: tre domande sul percorso fatto insieme. Ogni risposta giusta rompe un lucchetto di Tintan.
// Coppie e domande sono pescate ogni volta tra quelle non ancora uscite (contenuti.js).
import * as THREE from 'three';
import { canvasTex, roundRect, FONT } from '../../../../robot-vr/lab/common.js';
import { pannello, pulsante, icona, COLORI } from '../ui3d.js';
import { attesa, sfx } from '../pezzi.js';
import { mescola, pescaNuovi } from '../casuale.js';
import { COPPIE, DOMANDE } from '../contenuti.js';

const LATO = 0.25;
function aCapo(g, testo, larg) {
  const out = []; let r = '';
  for (const p of testo.split(' ')) { const t = r ? r + ' ' + p : p; if (g.measureText(t).width > larg && r) { out.push(r); r = p; } else r = t; }
  out.push(r); return out;
}
function faccia({ emoji, nome, testo, colore }) {
  const { g, tex } = canvasTex(320, 320);
  g.fillStyle = '#ffffff'; roundRect(g, 6, 6, 308, 308, 36); g.fill();
  g.lineWidth = 10; g.strokeStyle = colore; roundRect(g, 6, 6, 308, 308, 36); g.stroke();
  g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (emoji) {
    g.font = `150px ${FONT}`; g.fillText(emoji, 160, 125);
    g.font = `800 36px ${FONT}`; aCapo(g, nome, 280).forEach((r, i, a) => g.fillText(r, 160, 250 + (i - (a.length - 1) / 2) * 38));
  } else {
    g.font = `800 42px ${FONT}`;
    const righe = aCapo(g, testo, 270);
    righe.forEach((r, i) => g.fillText(r, 160, 160 + (i - (righe.length - 1) / 2) * 48));
  }
  tex.needsUpdate = true; return tex;
}
function dorso() {
  const { g, tex } = canvasTex(320, 320);
  g.fillStyle = '#5a5f6e'; roundRect(g, 6, 6, 308, 308, 36); g.fill();
  g.strokeStyle = '#8b5cf6'; g.lineWidth = 12; roundRect(g, 18, 18, 284, 284, 28); g.stroke();
  g.fillStyle = '#ffffff'; g.font = `800 170px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 160, 175);
  tex.needsUpdate = true; return tex;
}

export function crea(ctx) {
  const { palco, livello, zona } = ctx;
  const nCoppie = livello >= 5 ? 6 : livello >= 3 ? 5 : 4;
  const coppie = pescaNuovi('coppie', COPPIE, nCoppie, (c) => c.id);
  const domande = pescaNuovi('domande', DOMANDE, 3, (d) => d.id);
  let errori = 0, fase = 'memory';
  const tintan = ctx.guida;

  // muro della fortezza con i lucchetti
  const muro = new THREE.Group(); muro.position.set(0, 0, -1.35); palco.add(muro);
  const sfondo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.25), new THREE.MeshStandardMaterial({ color: 0x6b6f7d, roughness: 1 }));
  sfondo.position.y = 1.32; muro.add(sfondo);
  const titolo = new THREE.Group(); titolo.position.y = 2.1; muro.add(titolo);
  function scriviTitolo(t, s) { titolo.clear(); const p = pannello({ titolo: t, testo: s, larghezza: 1.3, colore: zona.colore, dim: 0.8 }); titolo.add(p); }

  // ---------- 1. memory ----------
  scriviTitolo('🧠 Memory dei robot', 'Gira due carte: trova la parte del robot e cosa fa');
  ctx.dici('Ah ah! Scommetto che non vi ricordate a cosa servono i pezzi dei robot!');
  const dietro = dorso();
  const carte = mescola(coppie.flatMap((c) => [
    { id: c.id, tex: faccia({ emoji: c.a, nome: c.nome, colore: zona.colore }) },
    { id: c.id, tex: faccia({ testo: c.b, colore: '#8b5cf6' }) },
  ]));
  const colonne = carte.length <= 8 ? 4 : carte.length <= 10 ? 5 : 6;
  const righe = Math.ceil(carte.length / colonne);
  const tavola = new THREE.Group(); tavola.position.set(0, 1.32, 0.02); muro.add(tavola);
  let girate = [], bloccato = false, trovate = 0;
  carte.forEach((c, i) => {
    const g = new THREE.Group();
    g.position.set((i % colonne - (colonne - 1) / 2) * (LATO + 0.03), ((righe - 1) / 2 - Math.floor(i / colonne)) * (LATO + 0.03), 0);
    const davanti = new THREE.Mesh(new THREE.PlaneGeometry(LATO, LATO), new THREE.MeshBasicMaterial({ map: c.tex }));
    davanti.rotation.y = Math.PI; davanti.position.z = -0.002;
    const retro = new THREE.Mesh(new THREE.PlaneGeometry(LATO, LATO), new THREE.MeshBasicMaterial({ map: dietro }));
    g.add(davanti, retro);
    c.g = g; c.su = false;
    g.userData.clic = () => gira(c);
    g.userData.sopra = (s) => g.scale.setScalar(s && !c.su ? 1.06 : 1);
    tavola.add(g);
  });
  async function anima(c, su) {
    const da = c.g.rotation.y, a = su ? Math.PI : 0;
    await attesa(0.25, (p) => (c.g.rotation.y = da + (a - da) * p));
    c.su = su;
  }
  async function gira(c) {
    if (bloccato || c.su || c.preso || fase !== 'memory') return;
    sfx.click();
    c.su = true; girate.push(c);
    await anima(c, true);
    if (girate.length < 2) return;
    bloccato = true;
    const [a, b] = girate; girate = [];
    if (a.id === b.id) {
      a.preso = b.preso = true; trovate++;
      sfx.place();
      ctx.scritta('Coppia!', new THREE.Vector3(0, 1.4, -1.2), COLORI.verde);
      if (tintan) tintan.fai('arrabbiato');
      bloccato = false;
      if (trovate === coppie.length) { await attesa(1); quiz(); }
    } else {
      errori++; sfx.bump();
      if (errori % 3 === 0 && tintan) { tintan.fai('ride'); ctx.dici('Ah ah! Sbagliato!'); }
      await attesa(0.9);
      await Promise.all([anima(a, false), anima(b, false)]);
      bloccato = false;
    }
  }

  // ---------- 2. quiz ----------
  const lucchetti = new THREE.Group(); lucchetti.position.set(0, 0.8, 0.03); muro.add(lucchetti);
  const lucc = domande.map((d, i) => {
    const l = icona('🔒', 0.16);
    l.position.x = (i - 1) * 0.22; lucchetti.add(l); return l;
  });
  lucchetti.visible = false;
  let nDomanda = 0;
  function quiz() {
    fase = 'quiz';
    tavola.visible = false;
    lucchetti.visible = true;
    ctx.dici('Grrr... Avete buona memoria. Ma il mio quiz è più difficile!');
    domanda();
  }
  function domanda() {
    const d = domande[nDomanda];
    scriviTitolo(`❓ Domanda ${nDomanda + 1} di ${domande.length}`, '');
    const area = new THREE.Group(); area.position.set(0, 1.32, 0.03); muro.add(area); muro.userData.area = area;
    const testo = pannello({ titolo: d.d, larghezza: 1.5, colore: '#ffffff', dim: 0.75 });
    testo.position.y = 0.38; area.add(testo);
    const risposte = mescola(d.r.map((t, i) => ({ t, giusta: i === 0 })));
    let tentativo = 0;
    risposte.forEach((r, i) => {
      const b = pulsante(r.t, async () => {
        if (b.userData.disattivo) return;
        if (r.giusta) {
          sfx.win(); area.children.forEach((x) => x.userData.attivo && x.userData.attivo(false));
          ctx.scritta(tentativo === 0 ? 'Giusto!' : 'Ora sì!', new THREE.Vector3(0, 1.5, -1.2), COLORI.verde);
          lucchetti.remove(lucc[nDomanda]);
          const aperto = icona('🔓', 0.16, '#ffffff', COLORI.verde); aperto.position.copy(lucc[nDomanda].position); lucchetti.add(aperto);
          if (tintan) tintan.fai('arrabbiato');
          await attesa(1.3);
          muro.remove(area);
          nDomanda++;
          if (nDomanda < domande.length) domanda();
          else { tintan && tintan.fai('amico'); ctx.fine({ stelle: errori <= 2 ? 3 : errori <= 5 ? 2 : 1 }); }
        } else {
          errori++; tentativo++; sfx.bump(); b.userData.attivo(false);
          if (tintan) tintan.fai('ride');
          ctx.dici('Ah ah, no! Riprovate.');
        }
      }, { larghezza: 1.2, colore: [COLORI.viola, COLORI.blu, COLORI.arancio][i], W: 1024, dim: 0.95 });
      b.userData.giusta = r.giusta; // (serve alle prove automatiche)
      b.position.y = 0.12 - i * 0.21;
      area.add(b);
    });
  }
  return { update() {}, prova: { carte, gira, domande, fase: () => fase, area: () => muro.userData.area } };
}
