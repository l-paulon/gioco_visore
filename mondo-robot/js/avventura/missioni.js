// LE MISSIONI: quando si tocca "▶ Missione" in una zona, davanti a chi gioca compare il "palco"
// del minigioco, con il robot della zona accanto. Alla fine: stelle, scintilla e si torna a esplorare.
// Nel visore e sul PC il palco sta nella zona; nella realtà mista compare nella stanza, a grandezza naturale.
import * as THREE from 'three';
import { pannello, pulsante, scrittaVolante } from './ui3d.js';
import { attesa, coriandoli, sfx } from './pezzi.js';
import { livello, vinto } from './salvataggio.js';
import * as note from './minigiochi/note.js';
import * as carte from './minigiochi/carte.js';
import * as errore from './minigiochi/errore.js';
import * as memoria from './minigiochi/memoria.js';

export const GIOCHI = { note, carte, errore, memoria };

export class Missioni {
  constructor({ scena, camera, comandi, mondo }) {
    Object.assign(this, { scena, camera, comandi, mondo });
    this.palco = new THREE.Group();
    this.attiva = null;
    this.scritte = [];
    this.alTermine = null; // (zona, vinta) => {}
  }
  get modalita() { return this.comandi.modalita; }

  async avvia(zona, personaggi) {
    if (this.attiva) return;
    this.attiva = zona;
    const c = this.comandi;
    c.teletrasporto = false;
    // dove mettere il palco
    let piedi, yaw;
    if (this.modalita === 'ar') {
      piedi = c.piedi(); yaw = c.sguardo();
      this.mondo.isola.visible = false;
    } else {
      piedi = zona.stazione.clone(); yaw = zona.yaw;
      c.vaiA(piedi, yaw);
    }
    if (this.modalita === 'pc') {
      // sul PC ci si mette un passo indietro e si guarda un po' in basso, così si vede tutto il tavolo
      const indietro = new THREE.Vector3(0, 0, 0.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      c.rig.position.copy(piedi).add(indietro);
      this.sguardoPC(-0.15);
    }
    this.palco.position.copy(piedi); this.palco.rotation.set(0, yaw, 0);
    // durante la missione il cartello e il faro della zona non servono (starebbero davanti)
    zona.cartello.visible = false;
    this.faroPrima = this.mondo.faro.visible; this.mondo.faro.visible = false;
    this.scena.add(this.palco);
    c.registra(this.palco);

    // il robot della zona (e l'aiutante) vengono accanto al palco
    this.guida = personaggi[zona.def.personaggio];
    this.aiutante = zona.def.aiutante ? personaggi[zona.def.aiutante] : null;
    this.metti(this.guida, 1.0, -1.15);
    if (this.aiutante) this.metti(this.aiutante, -1.0, -1.15);

    // presentazione
    const def = zona.def, giaFatta = this.mondo.zoneFatte?.includes(def.id);
    const intro = pannello({ emoji: def.emoji, titolo: def.nome, testo: def.ciao.join(' ') + (giaFatta ? '\n(Rigiochi: sarà un po’ più difficile e diverso!)' : ''), larghezza: 1.0, colore: def.colore, dim: 0.85 });
    intro.position.set(0, 1.55, -1.25);
    this.palco.add(intro);
    const gioca = pulsante('▶ Gioca!', () => this.inizia(zona), { larghezza: 0.45, colore: def.colore });
    gioca.position.set(0.25, intro.position.y - intro.userData.altezza / 2 - 0.12, -1.24);
    const esci = pulsante('✖ Esci', () => this.chiudi(false), { larghezza: 0.32, colore: '#5a5f6e', chiaro: true });
    esci.position.set(-0.25, gioca.position.y, -1.24);
    this.palco.add(gioca, esci);
    this.dicono(def.ciao);
  }
  // sul PC: quanto guardare in basso (ogni minigioco sceglie)
  sguardoPC(pitch) { if (this.modalita === 'pc') { this.comandi.pitch = pitch; this.comandi.applicaSguardo(); } }
  metti(p, x, z) {
    if (!p) return;
    this.palco.add(p.gruppo);
    p.gruppo.position.set(x, 0, z);
    p.gruppo.rotation.set(0, Math.atan2(-x, -z), 0); // girato verso chi gioca
  }
  async dicono(frasi) {
    const turno = (this.turno = (this.turno || 0) + 1);
    for (const f of frasi) {
      if (turno !== this.turno || !this.attiva) return;
      this.guida && this.guida.parla(f);
      await attesa(Math.max(2.5, f.length * 0.065));
    }
  }
  svuota() {
    for (const o of [...this.palco.children]) if (o !== this.guida?.gruppo && o !== this.aiutante?.gruppo) this.palco.remove(o);
  }

  inizia(zona) {
    this.turno++;
    this.svuota();
    const def = zona.def;
    const ctx = {
      palco: this.palco, livello: livello(def.gioco), zona: def, modalita: this.modalita,
      guida: this.guida, aiutante: this.aiutante,
      dici: (t) => this.guida && this.guida.parla(t),
      mani: () => this.comandi.mani(),
      camera: this.camera,
      sguardoPC: (p) => this.sguardoPC(p),
      // scritta che vola via (posizione nel palco)
      scritta: (testo, pos, colore) => { const p = this.palco.localToWorld(pos.clone()); this.scritte.push(scrittaVolante(this.scena, testo, p, colore)); },
      esci: () => this.chiudi(false),
      fine: (esito) => this.finito(zona, esito),
    };
    const esci = pulsante('✖ Esci', () => this.chiudi(false), { larghezza: 0.26, colore: '#5a5f6e', chiaro: true, dim: 1.1 });
    esci.position.set(-0.95, 0.55, -0.7); esci.rotation.y = 0.6;
    this.palco.add(esci);
    this.sguardoPC({ note: -0.02, carte: -0.5, errore: -0.5, memoria: -0.08 }[def.gioco] ?? -0.3);
    try { this.gioco = GIOCHI[def.gioco].crea(ctx); } catch (e) { console.error(e); this.chiudi(false); }
  }

  finito(zona, { stelle = 1 } = {}) {
    if (!this.gioco) return;
    this.gioco = null;
    this.svuota();
    this.sguardoPC(-0.15);
    const def = zona.def;
    const prima = !(this.mondo.zoneFatte || []).includes(def.id);
    vinto(def.gioco, def.id, stelle, def.badge);
    sfx.win(); sfx.star();
    coriandoli(this.palco, new THREE.Vector3(0, 1.7, -1.0), 120);
    const testo = (prima ? '✨ Avete recuperato una scintilla!\n' : '') + `Distintivo: ${def.badge}`;
    const p = pannello({ titolo: '⭐'.repeat(stelle) + '☆'.repeat(3 - stelle), testo, larghezza: 0.95, colore: def.colore, dim: 1.0 });
    p.position.set(0, 1.55, -1.25);
    const avanti = pulsante('Continua ▶', () => this.chiudi(true), { larghezza: 0.45, colore: def.colore });
    avanti.position.set(0, 1.55 - p.userData.altezza / 2 - 0.13, -1.24);
    this.palco.add(p, avanti);
    this.guida && this.guida.parla(def.grazie);
    this.guida && this.guida.festa && this.guida.festa();
    this.aiutante && this.aiutante.festa && this.aiutante.festa();
  }

  chiudi(vinta) {
    if (!this.attiva) return;
    const zona = this.attiva;
    this.attiva = null; this.gioco = null; this.turno++;
    this.svuota();
    this.scena.remove(this.palco);
    this.comandi.togli(this.palco);
    // i personaggi tornano a casa
    this.mondo.sistema(zona, this.guida);
    if (this.aiutante) this.mondo.sistema(zona, this.aiutante, zona.casa.clone().addScaledVector(zona.lato, -2.0));
    this.mondo.isola.visible = true;
    zona.cartello.visible = !!zona.def.ciao; // la piazza e la sala non hanno il cartello
    this.mondo.faro.visible = this.faroPrima;
    const c = this.comandi;
    c.teletrasporto = this.modalita !== 'ar';
    if (this.modalita === 'pc') { c.pitch = -0.12; c.applicaSguardo(); }
    if (this.alTermine) this.alTermine(zona, vinta);
  }

  update(dt, now) {
    for (let i = this.scritte.length - 1; i >= 0; i--) if (this.scritte[i].userData.anima(dt)) this.scritte.splice(i, 1);
    if (this.gioco && this.gioco.update) {
      try { this.gioco.update(dt, now); } catch (e) { console.error(e); }
    }
  }
}
