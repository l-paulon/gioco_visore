# L’avventura nel mondo dei robot

Si apre da `mondo-robot/avventura.html`. Dalla piazza dei personaggi c'è il pulsante **🏝️ Inizia l’avventura**.

È un'isola da esplorare. Si incontrano i robot, si fanno le missioni (minigiochi) e si recuperano le quattro
scintille rubate da Tintan. Alla fine Tintan diventa amico, Fred arriva dallo spazio e si apre la
**Sala dei ricordi**: il riepilogo di tutto il percorso, dentro il gioco.

## Dove si gioca

| | Come ci si muove | Come si tocca |
|---|---|---|
| **PC / LIM** | clic sul prato per camminare, trascinare per girarsi, tasti W A S D | clic |
| **Quest in VR** | si punta il prato e si preme il grilletto (teletrasporto); levetta destra/sinistra per girarsi | grilletto o pizzico con le mani |
| **Quest in realtà mista** | l'isola diventa un plastico sul tavolo, nella stanza vera | si tocca il cartellino di una zona: la missione compare nella stanza, a grandezza naturale |

Nel visore: aprite la pagina nel browser del Quest, scegliete *Nel visore (VR)* oppure *Realtà mista*, poi
*Nuova avventura*. La realtà mista va bene agli eventi: chi guarda vede il plastico e la stanza, e chi gioca
non perde mai l'equilibrio.

## Le tre modalità del menu

- **Continua**: riprende da dove eravate rimasti. I progressi restano salvati nel browser del dispositivo, anche se
  si chiude tutto.
- **Nuova avventura**: azzera le zone fatte, ma il gioco **ricorda cosa è già uscito**: regole, domande, coppie del
  memory e percorsi saranno diversi. Rigiocando, le missioni diventano anche un po' più difficili.
- **Modalità evento**: tutte le zone sono aperte e si gioca in qualsiasi ordine. Se nessuno tocca niente per 90
  secondi (4 minuti durante una missione), il gioco ricomincia da solo per il visitatore successivo. Alla piazza
  c'è anche il pulsante *🔄 Nuovo giocatore*.

## Le zone e le missioni (sempre diverse)

| Zona | Robot | Missione | Cosa cambia ogni volta |
|---|---|---|---|
| 🎵 Bosco dei circuiti | EMO | **Acchiappa le note**: gioco di movimento. Si toccano solo le cose che rispettano la regola, e la regola cambia durante il gioco | 3 regole pescate tra 11; velocità e numero di note crescono |
| 🦴 Prato di Loona | Loona | **Carte di programmazione**: Loona in miniatura va all'osso | percorsi generati e controllati dal computer; dal 3° livello servono le carte “Ripeti” |
| 🐞 Officina volante | Binot e Galaxine | **Trova l'errore** (debug): una carta è sbagliata, si tocca per cambiarla | 3 programmi generati, con un bug ogni volta in un punto diverso |
| 🏰 Fortezza di Tintan | Tintan | **Memory e quiz**: “parte del robot ↔ cosa fa”, poi 3 domande che aprono i lucchetti | coppie e domande pescate tra quelle non ancora uscite |
| 🏆 Sala dei ricordi | Fred | Riepilogo del corso: si tocca un ricordo e Fred lo racconta | i ricordi si “accendono” con le zone completate |

Nella storia le zone si aprono una alla volta; il faro giallo indica dove andare. Si può uscire da una missione
in qualsiasi momento (✖ Esci): le zone già completate restano completate.

## Usarlo per altre occasioni: un solo file da cambiare

Tutti i testi sono in `js/avventura/contenuti.js`:
- `INTRO` e `FINALE`: le battute della storia;
- `ZONE`: nome, colori, dialoghi e distintivo di ogni zona;
- `REGOLE_NOTE`, `COPPIE`, `DOMANDE`: i contenuti dei minigiochi. Più sono, meno si ripetono;
- `RICORDI`: i pannelli della Sala dei ricordi (il riepilogo del percorso).

Per un altro corso basta riscrivere domande, coppie e ricordi.

## File

```
avventura.html                 la pagina (menu, barra, sottotitoli)
js/avventura/
  contenuti.js                 TUTTI I TESTI (da cambiare per altre occasioni)
  main.js                      avvio, storia, finale, VR / realtà mista, modalità evento
  mondo.js                     l'isola: zone, ambienti che cambiano, cose che volano, faro
  input.js                     mouse, tastiera, controller, mani, teletrasporto
  missioni.js                  apre e chiude le missioni (il “palco” davanti a chi gioca)
  minigiochi/note.js · carte.js · errore.js · memoria.js
  griglia.js                   generatore di percorsi (con verifica) per carte ed errore
  sala.js                      la Sala dei ricordi
  casuale.js · salvataggio.js  pesca senza ripetere, progressi salvati
  ui3d.js · pezzi.js           pannelli, pulsanti, robottini, coriandoli
```

I robot non vengono modificati: EMO, Loona e AIBI arrivano da `robot-vr`. Binot, Galaxine, Fred e Tintan arrivano
dalle loro pagine del laboratorio (`robot-vr/lab/*.html`). Se le tirocinanti consegnano una versione nuova di Fred
o di Tintan, basta sostituire il file in `robot-vr/lab/`: il gioco la prende da solo.
