# Il mondo dei robot

Impalcatura del nuovo gioco: una **piazza in realtà virtuale** dove stanno insieme, ognuno sul suo piedistallo,
tutti i personaggi del progetto. Si tocca un personaggio (clic sul PC, grilletto o pizzico nel visore) e lui
parla, balla, salta o fa le sue azioni.

**Non modifica niente di quello che esiste già**: i robot vengono presi così come sono.
- EMO, Loona e AIBI arrivano da `robot-vr/js/robots/` (gli stessi del gioco "I tre amici robot").
- Binot e Galaxine arrivano dalle loro pagine del laboratorio (`robot-vr/lab/binot.html`, `galaxine.html`):
  il gioco legge la pagina e costruisce il robot, senza aprirla e senza cambiarla.
- Fumetti e voce sono quelli del laboratorio (`robot-vr/lab/common.js`).

## La storia: "Fred contro Tintan"

Fred (l'eroe) e Tintan (il cattivo) li ha inventati e disegnati un bambino della classe.
Nella piazza ci sono tre pulsanti (in VR davanti a te, sul PC anche nella barra in alto):

1. **🏝️ Avventura** – apre `avventura.html`: l'isola da esplorare con le missioni e la Sala dei ricordi
   (vedi `AVVENTURA-LEGGIMI.md`). La piazza resta la “lobby” con i personaggi in 3D.
2. **🚀 Missione** – apre `missione.html`: il gioco "I tre amici robot" con 5 livelli nuovi a tema Tintan
   (`js/livelli-missione.js`). Il gioco originale NON viene modificato: un'import map sostituisce solo il file dei
   livelli, e i progressi si salvano a parte. Le soluzioni dei livelli sono state verificate con una simulazione.
3. **🎉 Festa finale** – Tintan diventa amico, tutti ballano, coriandoli.

Le battute si cambiano in `js/storia.js`. I livelli dei tirocinanti si aggiungono in fondo a `js/livelli-missione.js`.

## File

```
index.html            schermata iniziale di tutto il progetto (nella cartella principale, fuori da qui)
serve.ps1             server locale per provare tutto il progetto (nella cartella principale)
mondo-robot/
  index.html          la piazza VR
  disegna.html        il bambino disegna (o fotografa) il suo personaggio
  js/personaggi.js    ELENCO DEI PERSONAGGI: l'unico file da modificare per aggiungerne
  js/adattatori.js    come ogni tipo di personaggio entra nella piazza
  js/main.js          scena, piedistalli, pulsanti della storia, tocco con mouse e controller, pulsante VR
  js/storia.js        le scene della storia e la festa finale
  js/livelli-missione.js  i livelli della missione
  missione.html       il gioco a carte con i livelli della missione (riusa robot-vr senza modificarlo)
  personaggi/         qui vanno i PNG dei disegni dei bambini
```

## Aggiungere un personaggio (una riga in `js/personaggi.js`)

- **Robot dei tirocinanti** (Fred migliorato, Tintan): sono pagine del laboratorio. Mettete il file in `robot-vr/lab/`
  e nell'elenco cambiate il posto `in-arrivo` in:
  `{ tipo: 'laboratorio', file: '../robot-vr/lab/tintan.html', nome: 'Tintan', colore: '#5a5f6e' }`.
  La pagina funziona anche da sola nel laboratorio (`robot-vr/lab/tintan.html`).
- **Personaggio disegnato dal bambino**: si apre `disegna.html`, si disegna (o si carica la foto del disegno su
  carta: il bianco del foglio diventa trasparente), si scrivono nome e frase e si preme *Mettilo nel mondo dei
  robot*. Compare sul piedistallo rosa **su quel dispositivo**. Per vederlo ovunque, anche nel visore:
  *Scarica il PNG*, mettetelo in `mondo-robot/personaggi/` e scrivete nella sua riga `file: 'personaggi/<nome>.png'`.
  Per avere più disegni, copiate la riga del disegno una volta per ogni bambino, ognuna con il suo `file`.
- **Un altro robot di "I tre amici robot"**: `{ tipo: 'amico', robot: 'emo', nome: 'EMO', colore: '#8b5cf6', frasi: [...] }`.

Campi utili: `altezza` (metri sul piedistallo, di solito 0.8), `frasi` (dette a turno quando si tocca il personaggio).

## Provare sul PC

Dalla cartella principale del progetto (non da `robot-vr`):

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

poi apri http://localhost:8080 (schermata iniziale) oppure http://localhost:8080/mondo-robot/.
Su Mac/Linux: `python3 -m http.server 8080` dalla cartella principale. Serve internet (Three.js arriva da jsDelivr).
Per provare la VR senza visore: estensione di Chrome *Immersive Web Emulator*.

## Prossimi passi (idee)

- La storia: il Glitch arriva nella piazza e "rompe" i piedistalli; si entra nei livelli per aggiustarli.
- Collegare i livelli dei tirocinanti (`robot-vr/js/livelli-nuovi.js`) a un pulsante della piazza.
- Usare i modelli `.glb` dei robot quando ci saranno (vedi `robot-vr/models/LEGGIMI.md`).
