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
export const MODULI_PRONTI = null; // es. { binot: 'js/lab-moduli/binot.js', ... }
export const CHIAVE_SALVATAGGIO = 'robotVirtuali.torre.v1';
