// REGIA: dissolvenze, cartelli con il nome del piano, posti da cui guardare.
// Regole (vedi il documento di design): non si sposta mai la vista di chi gioca a scatti;
// ogni cambio di posto o di scena passa per una breve dissolvenza al nero.
import * as THREE from 'three';
import { animate } from '../esterni.js';
import { pannello } from '../motore/ui3d.js';

export class Regia {
  constructor({ scena, camera, comandi }) {
    Object.assign(this, { scena, camera, comandi });
    // una sfera nera intorno agli occhi: funziona uguale sul PC e nel visore
    this.velo = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    this.velo.renderOrder = 9999; this.velo.visible = false; this.velo.userData.ignora = true;
    camera.add(this.velo);
    // il segno a terra del "posto giusto"
    this.orme = new THREE.Group();
    const anello = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 40), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85, depthWrite: false }));
    anello.rotation.x = -Math.PI / 2; anello.position.y = 0.02; this.orme.add(anello);
    const freccia = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 3), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    freccia.rotation.x = -Math.PI / 2; freccia.position.set(0, 0.03, -0.48); this.orme.add(freccia);
    this.orme.visible = false; scena.add(this.orme);
    this.cartello3d = new THREE.Group(); scena.add(this.cartello3d);
    this.tCartello = 0;
  }
  async buio(sec = 0.25) { this.velo.visible = true; const da = this.velo.material.opacity; await animate(sec, (p) => (this.velo.material.opacity = da + (1 - da) * p)); }
  async luce(sec = 0.35) { await animate(sec, (p) => (this.velo.material.opacity = 1 - p)); this.velo.visible = false; }
  async dissolvenza(fn, sec = 0.25) { await this.buio(sec); await fn(); await this.luce(sec + 0.1); }

  // porta chi gioca nel "posto" di una fase (punto nel mondo, yaw = dove guardare).
  // Sul PC si può alzare la camera (vista dall'alto per le griglie) e inclinarla.
  async posiziona(punto, yaw = 0, { pitchPC = -0.15, altezzaPC = 1.6, dolce = true } = {}) {
    const fai = () => {
      const c = this.comandi;
      c.vaiA(punto, yaw);
      if (c.modalita === 'pc') { this.camera.position.y = altezzaPC; c.pitch = pitchPC; c.applicaSguardo(); }
      this.orme.position.set(punto.x, punto.y, punto.z); this.orme.rotation.y = yaw;
      this.posto = { punto: punto.clone(), yaw };
    };
    if (dolce) await this.dissolvenza(fai); else fai();
  }
  // cartello con il nome del piano (come i nomi delle zone nei videogiochi): sul PC in HTML, nel visore in 3D
  cartello(titolo, sottotitolo = '') {
    const el = document.getElementById('cartello');
    if (el) {
      el.querySelector('b').textContent = titolo; el.querySelector('span').textContent = sottotitolo;
      el.classList.remove('vai'); void el.offsetWidth; el.classList.add('vai');
    }
    if (this.comandi.modalita !== 'pc') {
      this.cartello3d.clear();
      const p = pannello({ titolo, testo: sottotitolo, larghezza: 1.2, colore: '#ffd23f', sfondo: 'rgba(20,22,35,0.85)', inchiostro: '#ffffff', dim: 1.1 });
      const davanti = new THREE.Vector3(0, 0, -1.6).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion()));
      davanti.y = 0; davanti.setLength(1.6);
      const occhi = this.camera.getWorldPosition(new THREE.Vector3());
      p.position.copy(occhi).add(davanti); p.position.y = occhi.y + 0.25;
      p.lookAt(occhi.x, p.position.y, occhi.z);
      this.cartello3d.add(p); this.tCartello = 4;
    }
  }
  update(dt) {
    if (this.tCartello > 0) {
      this.tCartello -= dt;
      const p = this.cartello3d.children[0];
      if (p) p.material.opacity = Math.min(1, this.tCartello);
      if (this.tCartello <= 0) this.cartello3d.clear();
    }
    // il segno a terra compare solo se ci si è allontanati dal posto giusto
    if (this.posto) {
      const piedi = this.comandi.piedi();
      this.orme.visible = piedi.distanceTo(this.posto.punto) > 0.6;
    }
  }
}
