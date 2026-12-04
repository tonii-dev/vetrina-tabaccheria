export const WHEELS = ['BA','CA','FI','GE','MI','NA','PA','RM','TO','VE','RN']
export const WHEEL_NAMES = { BA:'Bari', CA:'Cagliari', FI:'Firenze', GE:'Genova', MI:'Milano', NA:'Napoli', PA:'Palermo', RM:'Roma', TO:'Torino', VE:'Venezia', RN:'Nazionale' }
export const SCENES = {
  jackpot:     { label:'Jackpot SuperEnalotto', hint:'Montepremi in palio e ultima sestina con i numeri 3D' },
  lotto:       { label:'Ultima estrazione Lotto', hint:'Le 11 ruote, Numero Oro, Doppio Oro e 10eLotto' },
  ritardatari: { label:'Ritardatari Lotto', hint:'I numeri assenti da più estrazioni, col record storico' },
  frequenti:   { label:'Frequenti Lotto', hint:'Mappa di calore dei 90 numeri sulle ultime estrazioni' },
  ruota:       { label:'Ruota in primo piano', hint:'Una ruota diversa a ogni giro: ritardi, frequenze, cadenze' },
  superstats:  { label:'Statistiche SuperEnalotto', hint:'Ritardatari e frequenti, Jolly e SuperStar' },
  smorfia:     { label:'Numero del giorno', hint:'Smorfia napoletana e dove manca da più tempo' },
  partita:     { label:'Polisportiva · Prossima partita', hint:'Sfida, conto alla rovescia, orario e campo (nei 7 giorni prima; due volte il giorno della partita)' },
  risultato:   { label:'Polisportiva · Ultimo risultato', hint:'Il punteggio a tutto schermo, fino alla partita successiva' },
  classifica:  { label:'Polisportiva · Classifica', hint:'Il girone completo con la squadra in evidenza' },
  forma:       { label:'Polisportiva · Forma e numeri', hint:'Ultime partite, gol, serie, casa e trasferta' },
  giornata:    { label:'Polisportiva · Giornata del girone', hint:"Tutti i risultati dell'ultima giornata e il prossimo turno" },
  calendario:  { label:'Polisportiva · Calendario', hint:'Le prossime partite (a ore alterne con «Forma e numeri»)' },
}
export const SMORFIA = ['',"L'Italia",'La bambina','La gatta','Il maiale','La mano','Quella che guarda in terra','Il vasetto','La Madonna','La figliolanza','I fagioli','I topolini','Il soldato',"Sant'Antonio","L'ubriaco",'Il ragazzo','Il sedere','La disgrazia','Il sangue','La risata','La festa','La donna nuda','Il pazzo','Lo scemo','Le guardie','Natale','Nannina','Il vaso da notte','Il seno','Il padre dei bambini','Le palle del tenente','Il padrone di casa','Il capitone','Gli anni di Cristo','La testa',"L'uccellino",'Le nacchere','Il monaco','Le botte','La corda al collo','La noia','Il coltello','Il caffè','La donna al balcone','Il carcere','Il vino buono','I soldi','Il morto','Il morto che parla','Il pezzo di carne','Il pane','Il giardino','La mamma','Il vecchio','Il cappello','La musica','La caduta','Il gobbo','Il pacco','I peli','Si lamenta','Il cacciatore','Il morto ammazzato','La sposa','La marsina','Il pianto','Le due zitelle','Il totano nella chitarra','La zuppa cotta','Sottosopra','Il palazzo',"L'uomo da poco",'La meraviglia',"L'ospedale",'La grotta','Pulcinella','La fontana','I diavoletti','La bella ragazza','Il ladro','La bocca','I fiori','La tavola imbandita','Il maltempo','La chiesa','Le anime del purgatorio','La bottega','I pidocchi','I caciocavalli','La vecchia','La paura']
export const DEFAULT_URLS = {
  lotto: 'https://raw.githubusercontent.com/robyzarra72/lotto-data/main/storico.zip',
  se: 'https://raw.githubusercontent.com/maxiamadv-jpg/superenalotto-archivio/main/data/estrazioni.json',
}
