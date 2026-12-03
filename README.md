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
