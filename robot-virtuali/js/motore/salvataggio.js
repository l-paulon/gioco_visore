// SALVATAGGIO: i progressi restano nel browser (PC o visore) anche se si chiude tutto.
// "Nuova partita" azzera i piani superati ma ricorda cosa si è già visto, così sfide e domande cambiano.
import { CHIAVE_SALVATAGGIO as CHIAVE } from '../config.js';
const VUOTO = () => ({ piani: {}, livelli: {}, visti: {}, recenti: {}, partite: 0, finale: false, iniziata: false });

let stato = null;
export function leggi() {
  if (stato) return stato;
  try { stato = { ...VUOTO(), ...JSON.parse(localStorage.getItem(CHIAVE) || '{}') }; } catch { stato = VUOTO(); }
  return stato;
}
export function scrivi(fn) {
  const s = leggi();
  fn(s);
  try { localStorage.setItem(CHIAVE, JSON.stringify(s)); } catch { /* memoria piena o bloccata: si gioca lo stesso */ }
  return s;
}
export function nuovaPartita() {
  scrivi((s) => { s.piani = {}; s.finale = false; s.iniziata = true; s.partite = (s.partite || 0) + 1; });
}
export function cancellaTutto() {
  stato = VUOTO();
  try { localStorage.removeItem(CHIAVE); } catch { /* niente */ }
}
export const superato = (piano) => !!leggi().piani[piano];
// livello di una sfida: sale ogni volta che la si vince (rigiocando è più difficile)
export const livello = (sfida) => leggi().livelli[sfida] || 1;
export function vinto(piano, stelle, sfide = []) {
  scrivi((s) => {
    for (const k of sfide) s.livelli[k] = Math.min(5, (s.livelli[k] || 1) + 1);
    s.piani[piano] = { stelle: Math.max(stelle, s.piani[piano]?.stelle || 0) };
  });
}
