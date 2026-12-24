import type { Dictionary } from './Dictionary';

/** German interface and help for both editions. Keep filenames unchanged throughout. */
export const de = {
  posts: {
    stores: 'Lager',
    military: 'Militärgebäude',
    barracks: 'Baracke',
    guardhouse: 'Wachstube',
    watchtower: 'Wachturm',
    fortress: 'Festung',
    allPlayers: 'Alle Spieler',
    allTypes: 'Alle Typen',
    vacant: 'Freie Plätze',
    empty: 'Ohne Münzen',
    blocked: 'Zufuhr aus',
    edited: 'Geändert',
    clear: 'Filter löschen',
    garrison: 'Besatzung',
    present: 'Im Gebäude',
    reserved: 'Reservierte Plätze',
    incoming: 'Verstärkung unterwegs',
    deployed: 'Im Einsatz',
    defenders: 'Verteidiger',
    armor: 'Rüstungen',
    delivery: 'Münzzufuhr',
    orders: 'Bestellte Münzen',
    on: 'An',
    off: 'Aus',
    unknown: 'Unbekannt',
    partial:
      'Einige Militärgebäude konnten nicht überprüft werden. Die Karte zeigt nur überprüfte Gebäude.',
    unverified: 'Die Militärgebäude konnten aus diesem Spielstand nicht sicher geladen werden.',
    lockEmpty: 'Die Besatzung lässt sich erst ändern, wenn der erste Soldat eingetroffen ist.',
    lockPolicy: 'Die Einstellung für die Münzzufuhr dieses Gebäudes konnte nicht überprüft werden.',
    lockOrders: 'Die Münzbestellungen dieses Gebäudes konnten nicht überprüft werden.',
    lockDelivery:
      'Solange eine Münzbestellung offen ist, lässt sich die Münzzufuhr nicht umstellen.',
    lockReserved: 'Solange Plätze reserviert sind, lässt sich die Besatzung nicht ändern.',
    lockArmor: 'Die hier gelagerten Rüstungen verhindern Änderungen an der Besatzung.',
    none: 'Dieser Spielstand enthält keine Militärgebäude.',
    noMatch: 'Keine Gebäude entsprechen den Filtern.',
    outside: 'Das ausgewählte Gebäude passt nicht mehr zu den Filtern.',
    detail: 'Gebäudedetails',
    restore: 'Gebäude zurücksetzen',
    gold: 'In Gold muss in jedem besetzten Gebäude mindestens ein Soldat bleiben. Schaltet man die Münzzufuhr aus, entfallen offene Bestellungen. Münzen, die schon unterwegs sind, kommen noch an.',
    cancelOrders:
      'Wenn du die Münzzufuhr abschaltest, entfallen Bestellungen für noch nicht verschickte Münzen ({count}).',
    restoreOrders:
      'Schaltest du die Zufuhr in diesem Entwurf wieder ein, gelten die stornierten Bestellungen erneut ({count}).',
    troopLimit:
      'Höchstens {limit} / {capacity} vor Ort. Die übrigen Plätze sind im Spielstand als reserviert markiert.',
    coinLimit:
      'Höchstens {limit} / {capacity} vor Ort. Jede bestellte Münze braucht bei der Lieferung einen freien Platz.',
    orderSpace:
      'Senke den Münzvorrat auf höchstens {limit}, damit die ursprünglichen Bestellungen Platz haben.',
    rules:
      'In RttR muss mindestens ein Soldat im besetzten Gebäude bleiben. Du kannst nur gesunde Soldaten ohne Auftrag bearbeiten. Eine bestellte Münze belegt einen Platz und sperrt den Schalter für die Zufuhr bis zur Ankunft.',
    rankLimit: 'Alle erlaubten Ränge sind voll besetzt. Prüfe die Militäreinstellungen im Spiel.',
    locked:
      'Einige Optionen sind wegen Bestellungen, Soldatenzustand oder laufender Ereignisse gesperrt.',
    add: 'Soldat hinzufügen',
    remove: 'Soldat entfernen',
    rank: 'Rang',
    soldier: 'Soldat',
    help: 'Du beginnst bei den Lagern. Wechsle zu Militärgebäude und filtere die Karte nach Spieler, Typ oder Status. Reservierte Plätze gelten als belegt. Beide Karten haben einen gemeinsamen Verlauf. Alle Änderungen landen in einer Datei.',
    reassign:
      'Je nach Militäreinstellungen kann das Spiel nach dem Laden Soldaten ins Lager zurückschicken.',
    alt: 'Eine Festung mit zwei Soldaten und drei Münzen in RttR.',
  },
  locale: 'de',
  languageName: 'Deutsch',
  language: 'Sprache',
  guide: 'Bebilderte Anleitung',
  project: 'Quellcode',
  offline: 'Offline-Editor herunterladen',
  report: 'Fehler melden',
  pageTitle: 'Die Siedler II | Spielstand-Editor für Gold Edition und RttR',
  description:
    'Ändere Waren, Soldaten und Münzen in Die Siedler II Gold Edition und Return to the Roots. Öffne eine DAT- oder SAV-Datei und speichere die Kopie offline.',
  guideTitle:
    'Wie bearbeite ich einen Spielstand von Die Siedler II Gold Edition oder Return to the Roots?',
  back: 'Editor öffnen',
  screenshot: 'Karte mit Gebäuden, bearbeitbaren Beständen und einer Übersicht der Änderungen.',
  downloadTip:
    'Lade unter Assets die HTML-Datei herunter und öffne sie direkt im Browser, auch ohne Internetverbindung.',
  source: 'Ausgangsdatei',
  ambiguousFiles:
    'Mehrere Dateien haben denselben Namen, dieselbe Größe und dieselbe Änderungszeit. Öffne die gewünschte Kopie einzeln.',
  batchAdded: 'Insgesamt {delta} hinzugefügt.',
  batchUnchanged: 'Bestände unverändert.',
  firstInvalid: 'Zur ersten fehlerhaften Eingabe',
  skipToStock: 'Zum Bestand springen',
  armyChange: 'Änderung der Truppenstärke',
  armyGrowthIndicator: 'Zuwachs > {limit} Soldaten',
  armyGrowthWarning:
    'Mehr als {limit} zusätzliche Soldaten. Große Armeen können im Spiel Probleme verursachen.',
  history: {
    title: 'Versionsverlauf',
    current:
      'Wenn kein Militärgebäude ausgewählt ist, zeigt die Karte den Grund an. Die Änderungsübersicht nutzt die gesamte Breite. Hinweise zur Karte und zu den Filtern findest du weiterhin in der Hilfe.',
    military:
      'In Gold und RttR kannst du Militärgebäude auf der Karte filtern. Je nach Spielstand kannst du Besatzungen, Dienstgrade, Münzvorräte und Münzzufuhr ändern.',
    storageHelp:
      'Die RttR-Hilfe erklärt, welches Gebäude nach dem Verlust des letzten Lagers ausgewählt werden kann. Die russische, polnische und französische Anleitung verwenden jetzt dieselben Bezeichnungen für Gehilfen wie das Inventar.',
    warehouseNames:
      'In RttR öffnet der Editor im Einzelspiel bevorzugt dein Hauptquartier. Die ersten beiden Ränge heißen jetzt Schützen und Gefreite.',
    review:
      'In RttR berücksichtigt die Vorschau den Spielertyp. Bei Sammeländerungen siehst du den höchsten Mindestwert der Gruppe. Zwei tschechische Dienstgrade wurden angeglichen.',
    dualFormat:
      'Der Editor erkennt Spielstände aus Return to the Roots. Dort kannst du Waren, Soldaten und die Zahl der Siedler je Beruf ändern. Französisch ist jetzt verfügbar.',
    links:
      'Deutsch, Polnisch und Spanisch sind hinzugekommen. Jede Sprache hat einen eigenen Link. Beim Sprachwechsel bleibt das gewählte Gebäude in der Liste sichtbar.',
    languages:
      'Russisch und Ukrainisch stehen zur Auswahl. Beim Sprachwechsel bleiben deine Änderungen erhalten.',
    drop: 'Du kannst Spielstände auf die Startseite ziehen, sobald sie erscheint.',
    layout:
      'Die Warnung zur Truppenstärke verdeckt die Downloadbestätigung nicht mehr. Lange Gruppennamen haben mehr Platz. Mit der Tabulatortaste erreichst du den Sprung zum Bestand. Die Dateiauswahl bleibt beim Sprachwechsel erhalten.',
    retry:
      'Scheitert ein erneuter Download, erscheint nur die Fehlermeldung. Ein starker Truppenzuwachs wird über der Änderungsliste angezeigt. Screenreader lesen Kartenmarkierungen und ursprüngliche Mengen verständlicher vor.',
    inventory:
      'Spieler und Gebäude sind leichter zu erkennen. Du kannst die Gebäudeliste per Tastatur überspringen und für jeden Spieler sehen, wie sich die Truppenstärke ändert.',
    addition:
      'Du siehst das Ergebnis jeder Addition und kannst zur ersten fehlerhaften Eingabe springen. Wenn du das Display drehst, bleibt das gewählte Gebäude sichtbar.',
    previous:
      'Du kannst die Karte vergrößern, Änderungen nach Gebäude prüfen und jeden Download einzeln bestätigen.',
    initial:
      'Du kannst Waren und Soldaten aller fünf Dienstgrade in Hauptquartieren, Lagerhäusern und Häfen aller Spieler bearbeiten.',
  },
  destination: 'DOS-Dateiname',
  confirmSaved: 'Download bestätigen',
  saved: 'Download bestätigt.',
  again: 'Erneut herunterladen',
  zoomIn: 'Vergrößern',
  zoomOut: 'Verkleinern',
  zoomReset: 'Ganze Karte',
  addArmy:
    'Erhöhe die Zahl der Soldaten in jedem der {count} Dienstgrade um {amount}. Insgesamt kommen {delta} hinzu.',
  addWorkers:
    'Füge in jedem der {count} Berufe {amount} Arbeitskräfte hinzu. Insgesamt kommen {delta} hinzu.',
  addGoods:
    'Erhöhe bei allen {count} Warenarten den Bestand um jeweils {amount}. Insgesamt kommen {delta} hinzu.',
  setArmy: 'Setze die Zahl der Soldaten in jedem der {count} Dienstgrade auf {amount}.',
  setWorkers: 'Setze die Zahl der Arbeitskräfte in jedem der {count} Berufe auf {amount}.',
  setGoods: 'Setze bei allen {count} Warenarten den Bestand auf jeweils {amount}.',
  unknownTotal: 'Unvollständig',
  editedBuildings: 'Geänderte Gebäude',
  editedPlayers: 'Betroffene Spieler',
  reviewGroup: 'Änderungen ein- oder ausblenden für',
  title: 'Spielstand-Editor',
  edition: 'Gold · RttR',
  help: 'Hilfe',
  close: 'Schließen',
  tagline:
    'Lager und Militärgebäude haben eigene Karten. Ändere Vorräte, Besatzungen und Münzen. In RttR kannst du auch die Zahl der Siedler je Beruf anpassen.',
  local: 'Deine Dateien bleiben auf deinem Gerät',
  unofficial: 'Inoffizielles Fanprojekt',
  open: 'Spielstand öffnen',
  folder: 'Ordner öffnen',
  example: 'Beispiel ausprobieren',
  drag: 'Oder ziehe den Ordner SAVE, eine TRANS-Datei oder eine .sav-Datei hierher.',
  start: 'Erste Schritte',
  backup: 'SAVE sichern',
  backupText:
    'Speichere dein Spiel, beende es und kopiere den gesamten Ordner SAVE an einen sicheren Ort.',
  choose: 'Gebäude auswählen',
  chooseText:
    'Öffne TRANS900.DAT für den ersten Speicherplatz in Gold oder eine .sav-Datei für RttR. Der Editor erkennt das Spiel. Wähle eine Nummer auf der Karte.',
  play: 'Kopie laden',
  playText:
    'Prüfe die Änderungen und lade die Kopie herunter. Ersetze in Gold die passende TRANS-Datei in SAVE und lade den Spielstand mit F1. Lege in RttR die neue .sav-Datei in SAVE ab und lade sie im Spiel.',
  format: 'Gold Edition für DOS 1.51 und Return to the Roots',
  control: 'Bedienung',
  dragActive: 'Zum Öffnen loslassen',
  loading: 'Spielstand wird geprüft...',
  selectSlot: 'Spielstand auswählen',
  cancel: 'Abbrechen',
  slot: 'Speicherplatz',
  helpRttr:
    'Der Editor liest .sav-Dateien aus RttR mit der internen Version 9, 14 oder 15. In Häfen, Lagerhäusern und Hauptquartieren kannst du auch die Zahl der Siedler je Beruf ändern. Zusätzliche Waren und Berufe hängen von den aktiven Erweiterungen ab.',
  helpHeadquarters:
    'Besitzt ein Spieler mehrere Hauptquartiere, hat jedes in beiden Spielen eine eigene Nummer und eigene Bestände. Prüfe Spieler und Koordinaten. Alle Änderungen stehen in einer Datei.',
  helpNoStorage:
    'Wenn du kein Hauptquartier, kein Lagerhaus und keinen Hafen mehr hast, kann der Editor ein Gebäude eines anderen Spielers auswählen. Prüfe vor dem Bearbeiten, wem es gehört.',
  helpOwner:
    'In Gold bist du Spieler 1. Alle anderen gelten als Gegner. Prüfe vor dem Bearbeiten Spieler und Koordinaten. Die Farben unterscheiden die Spieler unabhängig von Bündnissen.',
  helpChanges:
    'Mit Rückgängig nimmst du die letzte Änderung zurück, auch nach einem Wechsel des Spielers oder Gebäudes. Wenn du den Bestand zurücksetzt, betrifft das nur das ausgewählte Gebäude.',
  helpGoldScope:
    'In Gold änderst du die Bestände des ausgewählten Gebäudes. Dabei werden nicht alle Gesamtstatistiken des Spielers neu berechnet.',
  helpCounts:
    'In Gold zeigt das Buch im Hauptquartier auf Seite zwei die Bevölkerung und auf Seite drei die Reserve. Wenn du die Anzahl verfügbarer Soldaten eines Dienstgrads auf einen positiven Wert änderst, füllt der Editor auch die HQ-Reserve für diesen Dienstgrad auf. Sobald das Spiel weiterläuft, können Soldaten zu anderen Gebäuden aufbrechen. In RttR können Teile des Bestands bereits reserviert sein. Der Editor erhält diese Reservierungen.',
  helpExport:
    'Prüfe vor der Bestätigung deinen Downloadordner. In Gold muss der DOS-Dateiname genau mit der Angabe im Editor übereinstimmen. Entferne Zusätze wie (1) oder (2). In RttR kannst du die neue .sav-Datei neben dem Original behalten.',
  overview: 'Karte und Gebäude',
  map: 'Wegenetz',
  buildings: 'Gebäude',
  players: 'Spieler',
  building: 'Gebäude',
  player: 'Spieler',
  you: 'Du',
  opponent: 'Gegner',
  hq: 'Hauptquartier',
  warehouse: 'Lagerhaus',
  harbor: 'Hafen',
  xy: 'Koordinaten',
  soldiers: 'Soldaten',
  goods: 'Waren',
  total: 'Gesamt',
  chooseMarker: 'Wähle ein Gebäude auf der Karte oder in der Liste, um den Bestand zu ändern.',
  skipped: 'Einige Bestände ließen sich nicht eindeutig zuordnen und wurden ausgelassen.',
  original: 'Bisher',
  quantity: 'Neu',
  current: 'Gewähltes Gebäude',
  changes: 'Änderungen',
  overviewShort: 'Karte',
  large:
    'Eine zu große Armee kann das Spiel überfordern. Teste die Änderung zuerst an einer Kopie.',
  reserve: 'HQ-Reserve',
  reserveAdded: 'HQ-Reserve +{count}',
  guardHint:
    'Gib pro Dienstgrad 0 bis {limit} verfügbare Soldaten ein. Bei einer Änderung auf einen positiven Wert wird auch die Reserve dieses Dienstgrads im Hauptquartier aufgefüllt. Die Übersicht weist diese Verteidiger separat aus.',
  armyHint:
    '0 bis {limit} pro Dienstgrad. Im Hauptquartier können Soldaten in die Reserve wechseln.',
  stockHint: '0 bis {limit} je Warenart. Gib ganze Zahlen ohne Leerzeichen ein.',
  demo: 'Beispiel',
  demoInfo:
    'Das Beispiel enthält fiktive Daten. Öffne einen echten Spielstand, um eine Kopie herunterzuladen.',
  batch: 'Gruppe bearbeiten',
  scope: 'Gruppe',
  mode: 'Aktion',
  amount: 'Menge je Eintrag',
  add: 'Addieren',
  set: 'Setzen',
  apply: 'Anwenden',
  batchNote: 'Wähle eine Gruppe und gib eine Menge ein, um das Ergebnis vorab zu sehen.',
  groups: {
    building: 'Baustoffe',
    food: 'Essen und Trinken',
    mining: 'Metalle und Kohle',
    tools: 'Werkzeuge',
    equipment: 'Waffen und Boote',
    all: 'Alle Waren',
    army: 'Alle Dienstgrade',
  },
  bulkErrors: {
    amount: 'Gib für diese Gruppe eine ganze Zahl von {minimum} bis {limit} ein.',
    invalid: 'Korrigiere vor dem Addieren die fehlerhaften Eingaben.',
    overflow: 'Die Summe würde bei mindestens einem Eintrag den Höchstwert überschreiten.',
  },
  items: {
    logs: 'Baumstämme',
    boards: 'Bretter',
    stones: 'Steine',
    pigs: 'Schweine',
    grain: 'Getreide',
    flour: 'Mehl',
    fish: 'Fisch',
    ham: 'Schinken',
    bread: 'Brot',
    water: 'Wasser',
    beer: 'Bier',
    coal: 'Kohle',
    ironOre: 'Eisenerz',
    gold: 'Golderz',
    iron: 'Eisen',
    coins: 'Münzen',
    tongs: 'Zangen',
    axes: 'Äxte',
    saws: 'Sägen',
    pickaxes: 'Spitzhacken',
    hammers: 'Hämmer',
    shovels: 'Schaufeln',
    crucibles: 'Schmelztiegel',
    rods: 'Angeln',
    scythes: 'Sensen',
    cleavers: 'Hackbeile',
    rollingPins: 'Nudelhölzer',
    bows: 'Bögen',
    swords: 'Schwerter',
    shields: 'Schilde',
    boats: 'Boote',
    privates: 'Gefreite',
    corporals: 'Obergefreite',
    sergeants: 'Unteroffiziere',
    officers: 'Offiziere',
    generals: 'Generäle',
  },
  restore: 'Bestand zurücksetzen',
  undo: 'Rückgängig',
  agree: 'Ich habe den gesamten Ordner SAVE gesichert.',
  download: 'Herunterladen',
  prepared:
    'Deine Kopie ist bereit. Prüfe, ob die Datei im Downloadordner liegt, bevor du den Editor schließt.',
  discard:
    'Du hast den Download der letzten Änderungen noch nicht bestätigt. Änderungen verwerfen? Mit Abbrechen kehrst du zum Editor zurück und kannst die Kopie herunterladen oder den Download bestätigen.',
  blank:
    'Sobald du eine Menge änderst, siehst du die Änderung hier. Die Kopie enthält die Änderungen an allen bearbeiteten Gebäuden.',
  computerEdits: 'Diese Kopie enthält Änderungen für computergesteuerte Spieler ({players}).',
  reviewPlayers:
    'Prüfe vor dem Speichern, welche Spieler von den Änderungen betroffen sind ({players}).',
  opposing: 'Diese Kopie enthält Änderungen für einen anderen Spieler.',
  invalid: 'Korrigiere vor dem Herunterladen die markierten Mengen.',
  fix: 'Fehler',
  rttrHint: 'Gib ganze Zahlen bis {limit} ein. Beachte den Mindestwert bei geschützten Einträgen.',
  bulkMinimum: 'Der Mindestwert beträgt {minimum}. Die Sammeländerung ist nicht möglich.',
  reserved: 'Der Mindestwert entspricht der reservierten Menge.',
  protectedRank: 'Der Mindestwert schützt reservierte oder gepanzerte Soldaten.',
  keepOriginal:
    'Behalte die ursprüngliche Anzahl von {original} bei. Der Mindestwert liegt über der Eingabegrenze.',
  whole: 'Gib eine ganze Zahl von {minimum} bis {limit} ein.',
  errors: {
    format:
      'Unbekanntes Format. Öffne eine TRANS-Datei für DOS 1.51 oder eine unterstützte .sav-Datei aus RttR.',
    truncated: 'Der Spielstand ist unvollständig. Wähle eine intakte Kopie.',
    inconsistent: 'Die Daten im Spielstand widersprechen sich. Wähle eine intakte Kopie.',
    empty: 'Kein aktives Lagergebäude ließ sich eindeutig zuordnen.',
    invalidChange: 'Überprüfe die geänderten Mengen.',
    verification:
      'Die Kopie hat die Prüfung nicht bestanden. Es wurde keine Datei heruntergeladen.',
    size: 'Unerwartete Dateigröße. Wähle einen vollständigen Spielstand.',
    read: 'Die Datei lässt sich nicht lesen. Versuche es mit einer lokalen Kopie.',
    folders: 'Ziehe jeweils nur einen SAVE-Ordner hierher.',
    download: 'Der Browser konnte die Datei nicht herunterladen. Versuche es erneut.',
  },
  missing: {
    messages: 'MAILS enthält Nachrichten. Öffne die zugehörige Datei mit den Lagerbeständen.',
    related: 'Das ist eine Begleitdatei. Öffne die zugehörige Datei mit den Lagerbeständen.',
    zip: 'Entpacke zuerst das ZIP-Archiv und öffne dann den Ordner SAVE.',
    unknown:
      'Wähle eine TRANS-Datei wie TRANS900.DAT, eine .sav-Datei aus RttR oder den gesamten Ordner SAVE.',
  },
} satisfies Dictionary;
