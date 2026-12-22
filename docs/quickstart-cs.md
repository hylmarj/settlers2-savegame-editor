# Editor uložených pozic pro The Settlers II Gold Edition

**Před úpravou zazálohuj celou složku SAVE.** U verze 1.1.3 se ve hře podařilo načíst změny v hlavní budově i dalších skladech. Samostatnou zkouškou zůstává uložení do dalšího slotu a jeho opětovné načtení.

Otevři [editor v prohlížeči](https://hylmarj.github.io/settlers2-savegame-editor/) nebo si z [Releases](https://github.com/hylmarj/settlers2-savegame-editor/releases) stáhni `Settlers-II-Editor-v1.1.6.html` pro práci bez internetu. Editor se spustí v angličtině. Vpravo nahoře vyber **CS** pro češtinu. Kdykoli můžeš přepnout i na **RU** pro ruštinu nebo **UK** pro ukrajinštinu. Výběr budovy, rozepsané hodnoty i historii úprav tím zachováš.

Soubory zůstávají na zařízení. Po zavření stránky se neuložené změny ztratí. Ukázka používá smyšlená data a stažení má vypnuté.

## Bezpečný postup

1. Ulož hru, ukonči ji a zkopíruj celou složku `SAVE` na bezpečné místo.
2. Klikni na **Otevřít pozici**. Pro první slot vyber `TRANS900.DAT`, pro druhý `TRANS901.DAT`. Můžeš také otevřít celou složku a vybrat slot ze seznamu.
3. Na mapě klikni na číslo budovy nebo ji vyber v seznamu. Zkontroluj hráče a souřadnice. Barvy v editoru nemusí odpovídat barvám ve hře. Hráče 1 editor označuje jako tebe, ostatní jako soupeře. Spojenectví nerozlišuje.
4. Uprav počty a klidně přepni na další sklad. U zboží lze zadat 0 až 30 000 kusů od druhu a u vojáků 0 až 9 999 od hodnosti. Zadávej celá čísla bez mezer. Limity určuje editor. Hra může při příliš vysokém počtu postav narazit na vlastní omezení.
5. V přehledu **Změny** rozbal budovy a zkontroluj, komu se co změní. Tlačítko **Přejít na první chybný údaj** tě zavede přímo k poli, i když je skupina změn sbalená. Potvrď zálohu a stáhni kopii. Upravuješ zásoby v budově, nikoli jednotky v terénu. Část vojáků se může po načtení přesunout do zálohy velitelství.
6. Ověř, že máš soubor ve stažených souborech. Teprve potom klikni na **Potvrdit stažení kopie**. Když soubor chybí, klikni na **Stáhnout znovu**. Když další pokus selže, zobrazí se jen chyba. Předchozí potvrzení platí pro stejný obsah. Po změně počtů si stáhni a potvrď novou kopii.
7. V záhlaví vidíš původní jméno vybraného souboru. Použij přesně ten název, který u stažení vidíš v řádku **Název souboru pro DOS**. To platí i v případě, že prohlížeč k názvu přidal třeba `(2)`. Pozor, `TRANS901(1).DAT` a `TRANS901.DAT` můžou obsahovat úplně jiné pozice. Ověř si správnou složku a teprve tam nahraď odpovídající TRANS pod názvem pro DOS. Ponech ostatní soubory ze stejného okamžiku uložení. Ve hře stiskni F1 a načti stejný slot. Pokud něco nesedí, po ukončení hry vrať celou zálohu.

### Jak ověřit upravenou pozici ve hře

Z jedné zálohy si připrav dvě samostatné pracovní kopie. V první přidej do vedlejšího skladu jedno prkno, ve druhé přidej do téhož skladu jednoho generála. Poznamenej si hráče, souřadnice, původní počty, číslo slotu a jméno souboru TRANS. V každé kopii nahraď jen příslušný soubor TRANS.

Každou kopii načti ve hře přes F1. Zkontroluj vybraný sklad, velitelství a soupeře. U generála se podívej také do zálohy a posádek. Ulož hru do volného slotu, znovu ho načti a jeho TRANS otevři v editoru. Sklady porovnej podle hráče a souřadnic. Čísla značek se mohou po uložení změnit. Výsledky si poznamenej do [tabulky pro ověření hry](verification.md#dos-151-acceptance-record). Pokud rozdíl nedokážeš vysvětlit, vrať celou zálohu.

## Kontrola počtu vojáků

V přehledu **Změny** uvidíš u každého hráče, o kolik se po úpravách zvýší nebo sníží celkový počet vojáků v jeho budovách. Generály, které jsi měl v původní pozici, editor do přírůstku nezapočítá.

Když přidáš do dvou skladů po 600 vojácích, přehled ukáže **+1 200** a upozorní na velkou armádu. Pokud 600 vojáků přesuneš z jednoho skladu do druhého u stejného hráče, součet se nezmění a řádek se nezobrazí. Dokud je některá hodnost vyplněná chybně, u příslušného hráče uvidíš **Opravit**.

Editor upozorňuje na celkový přírůstek nad 1 000 za hráče i na zvýšení počtu nad 1 000 v jedné budově. Text **Nárůst armády > 1 000** uvidíš v záhlaví přehledu. Stejné upozornění se objeví i na tlačítku pro stažení. Uvidíš ho tak i po posunutí celé stránky dolů. Podrobnosti o jednotlivých hráčích najdeš po posunutí seznamu změn. Upozornění nebrání stažení. Skutečná hranice, při které by se hra mohla chovat nestabilně, není ověřená.

## Práce s více budovami

- Značky na mapě mají v přístupném názvu i zobrazené číslo. U každého pole je pro čtečku k dispozici původní počet. Pokud je nový údaj chybný, předchází původnímu počtu vysvětlení chyby.
- Po ovládání přiblížení mapy přejdi klávesou Tab na tlačítko **Přejít na úpravu zásob**. Enter tě přesune na první vojenskou hodnost ve vybrané budově. Dalším stiskem Tab místo Enter můžeš pokračovat v procházení mapy.
- Tlačítko **Zpět** vrací poslední úpravu i po změně hráče. Klávesová zkratka Ctrl+Z v poli používá vlastní historii prohlížeče. Při změně budovy dostaneš nová pole.
- **Obnovit původní počty** se týká vybrané budovy. I tuto akci lze vrátit. Hromadné přičtení 10 vojáků ke každé z pěti hodností přidá celkem 50 vojáků. Po úspěšném přičtení uvidíš název budovy, původní součet i výsledek. Pole s částkou se vyprázdní. Když editor přičtení odmítne, zůstane částka v poli k opravě.
- Mapu můžeš zvětšit až na 400 %. Po přiblížení ji posouvej prstem nebo šipkami, když má mapa fokus. Po otočení displeje zůstane vybraná budova vidět i v seznamu. Pokud si mapu ručně posuneš jinam, editor tě nevrátí zpátky.
- Při zavírání v editoru nebo výměně souboru musíš nepotvrzené úpravy výslovně zahodit. Při zavření karty rozhoduje o zobrazení varování prohlížeč. Editor rozpracované změny na disk průběžně neukládá.

## Když se soubor neotevře

- **S900** editor přijme jako alternativní název pro první slot, pokud uvnitř skutečně jsou data TRANS. Při stažení obnoví název `TRANS900.DAT`.
- **MAILS900.DAT** obsahuje zprávy. Pro inventář vyber `TRANS900.DAT`. Přejmenování souboru MAILS nepomůže.
- **ZIP** nejprve rozbal. Ve složce se vybírají jen přímo uložené soubory. Vnořené zálohy se do výběru nemíchají.
- **Stejně pojmenované kopie** se stejnou velikostí a časem změny se mohou uvnitř lišit. Otevři vybraný soubor samostatně. Ostatní rozlišitelné soubory v seznamu zůstanou.
- **Chybějící budova** může mít nejednoznačnou vazbu mezi záznamem budovy, vlajkou a skladem. Pokud má více ověřených budov stejné souřadnice, editor je všechny vynechá. Při rozporu v počtu obsazených budov otevření odmítne.

Stručnou historii verzí najdeš v nápovědě editoru a na [samostatné stránce](changelog.html#cs).

## Úpravy zdrojového kódu

Nainstaluj Node.js 24 a ve VS Code otevři složku s `package.json`. V terminálu spusť `npm run setup`. Příště stačí `npm start`. Pokud PowerShell nepovolí skript npm, použij `npm.cmd run setup`.

Samostatné HTML znovu vytvoříš pomocí `npm run build`. Najdeš ho v `dist/Settlers-II-Gold-editor.html`. Pro úplné ověření nainstaluj Git, spusť `npm run browsers` a potom `npm run check`. Při přechodu z verze 1.1.3 nejprve spusť `npm ci` a pak zopakuj oba příkazy. Playwright 1.66.1 používá nové verze prohlížečů. Podrobný [průvodce pro vývojáře](architecture.md) vysvětluje strukturu a rozšiřování editoru.
