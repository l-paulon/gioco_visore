// LIVELLI DELLA MISSIONE "Fred contro Tintan".
// La pagina missione.html fa girare il gioco "I tre amici robot" SENZA modificarlo: con l'import map
// sostituisce robot-vr/js/levels.js con questo file. Qui si cambiano solo i livelli e il testo iniziale;
// robot, direzioni e tutto il resto arrivano dal file originale.
// Le soluzioni sono state controllate con una simulazione delle regole del gioco: arrivano al tesoro,
// usano sia L sia R, e con una sola direzione di curva servirebbero più carte di "max".
export { ROBOTS, DIRS, DIR_VEC } from '../../robot-vr/js/levels.js';

export const INTRO = 'Tintan, il robot dispettoso, ha messo muri dappertutto! Fred chiede aiuto: metti in fila le carte per guidare i tre amici, poi premi Via!';

const TURNS = ['F', 'L', 'R'];
const LOOPS = ['F', 'L', 'R', 'REP2', 'REP3', 'REP4', 'END'];

export const MISSIONE = [
  { robot: "emo", size: [5, 5], start: { x: 0, z: 4, dir: "N" }, goal: { x: 2, z: 1 }, walls: [[0, 1], [1, 3], [3, 2]], cards: TURNS, max: 8,
    intro: "Tintan ha messo dei muri sulla strada di EMO! Gira a destra e poi a sinistra per prendere la nota.",
    hint: "Due passi avanti, destra, due passi, sinistra, un passo.",
    solution: ["F", "F", "R", "F", "F", "L", "F"] },
  { robot: "loona", size: [5, 5], start: { x: 4, z: 4, dir: "N" }, goal: { x: 1, z: 0 }, walls: [[4, 1], [3, 3], [1, 2]], cards: TURNS, max: 11,
    intro: "Tintan ha nascosto l'osso di Loona dietro i muri. Fred dice: prima si gira a sinistra!",
    hint: "Due passi, sinistra, due passi, destra, due passi, sinistra, un passo.",
    solution: ["F", "F", "L", "F", "F", "R", "F", "F", "L", "F"] },
  { robot: "aibi", size: [6, 6], start: { x: 0, z: 5, dir: "E" }, goal: { x: 4, z: 1 }, walls: [[3, 5], [2, 3], [5, 3], [3, 0]], cards: TURNS, max: 10,
    intro: "Che confusione: Tintan ha sparpagliato i muri! Aiuta AIBI ad arrivare alla stella.",
    hint: "Un passo, sinistra, quattro passi, destra, tre passi.",
    solution: ["F", "L", "F", "F", "F", "F", "R", "F", "F", "F"] },
  { robot: "emo", size: [6, 6], start: { x: 0, z: 5, dir: "N" }, goal: { x: 3, z: 1 }, walls: [[0, 2], [1, 1], [2, 4], [3, 3], [4, 1], [4, 3]], cards: LOOPS, max: 8,
    intro: "Tintan ha costruito una scala di muri. Fred ha un'idea: usa la carta Ripeti!",
    hint: "Ripeti 3: avanti, destra, avanti, sinistra. Fine ripeti. Poi avanti.",
    solution: ["REP3", "F", "R", "F", "L", "END", "F"] },
  { robot: "aibi", size: [6, 6], start: { x: 0, z: 5, dir: "N" }, goal: { x: 4, z: 0 }, walls: [[1, 4], [0, 1], [3, 3], [3, 0], [5, 1], [1, 2]], cards: LOOPS, max: 9,
    intro: "Ultima missione! Supera la scala di Tintan con un Ripeti e diventer\u00e0 vostro amico.",
    hint: "Ripeti 2: avanti avanti, destra, avanti avanti, sinistra. Fine ripeti. Poi avanti.",
    solution: ["REP2", "F", "F", "R", "F", "F", "L", "END", "F"] },
];

// Per aggiungere i livelli dei tirocinanti (file robot-vr/js/livelli-nuovi.js):
//   1. in cima: import { NUOVI } from '../../robot-vr/js/livelli-nuovi.js';
//   2. qui sotto: export const LEVELS = [...MISSIONE, ...NUOVI];
export const LEVELS = [...MISSIONE];
