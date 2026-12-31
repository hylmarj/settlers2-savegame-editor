# Editor uložených pozic The Settlers II Gold Edition a Return to the Roots

**Před úpravou zazálohuj celou složku SAVE.**

[Otevřít editor v češtině](https://hylmarj.github.io/settlers2-savegame-editor/cs/) · [Obrázkový průvodce](https://hylmarj.github.io/settlers2-savegame-editor/cs/guide/)

Pro práci bez internetu si z [nejnovějšího vydání](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest) v části **Assets** stáhni `Settlers-II-Editor-vX.Y.Z.html` a otevři ho v prohlížeči. Místo `X.Y.Z` je v názvu souboru číslo verze. Pokud je rozhraní v jiném jazyce, vyber v rozbalovací nabídce nahoře **Čeština**. Při změně jazyka zůstane vybraná budova vidět v seznamu a zachovají se i rozepsané hodnoty a historie úprav.

Soubory zůstávají na tvém zařízení. Po zavření stránky se neuložené změny ztratí. Přes **Vyzkoušet ukázku** si můžeš editor projít se smyšlenými daty. Stažení je v ukázce vypnuté.

![Jak začít](images/welcome-cs.jpg)

## Return to the Roots (.sav)

RttR používá soubory .sav. Editor podporuje vnitřní verze 9, 14 a 15. V přístavu, skladu i velitelství můžeš měnit také počty civilistů podle profese. Další zboží a profese závisí na zapnutých rozšířeních.

1. Ulož hru, ukonči ji a mimo složku `SAVE` si udělej zálohu. Přetáhni soubor `.sav` do editoru nebo použij **Otevřít pozici**. Hru pozná editor sám. Zkontroluj označení hry, hráče a souřadnice budovy.
2. Změň třeba počet prken v přístavu. Pokud ze 20 prken zbývá 18 dostupných a nastavíš 25, hra bude mít 23 dostupných. Dvě rezervovaná prkna zůstanou rezervovaná. Součet hráče vzroste o pět. Do rozběhnutých výprav ani do jednotek v terénu editor nezasahuje.
3. Zkontroluj přehled změn, potvrď zálohu a stáhni kopii. Ověř stažení a přesuň nový `.sav` pod jiným názvem vedle původní pozice. Otevři kopii v odpovídající verzi RttR. Ověř sklad a součet hráče, hru znovu ulož a načti. Při chybě se vrať k záloze. Přejmenování souboru mezi DAT a SAV žádnou pozici nepřevede.

![Přístav v RttR po úpravě zásob prken. Celkem 25, k dispozici 23, minimum 2.](images/rttr-cs.jpg)

V liště s výběrem budovy klikni na **Civilní profese**. V zásobách najdeš pod názvem **Maso** výrobek řezníka a pod názvem **Vepř** produkt chovatele prasat.

Minimum chrání rezervované zásoby a u vojáků také ty, kteří už mají zbroj. Platí pro jednotlivé i hromadné úpravy. Když je rezervovaná jedna kláda a dvě prkna, můžeš pro celou skupinu zadat nejméně 2. Druhá a čtvrtá hodnost se v RttR jmenují Desátníci a Plukovníci.

Pokud jsi jediný lidský hráč, editor nejdřív vybere tvoje velitelství. Pokud už ho nemáš, otevře tvůj první dostupný sklad nebo přístav. Ve hře pro jednoho tě editor upozorní na změny u počítače, i když nejsi první hráč. Pokud hraje víc lidí, uvidíš jména všech hráčů, kterým jsi změnil zásoby.

Když už nemáš velitelství, sklad ani přístav, editor může vybrat budovu jiného hráče. Před úpravou zkontroluj, komu patří.

Přístav se v seznamu objeví až po dokončení stavby. Přístavní bod označuje místo, kde lze přístav postavit. Loděnice slouží ke stavbě lodí.

Pro soubor `Island.sav` editor navrhne název `Island-edited.sav`. Ponech si oba soubory a upravenou kopii načti ve stejné verzi RttR.

Po spuštění simulace v RttR 0.9.5 hra v každém skladu postupně zvyšuje nebo snižuje počet pomocníků směrem ke 100.

V obou hrách může mít hráč více velitelství. Každé má vlastní číslo a zásoby. Zkontroluj hráče a souřadnice. Úpravy všech velitelství stáhneš v jednom souboru.

## Vojenské budovy

Začínáš ve skladech. Přepni na Vojenské budovy a filtruj mapu podle hráče, typu nebo stavu. Volná místa už zohledňují rezervace. Obě mapy sdílejí historii změn a vše stáhneš v jednom souboru.

Vyber hodnost a změnu potvrď. Samotné šipky posádku nezmění. Před hromadnou úpravou zkontroluj budovy a jejich omezení v náhledu. Celou dávku vrátíš jedním krokem zpět.

V Goldu ponech v každé obsazené budově alespoň jednoho vojáka. Vypnutím příjmu zrušíš objednávky dosud neodeslaných mincí. Mince na cestě dorazí.

Některé volby jsou zamčené kvůli probíhajícím objednávkám, stavu vojáků nebo herním událostem. Po načtení může hra podle vojenského nastavení poslat část posádky zpět do skladu.

V obsazené budově v RttR musí zůstat alespoň jeden voják. Upravovat můžeš jen zdravé vojáky bez aktivního úkolu. Objednaná mince zabírá místo a do jejího doručení nelze přepnout příjem.

**Kolik se vejde do strážní věže?** V obou hrách má věž místo pro 6 vojáků a 4 mince. Když jsou dvě místa rezervovaná a jedna mince už je na cestě, můžeš mít přímo ve věži nejvýš 4 vojáky (4/6) a 3 mince (3/4). Bez rezervací a objednávek je limit 6/6 a 4/4. Některé volby přesto můžou zůstat zamčené.

### Hromadné úpravy

Vyber hráče a operaci. Zahrnou se jen budovy odpovídající filtrům na mapě. Volba všech hráčů zahrne i soupeře. Než změnu potvrdíš, zkontroluj v náhledu počet budov a vojáků.

Ve strážnici je jeden vojín a dvě volná místa. Když je doplníš generály, zůstane ti vojín a přibudou dva generálové. Když místo toho původní posádku změníš na generály, bude ve strážnici jediný generál. Tlačítkem Zpět vrátíš celou hromadnou úpravu.

Budovy s omezením se přeskočí. S doplňkem Leather Economy se zásoba zbrojí počítá zvlášť od zbrojí, které vojáci nosí.

**Zásoba zbrojí** · Zbroj přiděluje hra. Vojákům ve zbroji nelze změnit hodnost ani je odebrat. Objednaná zbroj zabírá místo. Dokud nedorazí, nelze přepnout příjem zbrojí.

![Pevnost se dvěma vojáky a třemi mincemi v RttR.](images/military-cs.jpg)

## Gold Edition pro DOS 1.51 (.DAT)

V Goldu najdeš v části Civilní profese 24 profesí a přepravní osly. Změny se týkají jen volných pracovníků a oslů ve vybrané budově. Lidé na pracovištích tam zůstávají. Jakmile hra pokračuje, počty se mohou měnit.

Úprava zásob v Gold mění stav vybrané budovy a nepřepočítává všechny souhrnné statistiky hráče.

1. Ulož hru, ukonči ji a zkopíruj celou složku `SAVE` na bezpečné místo.
2. Klikni na **Otevřít pozici**. Pro první slot vyber `TRANS900.DAT`, pro druhý `TRANS901.DAT`. Můžeš také kliknout na **Otevřít složku**, zvolit `SAVE` a vybrat slot ze seznamu.
3. Na mapě klikni na číslo budovy nebo ji vyber v seznamu. Zkontroluj hráče a souřadnice. Barvy v editoru nemusí odpovídat barvám ve hře. Hráče 1 editor označuje jako tebe, ostatní jako soupeře. Spojenectví nerozlišuje.
4. Uprav počty a klidně přepni na další sklad. Ve skladech lze u zboží zadat 0 až 30 000 kusů od druhu a u vojáků 0 až 9 999 od hodnosti. Zadávej celá čísla bez mezer. Limity určuje editor. Hra může při příliš vysokém počtu postav narazit na vlastní omezení.
5. V přehledu **Změny** rozbal budovy a zkontroluj, komu se co změní. Tlačítko **Přejít na první chybný údaj** tě zavede přímo k poli, i když je skupina změn sbalená. Potvrď zálohu a stáhni kopii.
6. Ověř, že máš soubor ve stažených souborech. Teprve potom klikni na **Potvrdit stažení kopie**. Když soubor chybí, klikni na **Stáhnout znovu**. Když další pokus selže, zobrazí se jen chyba. Předchozí potvrzení platí pro stejný obsah. Po změně počtů si stáhni a potvrď novou kopii.
7. V záhlaví vidíš původní jméno vybraného souboru. Použij přesně ten název, který u stažení vidíš v řádku **Název souboru pro DOS**. To platí i v případě, že prohlížeč k názvu přidal třeba `(2)`. Pozor, `TRANS901(1).DAT` a `TRANS901.DAT` můžou obsahovat úplně jiné pozice. Ověř si správnou složku a teprve tam nahraď odpovídající TRANS pod názvem pro DOS. Ponech ostatní soubory ze stejného okamžiku uložení. Ve hře stiskni F1 a načti stejný slot. Pokud něco nesedí, po ukončení hry vrať celou zálohu.

### Volní vojáci a obránci velitelství

V Goldu otevři knihu ve velitelství. Na druhé stránce najdeš volné vojáky a na třetí zálohu. Když u některé hodnosti změníš počet na kladné číslo, editor u ní zároveň doplní chybějící obránce do zálohy. Když chybí jeden obránce a zadáš 100, budeš mít 100 volných vojáků a k tomu jednoho nového obránce. Při zadání nuly zůstane záloha beze změny. Totéž platí pro hodnosti, které jsi neupravil.

V přehledu **Změny** uvidíš doplněné obránce zvlášť. Započítají se do přírůstku vojáků za hráče. Upozornění u samotné budovy vychází z pěti polí s počty vojáků. Jakmile budeš pokračovat ve hře, můžou vojáci vyrazit do dalších budov.

### Jak ověřit upravenou pozici ve hře

Z jedné zálohy si připrav dvě samostatné pracovní kopie. V první přidej do vedlejšího skladu jedno prkno, ve druhé přidej do téhož skladu jednoho generála. Poznamenej si hráče, souřadnice, původní počty, číslo slotu a jméno souboru TRANS. V každé kopii nahraď jen příslušný soubor TRANS.

Každou kopii načti ve hře přes F1. Zkontroluj vybraný sklad, velitelství a soupeře. U generála se podívej také do zálohy a posádek. Ulož hru do volného slotu, znovu ho načti a jeho TRANS otevři v editoru. Sklady porovnej podle hráče a souřadnic. Čísla značek se mohou po uložení změnit. Výsledky si poznamenej do [tabulky pro ověření hry](verification.md#dos-151-acceptance-record). Pokud rozdíl nedokážeš vysvětlit, vrať celou zálohu.

![Mapa, vybrané velitelství, zásoby a přehled změn v editoru](images/editor-cs.jpg)

## Najít zásoby

V části Najít zásoby vyber hráče a položku vyhledej nebo zvol ze seznamu. Každý řádek upravuje jednu budovu. Tlačítka s plusem přičítají k aktuálnímu počtu. Obnovit zobrazené počty vrátí původní hodnoty jen u této položky ve viditelných řádcích. Celou obnovu vrátíš jedním krokem zpět.

![Prkna ve velitelství a skladech vybraného hráče.](images/finder-cs.jpg)

## Kontrola počtu vojáků

V přehledu **Změny** uvidíš u každého hráče, o kolik se po úpravách zvýší nebo sníží celkový počet vojáků v jeho budovách. Editor porovnává nové počty se stavem při otevření pozice.

Když přidáš do dvou skladů stejného hráče po 600 vojácích, přehled ukáže **+1 200** a upozorní na velkou armádu. Pokud 600 vojáků přesuneš z jednoho skladu do druhého u stejného hráče, součet se nezmění a řádek se nezobrazí. Dokud je některá hodnost vyplněná chybně, u příslušného hráče uvidíš **Opravit**.

Editor rozlišuje dvě upozornění.

- **Za hráče** se upozornění zobrazí, když čistý přírůstek ve všech jeho budovách dohromady přesáhne 1 000 vojáků. Při přírůstku přesně 1 000 se nezobrazí. Text **Nárůst armády > 1 000** uvidíš v záhlaví přehledu i na tlačítku pro stažení. Podrobnosti o jednotlivých hráčích najdeš v seznamu změn.
- **U jedné skladovací budovy** se upozornění zobrazí, když se počet vojáků oproti původnímu stavu zvýší a nový součet všech hodností v budově přesáhne 1 000. Zvýšení z 990 na 1 010 upozornění vyvolá. Snížení z 1 200 na 1 100 ho nevyvolá.

Upozornění nebrání stažení. Skutečná hranice, při které by se hra mohla chovat nestabilně, není ověřená.

## Práce s více budovami

- Značky na mapě mají v přístupném názvu i zobrazené číslo. U každého pole je pro čtečku k dispozici původní počet. Pokud je nový údaj chybný, předchází původnímu počtu vysvětlení chyby.
- Po ovládání přiblížení mapy přejdi klávesou Tab na tlačítko **Přejít na úpravu zásob**. Enter tě přesune na první vojenskou hodnost ve vybrané budově. Dalším stiskem Tab místo Enter můžeš pokračovat v procházení mapy.
- Tlačítko **Zpět** vrací poslední úpravu i po změně hráče. Klávesová zkratka Ctrl+Z v poli používá vlastní historii prohlížeče. Při změně budovy dostaneš nová pole.
- **Obnovit původní počty** se týká vybrané budovy. I tuto akci lze vrátit. Když ke každé z pěti hodností přičteš 10, přibude 50 volných vojáků. V Goldu se k nim můžou přidat ještě obránci velitelství. Po úspěšném přičtení uvidíš název budovy, původní součet i výsledek. Pole s částkou se vyprázdní. Když editor přičtení odmítne, zůstane částka v poli k opravě.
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

Samostatné HTML znovu vytvoříš pomocí `npm run build`. Najdeš ho v `dist/Settlers-II-Gold-editor.html`. Pro úplné ověření nainstaluj Git, spusť `npm ci`, `npm run browsers` a potom `npm run check`. Podrobný [průvodce pro vývojáře](architecture.md) vysvětluje strukturu a rozšiřování editoru.
