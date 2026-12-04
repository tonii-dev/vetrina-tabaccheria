# Vetrina Tabaccheria

App a schermo intero per il secondo monitor della tabaccheria: ultime estrazioni di Lotto, 10eLotto e SuperEnalotto, jackpot, ritardatari, frequenti, cadenze e numero del giorno con la smorfia.

## Uso quotidiano
Apri l'indirizzo GitHub Pages della repository con Chrome o Edge (oppure il file `index.html` della build, con un doppio clic).
Impostazioni, estrazioni aggiunte e foto restano salvate nel browser del computer che usi.
- `#vetrina` (predefinito) = schermo per i clienti; `#config` = configurazione.
- Sulla vetrina: frecce per cambiare schermata, Spazio pausa, F schermo intero, C configurazione.
- Configurazione e vetrina aperte in due finestre restano sincronizzate.

## Le tue schermate
In configurazione › «Le tue schermate» crei promozioni, annunci, listini, locandine, schede di Calcio a 5 (partite, classifica, risultati), pagine social con QR e pagine web (anche YouTube, post Instagram, pagine Facebook) con foto, colori e programmazione (date, giorni, fascia oraria, quante volte per giro). Le foto restano nel browser (IndexedDB) e finiscono nel backup.

## Dati
- Archivio incluso fino al 1° dicembre 2026 (Lotto: ultime 1000 estrazioni + ritardi/record calcolati sullo storico dal 1939; SuperEnalotto dal 2006).
- Nuove estrazioni: a mano (incollando il testo dei risultati) o in automatico da due archivi pubblici su GitHub (modificabili in configurazione).
- Il jackpot va inserito a mano a ogni concorso.

## Calcio a 5 automatico (LND Campania)
Ogni giorno la GitHub Action `.github/workflows/calcio.yml` legge i comunicati ufficiali C5 della LND Campania (`scripts/calcio/lnd.mjs`, impostazioni in `scripts/calcio/config.json`) e aggiorna `data/calcio-girone-f.json`: calendario, risultati e classifica (calcolata, con scontri diretti e penalizzazioni da `config.json`). La vetrina legge il file da `raw.githubusercontent.com`, quindi non serve ripubblicare il sito.
- Le sei schermate della Polisportiva (prossima partita, ultimo risultato, classifica, forma e numeri, giornata del girone, calendario) stanno in `src/scenes/club.jsx` e si alternano con quelle del Lotto. Compaiono da sole quando hanno qualcosa da mostrare (regole in `src/club/club.js`). Impostazioni nella scheda «Polisportiva» della configurazione: frase, orario, campo, correzioni partita per partita, risultato appena giocato.
- Stemmi: `public/squadre/*.png` (ridotti a 256 px dagli originali in `squadre/`), abbinati ai nomi in `src/club/club.js`.
- Nella schermata personalizzata Calcio a 5 resta l'opzione «Aggiornamento automatico» › «Prendi i dati in automatico», per chi preferisce una sola schermata riassuntiva.
- Nuova stagione: aggiorna in `config.json` la pagina dei comunicati (`listPage`) e il PDF del calendario (`calendar`), poi avvia l'Action a mano con «Rileggi tutti i comunicati».
- In locale: `node scripts/calcio/lnd.mjs` (serve `pdftotext`, pacchetto poppler).

## Sviluppo
```
npm install
npm run dev      # sviluppo
npm run build    # crea dist/index.html, un unico file autonomo
python3 scripts/gen_seed.py storico.txt estrazioni.json src/data/seed.js   # rigenera l'archivio incluso
```
Stack: React 18, Tailwind CSS 4, Three.js, Framer Motion, Vite (single-file).

## Pubblicazione
Ogni push su `main` ricostruisce e pubblica il sito su GitHub Pages (`.github/workflows/deploy.yml`).
Una tantum: Settings › Pages › Build and deployment › Source = **GitHub Actions**.
