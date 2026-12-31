# Spielstand-Editor für Die Siedler II Gold Edition und Return to the Roots

[Anleitung mit Bildern](https://hylmarj.github.io/settlers2-savegame-editor/de/guide/)

**Sichere vor der ersten Änderung den gesamten Ordner `SAVE`.**

[Editor auf Deutsch öffnen](https://hylmarj.github.io/settlers2-savegame-editor/de/) oder auf der [Seite der neuesten Version](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest) unter **Assets** die Datei `Settlers-II-Editor-vX.Y.Z.html` herunterladen. `X.Y.Z` steht für die Versionsnummer. Die HTML-Datei kannst du ohne Internetverbindung direkt im Browser öffnen. Wähle im Sprachmenü oben rechts **Deutsch**. Die Auswahl des Gebäudes, deine Eingaben und die bisherigen Änderungen bleiben beim Sprachwechsel erhalten.

Dein Spielstand bleibt auf deinem Gerät. Mit **Beispiel ausprobieren** kannst du dich mit der Karte und den Beständen vertraut machen. Für das Beispiel ist der Download deaktiviert.

![Erste Schritte](images/welcome-de.jpg)

## Return to the Roots (.sav)

Der Editor liest .sav-Dateien aus RttR mit der internen Version 9, 14 oder 15. In Häfen, Lagerhäusern und Hauptquartieren kannst du auch die Zahl der Siedler je Beruf ändern. Zusätzliche Waren und Berufe hängen von den aktiven Erweiterungen ab.

1. Speichere das Spiel, beende es und lege eine Sicherung außerhalb von `SAVE` an. Ziehe die `.sav`-Datei in den Editor oder wähle **Spielstand öffnen**. Der Editor erkennt das Spiel. Prüfe Spiel, Spieler und Koordinaten des Gebäudes.
2. Ändere die Zahl der Bretter im Hafen. Sind von 20 Brettern 18 verfügbar und du stellst den Bestand auf 25, sind danach 23 verfügbar. Zwei Bretter bleiben reserviert. Der Gesamtbestand des Spielers steigt um fünf. Laufende Expeditionen und Einheiten außerhalb des Lagers bleiben unverändert.
3. Prüfe die Änderungen, bestätige deine Sicherung und lade die Kopie herunter. Prüfe den Download. Lege die neue `.sav`-Datei unter einem eigenen Namen neben dem Original ab und öffne sie in der passenden RttR-Version. Prüfe den Bestand im Gebäude und den Gesamtbestand. Speichere und lade erneut. Bei Problemen verwende die Sicherung. Umbenennen wandelt DAT und SAV nicht ineinander um.

![Hafen in RttR nach der Änderung. Insgesamt 25 Bretter, davon 23 verfügbar, Minimum 2.](images/rttr-de.jpg)

Über **Zivile Berufe** in der Gebäudeleiste gelangst du direkt zu den Berufen. **Schinken** stammt aus der Fleischerei, **Fleisch** aus der Schweinezucht.

Das Minimum schützt reservierte Bestände und Soldaten, die bereits eine Rüstung tragen. Es gilt für einzelne Änderungen und für Gruppenänderungen. Sind ein Baumstamm und zwei Bretter reserviert, kannst du für die gesamte Gruppe mindestens 2 einstellen.

Wenn du als einziger Mensch mitspielst, wählt der Editor zuerst dein Hauptquartier aus. Hast du es verloren, öffnet er dein erstes verfügbares Lagerhaus oder deinen ersten Hafen. Im Einzelspiel weist die Übersicht auf Änderungen bei Computerspielern hin, auch wenn du nicht an erster Stelle stehst. Spielen mehrere Menschen mit, siehst du die Namen aller Spieler, deren Bestände du geändert hast.

Wenn du kein Hauptquartier, kein Lagerhaus und keinen Hafen mehr hast, kann der Editor ein Gebäude eines anderen Spielers auswählen. Prüfe vor dem Bearbeiten, wem es gehört.

Ein Hafen erscheint in der Liste, sobald er fertig gebaut ist. Ein Hafenplatz zeigt, wo du einen Hafen bauen kannst. In der Werft entstehen Schiffe.

Für `Island.sav` schlägt der Editor den Namen `Island-edited.sav` vor. Behalte beide Dateien und lade die bearbeitete Kopie in derselben Version von RttR.

Wenn du weiterspielst, erhöht oder senkt RttR 0.9.5 die Zahl der Gehilfen in jedem Lager schrittweise auf 100.

Besitzt ein Spieler mehrere Hauptquartiere, hat jedes in beiden Spielen eine eigene Nummer und eigene Bestände. Prüfe Spieler und Koordinaten. Alle Änderungen stehen in einer Datei.

## Militärgebäude

Du beginnst bei den Lagern. Wechsle zu Militärgebäude und filtere die Karte nach Spieler, Typ oder Status. Reservierte Plätze gelten als belegt. Beide Karten haben einen gemeinsamen Verlauf. Alle Änderungen landen in einer Datei.

Wähle einen Dienstgrad und bestätige die Änderung. Die Pfeiltasten allein ändern die Besatzung nicht. Prüfe vor einer Sammeländerung die Gebäude und Einschränkungen in der Vorschau. Die ganze Änderung lässt sich auf einmal rückgängig machen.

In Gold muss in jedem besetzten Gebäude mindestens ein Soldat bleiben. Schaltet man die Münzzufuhr aus, entfallen offene Bestellungen. Münzen, die schon unterwegs sind, kommen noch an.

Einige Optionen sind wegen Bestellungen, Soldatenzustand oder laufender Ereignisse gesperrt. Je nach Militäreinstellungen kann das Spiel nach dem Laden Soldaten ins Lager zurückschicken.

In RttR muss mindestens ein Soldat im besetzten Gebäude bleiben. Du kannst nur gesunde Soldaten ohne Auftrag bearbeiten. Eine bestellte Münze belegt einen Platz und sperrt den Schalter für die Zufuhr bis zur Ankunft.

**Platz im Wachturm.** In beiden Spielen fasst ein Wachturm 6 Soldaten und 4 Münzen. Sind zwei Plätze reserviert und ist eine Münze unterwegs, können sich höchstens 4 Soldaten (4/6) und 3 Münzen (3/4) im Turm befinden. Ohne Reservierungen und Bestellungen sind es bis zu 6/6 und 4/4. Einzelne Einstellungen können trotzdem gesperrt sein.

### Sammelbearbeitung

Wähle einen Spieler und einen Vorgang. Es zählen nur Gebäude, die den Kartenfiltern entsprechen. Die Auswahl aller Spieler schließt Gegner ein. Prüfe vor dem Bestätigen, wie viele Gebäude und Soldaten betroffen sind.

In einer Wachstube stehen ein Schütze und zwei freie Plätze zur Verfügung. Füllst du die Plätze mit Generälen, dienen dort ein Schütze und zwei Generäle. Änderst du nur den Rang des ursprünglichen Schützen, bleibt ein einzelner General. Mit einem Klick auf Rückgängig nimmst du den gesamten Vorgang zurück.

Gesperrte Gebäude werden übersprungen. Mit der Lederwirtschaft werden gelagerte und getragene Rüstungen getrennt gezählt.

**Rüstungsvorrat** · Das Spiel rüstet Soldaten aus. Gerüstete Soldaten behalten ihren Rang und können nicht entfernt werden. Eine bestellte Rüstung belegt einen Platz. Bis zur Lieferung ist der Schalter gesperrt.

![Eine Festung mit zwei Soldaten und drei Münzen in RttR.](images/military-de.jpg)

## Gold Edition für DOS 1.51 (.DAT)

In Gold umfasst die Gruppe Zivile Berufe 24 Berufe und Esel. Nur verfügbare Arbeitskräfte im gewählten Gebäude werden geändert. Bereits eingesetzte Arbeiter behalten ihren Arbeitsplatz. Nach dem Laden können sich die Zahlen wieder ändern.

In Gold änderst du die Bestände des ausgewählten Gebäudes. Dabei werden nicht alle Gesamtstatistiken des Spielers neu berechnet.

1. Speichere das Spiel, beende es und kopiere den gesamten Ordner `SAVE` an einen sicheren Ort.
2. Klicke auf **Spielstand öffnen**. Wähle für den ersten Speicherplatz `TRANS900.DAT`, für den zweiten `TRANS901.DAT`. Über **Ordner öffnen** kannst du auch den gesamten Ordner `SAVE` auswählen und dann den gewünschten Spielstand anklicken.
3. Wähle das Hauptquartier, ein Lagerhaus oder einen Hafen auf der Karte oder in der Liste. Prüfe Spieler und Koordinaten. Spieler 1 ist als **Du** gekennzeichnet, alle anderen als **Gegner**. Der Editor berücksichtigt keine Bündnisse. Die Farben können von denen im Spiel abweichen.
4. Gib ganze Zahlen ohne Leerzeichen und Tausenderpunkte ein. Pro Lagergebäude sind 0 bis 30.000 Stück je Warenart und 0 bis 9.999 Soldaten je Dienstgrad möglich. Das sind die Eingabegrenzen des Editors. Das Spiel kann bei sehr großen Beständen an eigene Grenzen stoßen.
5. Du kannst mehrere Gebäude nacheinander bearbeiten. Öffne unter **Änderungen** die Einträge der einzelnen Gebäude und prüfe die Zuordnung. **Zur ersten fehlerhaften Eingabe** bringt dich auch bei eingeklappten Gruppen zum betreffenden Feld.
6. Bestätige, dass du den Ordner gesichert hast, und klicke auf **Herunterladen**. Prüfe den Downloadordner, bevor du auf **Download bestätigen** klickst. Fehlt die Datei, wähle **Erneut herunterladen**. Nach weiteren Änderungen musst du eine neue Kopie herunterladen und bestätigen.
7. Vergleiche **Ausgangsdatei** und **DOS-Dateiname**. Die Dateien `TRANS901(1).DAT` und `TRANS901.DAT` können unterschiedliche Spielstände enthalten. Verwende für die bearbeitete Kopie genau den angezeigten DOS-Dateinamen. Entferne dabei Zusätze wie `(2)`, die der Browser beim Download angehängt hat.
8. Ersetze im aktiven Ordner `SAVE` nur die zugehörige TRANS-Datei. Lasse die übrigen Dateien desselben Spielstands zusammen. Lade im Spiel mit F1 denselben Speicherplatz. Falls etwas nicht stimmt, beende das Spiel und stelle den gesamten Ordner aus der Sicherung wieder her.

### Verfügbare Soldaten und HQ-Reserve

Im Buch des Hauptquartiers in Gold findest du auf Seite zwei die verfügbaren Soldaten und auf Seite drei die Reserve. Änderst du die Zahl für einen Dienstgrad auf einen positiven Wert, füllt der Editor auch die Reserve für diesen Dienstgrad bis zum eingestellten Soll auf. Fehlt ein Verteidiger und gibst du 100 ein, hast du 100 verfügbare Soldaten und einen zusätzlichen Verteidiger. Bei einer Eingabe von 0 und bei unveränderten Dienstgraden bleibt die Reserve erhalten.

Unter **Änderungen** siehst du die zusätzlichen Verteidiger separat. Sie zählen zum Truppenzuwachs des Spielers. Die Warnung am Gebäude richtet sich nach der Summe der fünf Dienstgrade im Lager. Sobald du weiterspielst, kann das Spiel Soldaten in andere Gebäude schicken.

### Änderungen im Spiel prüfen

Lege aus einer Sicherung zwei getrennte Arbeitskopien an. Füge in der ersten einem Lagerhaus ein Brett hinzu, in der zweiten demselben Lagerhaus einen General. Notiere Spieler, Koordinaten, ursprüngliche Mengen, Speicherplatz und TRANS-Dateinamen. Ersetze in jeder Arbeitskopie nur die jeweilige TRANS-Datei.

Lade die Kopien einzeln mit F1. Prüfe das Lagerhaus, das Hauptquartier und die Bestände der Gegner. Der Editor ändert die Bestände der Gebäude. Soldaten im Feld bleiben unberührt. Prüfe deshalb auch die Reserve im Hauptquartier und die Besatzungen der Militärgebäude.

Speichere auf einem freien Platz, lade diesen Spielstand erneut und öffne seine TRANS-Datei im Editor. Vergleiche die Gebäude anhand von Spieler und Koordinaten, da sich die Nummern nach dem Speichern ändern können. Trage die Ergebnisse in die [Prüftabelle](verification.md#dos-151-acceptance-record) ein. Stelle bei ungeklärten Abweichungen die gesamte Sicherung wieder her.

![Karte mit Gebäuden, bearbeitbaren Beständen und einer Übersicht der Änderungen.](images/editor-de.jpg)

## Bestände suchen

Wähle unter Bestände suchen einen Spieler und suche einen Eintrag oder wähle ihn aus der Liste. Jede Zeile gehört zu einem Gebäude. Die Plustasten erhöhen die aktuelle Menge. Das Zurücksetzen betrifft nur den gewählten Eintrag in den sichtbaren Zeilen und lässt sich in einem Schritt rückgängig machen.

![Bretter im Hauptquartier und in den Lagern des ausgewählten Spielers.](images/finder-de.jpg)

## Warnungen zur Truppenstärke

Der Editor prüft zwei unterschiedliche Werte.

- **Einzelnes Lagergebäude.** Die Warnung erscheint, wenn das Gebäude nach der Änderung mehr Soldaten als ursprünglich hat und die neue Gesamtzahl über 1.000 liegt. Ein Anstieg von 990 auf 1.001 reicht aus. Bei 1.000 erscheint keine Warnung.
- **Gesamter Spielerbestand.** Die Warnung **Zuwachs > 1.000 Soldaten** erscheint, wenn die Zahl der Soldaten in allen Gebäuden eines Spielers zusammen um mehr als 1.000 steigt. Bei einem Zuwachs von genau 1.000 bleibt sie aus. Die Warnung steht über der Änderungsliste und auf der Schaltfläche zum Herunterladen.

Erhöhst du die Bestände zweier Lagerhäuser desselben Spielers um je 600 Soldaten, ergibt sich **+1.200**. Verschiebst du 600 Soldaten von einem Lagerhaus in ein anderes, bleibt die Gesamtzahl gleich. Dann entfällt die Zeile für diesen Spieler. Bei ungültigen Eingaben steht dort **Fehler**.

Die Warnungen verhindern den Download nicht. Ab welcher Truppenstärke das Spiel instabil wird, ist nicht bekannt.

## Mehrere Gebäude bearbeiten

- Mit **Rückgängig** nimmst du die letzte Änderung zurück, auch wenn du inzwischen ein anderes Gebäude oder einen anderen Spieler ausgewählt hast. Innerhalb eines Eingabefelds verwendet Strg+Z den Verlauf des Browsers.
- **Bestand zurücksetzen** stellt die ursprünglichen Werte des ausgewählten Gebäudes wieder her. Auch diese Aktion kannst du rückgängig machen.
- Unter **Gruppe bearbeiten** ersetzt **Setzen** jede Menge der Gruppe durch den angegebenen Wert. **Addieren** erhöht jede Menge um diesen Wert. Addierst du bei **Alle Dienstgrade** jeweils 10, stehen dir 50 weitere Soldaten zur Verfügung. In Gold können noch Verteidiger für das Hauptquartier hinzukommen. Prüfe vor dem Anwenden das Zielgebäude und die Vorschau. Nach erfolgreicher Addition leert sich das Eingabefeld.
- Mit der Tabulatortaste erreichst du hinter den Zoomtasten **Zum Bestand springen**. Drücke die Eingabetaste, um direkt zum ersten Dienstgrad des gewählten Gebäudes zu gelangen. Mit Tab kannst du stattdessen die Karte weiter erkunden.
- Du kannst die Karte auf bis zu 400 % vergrößern. Verschiebe sie mit dem Finger oder bei fokussierter Karte mit den Pfeiltasten. Screenreader lesen die Nummer jeder Markierung sowie bei den Mengen den ursprünglichen Wert und gegebenenfalls den Eingabefehler vor.
- Lade deine Änderungen vor dem Schließen des Tabs herunter. Der Editor speichert sie nicht automatisch auf der Festplatte.

## Wenn sich ein Spielstand nicht öffnen lässt

- **S900** wird als alternativer Name für den ersten Speicherplatz akzeptiert, wenn die Datei TRANS-Daten enthält. Beim Herunterladen erhält die Kopie den Namen `TRANS900.DAT`.
- **MAILS900.DAT** enthält Nachrichten. Umbenennen hilft nicht. Öffne die zugehörige `TRANS900.DAT`.
- **ZIP-Archive** musst du zuerst entpacken. Bei der Ordnerauswahl werden nur Dateien direkt im gewählten Ordner berücksichtigt.
- **Gleichnamige Kopien** mit gleicher Größe und Änderungszeit können unterschiedliche Inhalte haben. Öffne die gewünschte Kopie einzeln.
- **Fehlende Gebäude** können auf eine mehrdeutige Zuordnung zwischen Gebäude, Wegfahne und Bestand zurückgehen. Haben mehrere geprüfte Gebäude dieselben Koordinaten, lässt der Editor alle betroffenen Einträge aus. Stimmen die Angaben zur Zahl belegter Gebäudeeinträge nicht überein, lehnt er den Spielstand ab.

Den [Versionsverlauf](changelog.html#de) findest du auch unter **Hilfe** im Editor.

## Mit dem Quellcode arbeiten

Installiere Node.js 24 und öffne in VS Code den Ordner mit `package.json`. Starte im Terminal `npm run setup`. Für weitere Starts genügt `npm start`. Falls PowerShell das npm-Skript blockiert, verwende `npm.cmd run setup`.

Mit `npm run build` erzeugst du die eigenständige Datei `dist/Settlers-II-Gold-editor.html`. Für die vollständige Prüfung benötigst du Git. Führe in einem frischen Projekt zuerst `npm ci`, dann `npm run browsers` und `npm run check` aus. Der [Entwicklerleitfaden](architecture.md) beschreibt den Aufbau des Editors.
