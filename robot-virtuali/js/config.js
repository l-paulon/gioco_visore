// CONFIGURAZIONE della sezione "Gioca coi nostri robot virtuali".
// Percorsi (relativi alla pagina html di questa cartella) delle pagine dei robot costruiti nel laboratorio.
// Se le tirocinanti consegnano una nuova versione di Fred o Tintan, basta sostituire il file in robot-vr/lab/.
export const ROBOT_LABORATORIO = {
  binot: { file: '../robot-vr/lab/binot.html', nome: 'Binot', colore: '#ff7a3d' },
  galaxine: { file: '../robot-vr/lab/galaxine.html', nome: 'Galaxine', colore: '#0f9b8e' },
  fred: { file: '../robot-vr/lab/fred.html', nome: 'Fred', colore: '#3d8bff' },
  tintan: { file: '../robot-vr/lab/tintan.html', nome: 'Tintan', colore: '#5a5f6e' },
};
// dove sono i moduli già pronti (servono solo dove i moduli "blob:" sono bloccati, come negli artifact)
// AZIONI CHE I BAMBINI POSSONO FAR FARE AI ROBOT (le altre delle pagine del laboratorio restano escluse).
// Escluse apposta: Galaxine "chiama la mamma" e "momento difficile" (un bambino può aspettarsi davvero la mamma
// o sentirsi preso in carico da un robot), "riconosce il volto" e le "telecamere che vedono tutto" di Binot
// (meglio non far credere che il gioco guardi o riconosca chi gioca).
export const AZIONI_PERMESSE = {
  binot: ['ciao', 'vola', 'lego', 'aiuta', 'danza'],
  galaxine: ['ciao', 'barzelletta', 'vola', 'atterra', 'decolla'],
  fred: ['ciao', 'pollice', 'salta', 'vola', 'danza'],
  tintan: ['ride', 'corre', 'dispetto', 'arrabbiato', 'amico'],
};
export const MODULI_PRONTI = null; // es. { binot: 'js/lab-moduli/binot.js', ... }
export const CHIAVE_SALVATAGGIO = 'robotVirtuali.torre.v1';
