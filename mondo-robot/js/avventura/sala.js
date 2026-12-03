// LA SALA DEI RICORDI: il riepilogo del percorso, dentro il gioco.
// Tutto intorno ci sono i "ricordi" (contenuti.js → RICORDI): si toccano e Fred li racconta.
// Al centro: scintille, stelle e distintivi raccolti, e il pulsante per giocare ancora.
import * as THREE from 'three';
import { pannello, pulsante, COLORI } from './ui3d.js';
import { RICORDI, ZONE } from './contenuti.js';

export function costruisciSala(mondo, { stato, racconta, giocaAncora, piazza }) {
  const zona = mondo.zone.sala;
  const g = mondo.ricordi;
  g.clear();
  const fatte = stato.zoneFatte || [];
  RICORDI.forEach((r, i) => {
    const a = (i / RICORDI.length) * Math.PI * 2 + Math.PI / RICORDI.length;
    const acceso = !r.zona || fatte.includes(r.zona);
    const p = pannello({
      emoji: r.emoji, titolo: r.titolo,
      testo: acceso ? r.testo : 'Questo ricordo si accende quando completate la zona: ' + (ZONE.find((z) => z.id === r.zona)?.nome || ''),
      larghezza: 1.05, colore: acceso ? COLORI.giallo : COLORI.grigio, sfondo: acceso ? '#fffdf3' : '#e9ebf0', dim: 0.85,
    });
    const sostegno = new THREE.Group();
    sostegno.position.set(Math.sin(a) * 3.3, 0, Math.cos(a) * 3.3);
    sostegno.rotation.y = a + Math.PI; // guarda il centro
    p.position.y = 1.45;
    sostegno.add(p);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.45 - p.userData.altezza / 2, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    base.position.y = (1.45 - p.userData.altezza / 2) / 2; sostegno.add(base);
    p.userData.clic = () => racconta(r.titolo + '. ' + (acceso ? r.testo : 'Questo ricordo è ancora spento.'));
    p.userData.sopra = (s) => p.scale.setScalar(s ? 1.05 : 1);
    g.add(sostegno);
  });
  // al centro: il bottino e i pulsanti
  const centro = new THREE.Group(); centro.position.set(0, 0, -0.9); g.add(centro);
  const stelle = ZONE.reduce((n, z) => n + (stato.stelle?.[z.id] || 0), 0);
  const badge = (stato.badge || []).length ? stato.badge.map((b) => '🏅 ' + b).join('\n') : 'Ancora nessun distintivo: giocate le missioni!';
  const riepilogo = pannello({ emoji: '🏆', titolo: `${fatte.length} scintille su ${ZONE.length} · ⭐ ${stelle}`, testo: badge, larghezza: 1.0, colore: COLORI.giallo, dim: 0.85 });
  riepilogo.position.y = 1.55; centro.add(riepilogo);
  const ancora = pulsante('🔄 Gioca ancora', giocaAncora, { larghezza: 0.48, colore: COLORI.viola });
  ancora.position.set(0.26, 1.55 - riepilogo.userData.altezza / 2 - 0.12, 0);
  const casa = pulsante('⛲ Piazza', piazza, { larghezza: 0.4, colore: COLORI.verde, chiaro: true });
  casa.position.set(-0.26, ancora.position.y, 0);
  centro.add(ancora, casa);
  // il riepilogo si guarda arrivando dalla piazza
  centro.rotation.y = 0;
  return zona;
}
