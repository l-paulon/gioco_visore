// IL FILMATO INIZIALE (fatto con il motore del gioco, niente video da scaricare).
// Sul PC: a schermo intero con le bande nere da cinema, dissolvenze tra le inquadrature, si salta quando si vuole.
// Nel visore: la vista di chi gioca non si muove mai (regola di comfort): il filmato va su un maxischermo nell'atrio.
import * as THREE from 'three';
import { FILMATO } from './testi.js';
import { pannello, pulsante } from '../motore/ui3d.js';
import { sfx } from '../motore/suoni.js';

const ALTEZZA = 6;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const liscia = (t) => t * t * (3 - 2 * t);

export class Filmato {
  constructor({ renderer, scena, camera, torre, personaggi, piani, comandi }) {
    Object.assign(this, { renderer, scena, camera, torre, personaggi, piani, comandi });
    this.cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 800);
    this.attivo = false;
    this.rt = new THREE.WebGLRenderTarget(1280, 720);
    // schermo per il visore (nell'atrio, in alto davanti all'ascensore)
    this.schermo = new THREE.Group();
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ map: this.rt.texture, toneMapped: false }));
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.32, 1.92, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d2433 }));
    cornice.position.z = -0.03; this.schermo.add(cornice, tela);
    this.schermo.position.set(0, 2.2, -4.6); this.schermo.visible = false;
    // il fulmine
    this.fulmine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 40, 6), new THREE.MeshBasicMaterial({ color: 0xff3045, transparent: true, opacity: 0.9 }));
    this.fulmine.visible = false;
  }
  get inVisore() { return this.comandi.modalita !== 'pc'; }

  // ---------- le inquadrature ----------
  // ogni inquadratura: durata, percorso della camera (da, a, guarda), e cosa succede intanto
  inquadrature() {
    const T = this.torre, antenna = v(2.6, 5 * ALTEZZA + 4, -6.4);
    return [
      { scena: 'torre', durata: 7, da: v(16, 2.5, 52), a: v(15, 9, 30), guarda: (t) => v(0, 8 + t * 10, -3.4) },
      { scena: 'glitch', durata: 8,
        camera: (t) => { const a = 0.9 + t * 0.9; return v(Math.sin(a) * 20, 24 + t * 4, -3.4 + Math.cos(a) * 20); }, guarda: () => v(0, 22, -3.4),
        evento: (t) => {
          // il fulmine colpisce l'antenna, poi i piani diventano rossi dall'alto verso il basso
          const lampo = t > 0.12 && t < 0.22;
          this.fulmine.visible = lampo && Math.random() < 0.7;
          this.fulmine.position.copy(antenna).add(v(0, 20, 0));
          T.emi.intensity = lampo && Math.random() < 0.5 ? 3 : 0.35;
          if (lampo && !this.tuono) { this.tuono = true; sfx.glitch(); }
          for (let k = 4; k >= 1; k--) if (t > 0.3 + (4 - k) * 0.12) { if (T.piani[k].fascia.userData.stato !== 'glitch') { T.illumina(k, 'glitch'); sfx.ronzio(); } }
        } },
      { scena: 'emo', durata: 6, da: v(8.5, ALTEZZA + 1.8, -3.0), a: v(6.2, ALTEZZA + 1.5, -3.6), guarda: () => v(0, ALTEZZA + 0.8, -4.2),
        inizio: () => { const b = this.piani[1]?.gioco.boss; if (b) { b.setTilt(1); this.piani[1].gioco.anteprima?.(); } } },
      { scena: 'tintan', durata: 6, da: v(7, 5 * ALTEZZA + 2.4, 1), a: v(5.2, 5 * ALTEZZA + 1.9, -2.2), guarda: () => v(1.6, 5 * ALTEZZA + 1.0, -5.6),
        inizio: () => {
          const t = this.personaggi.tintan, tetto = T.piani[5].arredi;
          this.tintanPrima = { genitore: t.gruppo.parent, pos: t.gruppo.position.clone() };
          tetto.add(t.gruppo); t.gruppo.position.set(1.6, 0, -5.6); t.guarda(tetto.localToWorld(v(5, 1, -1)));
          t.fai('ride', '');
        } },
      { scena: 'atrio', durata: 6, da: v(0, 1.65, 0.6), a: v(0, 1.55, -0.6), guarda: () => v(0, 1.0, -2.6),
        inizio: () => { this.personaggi.galaxine.dici('Ci serve qualcuno che capisca i robot!', 4); } },
    ];
  }

  // ---------- regia ----------
  async avvia() {
    const T = this.torre;
    this.attivo = true; this.saltato = false; this.tuono = false;
    this.cam.aspect = this.inVisore ? 16 / 9 : innerWidth / innerHeight; this.cam.updateProjectionMatrix();
    // notte
    this.cielo = [T.cieloMat.uniforms.alto.value.clone(), T.cieloMat.uniforms.basso.value.clone()];
    T.cieloMat.uniforms.alto.value.set('#070b22'); T.cieloMat.uniforms.basso.value.set('#2b2f5a');
    if (this.scena.fog) this.scena.fog.color.set('#2b2f5a');
    this.luci = [T.emi.intensity, T.sole.intensity]; T.emi.intensity = 0.35; T.sole.intensity = 0.2;
    T.piani.forEach((p, k) => { p.gruppo.visible = true; T.illumina(k, 'acceso'); });
    T.gruppo.add(this.fulmine);
    const el = document.getElementById('filmato');
    document.body.classList.add('cinema');
    if (this.inVisore) {
      T.piani[0].arredi.add(this.schermo); this.schermo.visible = true;
      const salta = pulsante('⏭ Salta', () => (this.saltato = true), { larghezza: 0.4, colore: '#5a5f6e', chiaro: true });
      salta.position.set(1.3, -1.15, 0.05); this.schermo.add(salta); this.comandi.registra(this.schermo);
    } else if (el) {
      el.hidden = false; el.classList.add('aperto');
      document.getElementById('filmatoSalta').onclick = () => (this.saltato = true);
    }
    for (const q of this.inquadrature()) {
      if (this.saltato) break;
      await this.dissolvi(1);
      this.q = q; this.t = 0; q.inizio && q.inizio();
      this.scriviDidascalia(FILMATO.find((f) => f.scena === q.scena)?.testo || '');
      this.posizionaCamera(0);
      await this.dissolvi(0);
      await this.aspetta(q.durata);
    }
    // titolo finale
    if (!this.saltato) {
      await this.dissolvi(1);
      this.q = null; this.scriviDidascalia('');
      this.titolo(true); sfx.vittoria();
      await this.aspetta(3);
      this.titolo(false);
    }
    await this.dissolvi(1);
    this.chiudi();
    if (el) { el.classList.remove('aperto'); el.hidden = true; }
    document.body.classList.remove('cinema');
  }
  chiudi() {
    const T = this.torre;
    this.attivo = false; this.q = null; this.fulmine.visible = false;
    T.cieloMat.uniforms.alto.value.copy(this.cielo[0]); T.cieloMat.uniforms.basso.value.copy(this.cielo[1]);
    if (this.scena.fog) this.scena.fog.color.copy(this.cielo[1]);
    T.emi.intensity = this.luci[0]; T.sole.intensity = this.luci[1];
    for (let k = 1; k <= 4; k++) T.illumina(k, 'glitch');
    T.mostraPiani(T.attuale);
    if (this.tintanPrima && this.tintanPrima.genitore) { this.tintanPrima.genitore.add(this.personaggi.tintan.gruppo); this.personaggi.tintan.gruppo.position.copy(this.tintanPrima.pos); }
    if (this.schermo.parent) this.schermo.parent.remove(this.schermo);
    this.schermo.children.slice(2).forEach((o) => this.schermo.remove(o));
    this.comandi.togli(this.schermo);
    const b = this.piani[1]?.gioco.boss; if (b) b.setTilt(0);
    this.dissolviSubito(0);
  }
  aspetta(sec) { return new Promise((r) => { this.fineAttesa = performance.now() + sec * 1000; this.risolvi = r; }); }
  // nero tra un'inquadratura e l'altra
  async dissolvi(a) {
    const el = document.getElementById('filmatoNero');
    this.neroTarget = a;
    if (el) el.style.opacity = a;
    await new Promise((r) => setTimeout(r, 450));
  }
  dissolviSubito(a) { const el = document.getElementById('filmatoNero'); if (el) el.style.opacity = a; this.neroTarget = a; }
  scriviDidascalia(testo) {
    const el = document.getElementById('filmatoTesto'); if (el) el.textContent = testo;
    if (this.inVisore) {
      this.schermo.children.filter((o) => o.userData.didascalia).forEach((o) => this.schermo.remove(o));
      if (testo) { const p = pannello({ testo, larghezza: 3.0, colore: 'rgba(0,0,0,0)', sfondo: 'rgba(10,12,25,0.85)', inchiostro: '#ffffff', dim: 1.0 }); p.position.set(0, -1.2, 0.04); p.userData.didascalia = true; this.schermo.add(p); }
    }
  }
  titolo(on) {
    const el = document.getElementById('filmatoTitolo'); if (el) el.hidden = !on;
    if (this.inVisore && on) this.scriviDidascalia('LA TORRE DEI ROBOT');
  }
  posizionaCamera(t) {
    const q = this.q; if (!q) return;
    const e = liscia(Math.min(1, t));
    const pos = q.camera ? q.camera(t) : q.da.clone().lerp(q.a, e);
    this.cam.position.copy(pos);
    this.cam.lookAt(q.guarda(e));
  }
  update(dt) {
    if (!this.attivo) return;
    if (this.q) {
      this.t += dt / this.q.durata;
      this.posizionaCamera(this.t);
      this.q.evento && this.q.evento(Math.min(1, this.t));
    }
    if (this.risolvi && (performance.now() >= this.fineAttesa || this.saltato)) { const r = this.risolvi; this.risolvi = null; r(); }
    // nel visore: l'immagine della camera del filmato va sullo schermo
    if (this.inVisore) {
      const xr = this.renderer.xr.enabled, prima = this.renderer.getRenderTarget();
      this.renderer.xr.enabled = false;
      this.renderer.setRenderTarget(this.rt);
      this.renderer.render(this.scena, this.cam);
      this.renderer.setRenderTarget(prima); // non null: nel visore il bersaglio è quello del visore
      this.renderer.xr.enabled = xr;
      this.schermo.children[1].material.color.setScalar(1 - (this.neroTarget || 0));
    }
  }
  // sul PC la scena si guarda dalla camera del filmato
  get cameraAttiva() { return this.attivo && !this.inVisore ? this.cam : null; }
}
