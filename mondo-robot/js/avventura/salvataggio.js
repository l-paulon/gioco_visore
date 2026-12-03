// SALVATAGGIO: i progressi restano nel browser del visore (o del PC) anche se si chiude tutto.
// "Nuova avventura" azzera le zone completate ma ricorda cosa si è già visto, così i contenuti cambiano.
const CHIAVE = 'mondoRobot.avventura.v1';
const VUOTO = () => ({ zoneFatte: [], badge: [], stelle: {}, livelli: {}, visti: {}, recenti: {}, partite: 0, finale: false, salaVista: false, iniziata: false });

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
export function nuovaAvventura() {
  scrivi((s) => { s.zoneFatte = []; s.badge = []; s.stelle = {}; s.finale = false; s.salaVista = false; s.iniziata = true; s.partite = (s.partite || 0) + 1; });
}
export function cancellaTutto() {
  stato = VUOTO();
  try { localStorage.removeItem(CHIAVE); } catch { /* niente */ }
}
// livello di un minigioco: cresce ogni volta che lo vinci, così rigiocando è un po' più difficile
export const livello = (gioco) => leggi().livelli[gioco] || 1;
export function vinto(gioco, zona, stelle, badge) {
  scrivi((s) => {
    s.livelli[gioco] = Math.min(5, (s.livelli[gioco] || 1) + 1);
    if (!s.zoneFatte.includes(zona)) s.zoneFatte.push(zona);
    s.stelle[zona] = Math.max(s.stelle[zona] || 0, stelle);
    if (badge && !s.badge.includes(badge)) s.badge.push(badge);
  });
}
