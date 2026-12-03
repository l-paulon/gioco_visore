// I SENSORI DEI ROBOT VERI, spiegati in breve (per i pannelli del simulatore).
// Se volete cambiare o aggiungere qualcosa, basta modificare questo file.
export const SENSORI = {
  emo: {
    intro: 'Un piccolo robot da scrivania con le cuffie. Toccate i pulsanti per provare i suoi sensori.',
    movimento: true,
    lista: [
      { nome: '📷 Telecamera', testo: 'Vede e riconosce le facce delle persone che conosce.' },
      { nome: '🎤 Microfoni', testo: 'Sente la voce e la musica: quando parte una canzone si mette a ballare.' },
      { nome: '✋ Sensore di tocco', testo: 'Sulla testa: capisce quando lo accarezzi.' },
      { nome: '⚠️ Sensori di bordo', testo: 'Sotto i piedi: si accorge del bordo del tavolo e non cade.' },
    ],
  },
  loona: {
    intro: 'Una cucciola robot con le ruote. Gioca, insegue la palla e si può programmare.',
    movimento: true,
    lista: [
      { nome: '📷 Telecamera', testo: 'Riconosce le facce, i gesti e i suoi giocattoli.' },
      { nome: '🎤 Microfoni', testo: 'Ascolta i comandi a voce, come un cagnolino.' },
      { nome: '✋ Sensore di tocco', testo: 'Sulla testa: le piacciono le carezze.' },
      { nome: '⚠️ Sensori di bordo', testo: 'Si accorge dei gradini e del bordo del tavolo.' },
    ],
  },
  aibi: {
    intro: 'Un robottino da tenere in tasca o agganciato ai vestiti. Non cammina: guarda, ascolta e risponde.',
    movimento: false,
    lista: [
      { nome: '📷 Telecamera', testo: 'Riconosce le facce e prova a capire le emozioni.' },
      { nome: '🎤 Microfoni', testo: 'Ascolta la voce e risponde.' },
      { nome: '✋ Sensori di tocco', testo: 'Sente le carezze sulla testa.' },
      { nome: '🖥️ Schermo', testo: 'Gli occhi sono uno schermo: mostrano le sue emozioni.' },
    ],
  },
};
