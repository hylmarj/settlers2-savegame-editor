# Edytor zapisów gry The Settlers II Gold Edition i Return to the Roots

[Instrukcja ze zrzutami ekranu](https://hylmarj.github.io/settlers2-savegame-editor/pl/guide/)

**Zanim cokolwiek zmienisz, zrób kopię całego folderu `SAVE`.**

[Otwórz edytor po polsku](https://hylmarj.github.io/settlers2-savegame-editor/pl/). Aby korzystać z niego bez internetu, pobierz plik `Settlers-II-Editor-vX.Y.Z.html` z sekcji **Assets** na [stronie najnowszego wydania](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest) i otwórz go w przeglądarce. Zamiast `X.Y.Z` w nazwie pliku zobaczysz numer wersji. Jeśli widzisz angielski interfejs, z listy języków w prawym górnym rogu wybierz **Polski**. Po zmianie języka zachowasz wybrany budynek, wpisane wartości i historię zmian.

Pliki zostają na Twoim urządzeniu. Edytor nie zapisuje zmian na dysku automatycznie. Jeśli chcesz najpierw obejrzeć mapę i zapasy, wybierz **Otwórz przykład**. Przykład zawiera fikcyjne dane i nie pozwala pobrać pliku.

![Jak zacząć](images/welcome-pl.jpg)

## Return to the Roots (.sav)

Edytor obsługuje pliki .sav z RttR w wersji wewnętrznej 9, 14 lub 15. W portach, magazynach i sztabach możesz też zmieniać liczbę pracowników według zawodu. Dodatkowe towary i zawody zależą od włączonych dodatków.

1. Zapisz grę, zamknij ją i zrób kopię zapasową poza folderem `SAVE`. Przeciągnij plik `.sav` do edytora lub kliknij **Otwórz zapis**. Edytor rozpozna grę. Sprawdź jej nazwę, gracza i współrzędne budynku.
2. Zmień liczbę desek w porcie. Jeżeli z 20 desek dostępnych jest 18, po wpisaniu 25 dostępne będą 23. Dwie deski pozostaną zarezerwowane. Zapas gracza wzrośnie o pięć. Trwające wyprawy i jednostki poza magazynem pozostaną bez zmian.
3. Sprawdź zmiany, potwierdź wykonanie kopii zapasowej i pobierz plik. Sprawdź, czy plik się pobrał. Zachowaj nowy plik `.sav` pod inną nazwą obok oryginału i otwórz go w odpowiedniej wersji RttR. Sprawdź zapasy budynku i gracza. Zapisz grę i wczytaj ją ponownie. W razie problemów wróć do kopii zapasowej. Zmiana rozszerzenia nie zamienia formatu DAT w SAV ani odwrotnie.

![Port w RttR po zmianie liczby desek. Razem 25, dostępne 23, minimum 2.](images/rttr-pl.jpg)

Na pasku wyboru budynku kliknij **Zawody cywilne**, aby przejść do listy profesji. **Mięso** pochodzi z rzeźni, a **Szynka** z hodowli świń.

Minimum chroni zarezerwowane zapasy oraz żołnierzy, którzy już noszą zbroję. Obowiązuje przy zmianach pojedynczych i zbiorczych. Jeśli zarezerwowano jedną kłodę i dwie deski, najmniejsza wartość dla całej grupy to 2.

Jeśli grasz bez innych osób, edytor najpierw wybiera twój sztab. Jeśli już go nie masz, otwiera twój pierwszy dostępny magazyn lub port. W grze jednoosobowej zobaczysz ostrzeżenie o zmianach u graczy komputerowych, nawet jeśli nie zajmujesz pierwszego miejsca na liście. Gdy gra kilka osób, w podsumowaniu znajdziesz nazwy wszystkich graczy, których zapasy się zmieniły.

Jeśli nie masz już sztabu, magazynu ani portu, edytor może wybrać budynek innego gracza. Przed zmianą zapasów sprawdź, do kogo należy.

Port pojawi się na liście po zakończeniu budowy. Punkt portowy wskazuje miejsce, w którym można zbudować port. W stoczni buduje się statki.

Dla pliku `Island.sav` edytor proponuje nazwę `Island-edited.sav`. Zachowaj oba pliki i wczytaj zmienioną kopię w tej samej wersji RttR.

Po wznowieniu gry RttR 0.9.5 stopniowo zwiększa lub zmniejsza liczbę osadników w każdym magazynie do 100.

## Gold Edition dla DOS 1.51 (.DAT)

1. Zapisz grę, zamknij ją i skopiuj cały folder `SAVE` w bezpieczne miejsce.
2. Kliknij **Otwórz zapis**. Pierwszemu miejscu na liście zapisów odpowiada plik `TRANS900.DAT`, drugiemu `TRANS901.DAT`. Możesz też wybrać **Otwórz folder**, wskazać `SAVE` i wybrać zapis z listy.
3. Kliknij numer budynku na mapie lub wybierz go z listy. Sprawdź właściciela i współrzędne. Edytor oznacza pierwszego gracza jako **Ty**, a pozostałych jako przeciwników. Nie uwzględnia sojuszy. Kolory graczy mogą różnić się od tych w grze.
4. Wpisz nowe wartości. Dla każdego rodzaju towaru możesz podać od 0 do 30 000 sztuk, a dla każdego stopnia od 0 do 9999 żołnierzy. Wpisuj liczby całkowite bez spacji. Możesz przejść do następnego magazynu i zmienić zapasy również tam.
5. W sekcji **Zmiany** rozwiń listę budynków i sprawdź, co zmieni się u każdego gracza. Przycisk **Przejdź do pierwszego błędu** przenosi do odpowiedniego pola nawet wtedy, gdy grupa jest zwinięta. Potwierdź, że masz kopię zapasową całego folderu SAVE, i kliknij **Pobierz**.
6. Sprawdź, czy plik jest w folderze pobranych plików. Dopiero wtedy kliknij **Potwierdź pobranie**. Jeśli pliku brakuje, wybierz **Pobierz ponownie**. Gdy ponowne pobranie się nie uda, edytor wyświetli błąd. Wcześniejsze potwierdzenie nadal dotyczy tej samej zawartości. Po kolejnej zmianie pobierz nową kopię i potwierdź jej pobranie.
7. Porównaj **Plik źródłowy** z polem **Nazwa pliku dla DOS**. Pliki `TRANS901(1).DAT` i `TRANS901.DAT` mogą zawierać różne zapisy. Użyj nazwy z drugiego pola. Usuń dodatkowy numer, np. `(2)`, jeśli dopisała go przeglądarka.
8. W roboczym folderze `SAVE` zastąp tylko odpowiedni plik TRANS. Pozostałe pliki muszą pochodzić z tego samego zapisu. W grze naciśnij F1 i wczytaj ten sam zapis. Jeśli coś się nie zgadza, zamknij grę i przywróć cały folder z kopii zapasowej.

### Jak sprawdzić wynik w grze

Utwórz dwie kopie robocze tego samego zapisu. W pierwszej dodaj jedną deskę do dodatkowego magazynu, w drugiej dodaj do tego samego magazynu jednego generała. Zanotuj gracza, współrzędne, początkowe liczby, numer zapisu i nazwę pliku TRANS. W każdej kopii roboczej zastąp tylko właściwy plik TRANS.

Wczytaj każdą kopię osobno klawiszem F1. Sprawdź magazyn, sztab i zapasy przeciwnika. Poszukaj generała także w rezerwie i garnizonach. Zapisz grę na wolnym miejscu, wczytaj ją ponownie i otwórz nowy plik TRANS w edytorze. Rozpoznawaj magazyny po graczu i współrzędnych, bo numery na mapie mogą się zmienić. Zanotuj wyniki w [tabeli kontrolnej](verification.md#dos-151-acceptance-record). Jeśli nie potrafisz wyjaśnić rozbieżności, przywróć kopię zapasową.

![Mapa dróg i budynków, pola do edycji zapasów i żołnierzy oraz lista zmian.](images/editor-pl.jpg)

## Kiedy pojawia się ostrzeżenie o wielkości armii

Edytujesz liczbę żołnierzy w budynkach. Jednostki w terenie pozostają bez zmian. Po wczytaniu zapisu gra może przenieść część żołnierzy do rezerwy sztabu. W księdze w sztabie sprawdzisz liczbę ludzi na drugiej stronie, a rezerwę na trzeciej.

- **W jednym budynku** ostrzeżenie pojawia się, gdy łączna liczba żołnierzy wzrosła w porównaniu z oryginałem i po zmianie przekracza 1000. Zmiana z 990 na 1001 wywoła ostrzeżenie. Zmiana z 1200 na 1100 go nie wywoła.
- **U jednego gracza** edytor sumuje przyrosty i ubytki we wszystkich jego budynkach. Ostrzeżenie **Przyrost armii > 1000** pojawia się tylko wtedy, gdy łączny przyrost przekracza 1000. Dodanie po 600 żołnierzy w dwóch magazynach daje **+1200**. Przeniesienie 600 żołnierzy między magazynami tego samego gracza daje zero, więc wiersz się nie pojawi. Jeśli liczba żołnierzy któregoś stopnia jest błędna, zamiast wyniku zobaczysz **Popraw**.

Ostrzeżenie o przyroście armii widać w nagłówku sekcji **Zmiany** i na przycisku pobierania. Szczegóły dla każdego gracza znajdziesz na liście zmian. Ostrzeżenie nie blokuje pobrania. Próg 1000 służy wyłącznie jako wskazówka. Nie wiadomo, przy jakiej liczbie jednostek gra może przestać działać stabilnie.

## Praca z kilkoma budynkami

- Czytnik ekranu odczytuje numer znacznika na mapie. Przy każdym polu podaje wartość początkową, a w razie błędu najpierw wyjaśnia, co należy poprawić.
- Za przyciskami powiększenia mapy klawisz Tab prowadzi do przycisku **Przejdź do zapasów**. Naciśnij Enter, aby przejść do pierwszego stopnia wojskowego, albo ponownie Tab, aby przejść do mapy.
- **Cofnij** odwraca ostatnią zmianę nawet po wybraniu innego gracza. Skrót Ctrl+Z w polu tekstowym korzysta z historii przeglądarki. Po zmianie budynku edytor wyświetla nowe pola.
- **Przywróć stan początkowy** działa tylko w wybranym budynku. Tę operację też można cofnąć.
- W sekcji **Edycja grupowa** operacja **Ustaw** zastępuje wartości, a **Dodaj** zwiększa każdą o wpisaną liczbę. Dodanie po 10 żołnierzy każdego z pięciu stopni daje łącznie 50. Po dodaniu edytor pokaże budynek i sumy przed zmianą i po niej, a pole liczby zostanie wyczyszczone. Jeśli edytor odrzuci zmianę, wpisana liczba pozostanie w polu do poprawy.
- Mapę możesz powiększyć do 400%. Przesuwaj ją palcem lub strzałkami, gdy jest aktywna. Po obróceniu ekranu lub zmianie języka wybrany budynek pozostanie widoczny na liście.
- Dopóki nie potwierdzisz pobrania, edytor zapyta, czy odrzucić zmiany, gdy zamkniesz zapis lub otworzysz inny. Przy zamykaniu karty o wyświetleniu ostrzeżenia decyduje przeglądarka.

## Gdy plik się nie otwiera lub brakuje budynku

- **S900** może być inną nazwą pierwszego zapisu, o ile plik rzeczywiście zawiera dane TRANS. Edytor przywróci przy pobieraniu nazwę `TRANS900.DAT`.
- **MAILS900.DAT** zawiera wiadomości. Wybierz `TRANS900.DAT`, aby zmienić zapasy. Sama zmiana nazwy pliku MAILS nie pomoże.
- **ZIP** trzeba najpierw rozpakować. Na liście pojawią się tylko pliki z wybranego folderu. Kopie z podfolderów nie trafią na listę.
- **Kopie o tej samej nazwie, rozmiarze i czasie modyfikacji** mogą różnić się zawartością. Otwórz wybraną kopię osobno. Pozostałe zapisy, które można rozróżnić, nadal będą dostępne na liście.
- **Brakujący budynek** może mieć niejednoznaczne powiązanie z flagą i zapasami. Jeśli kilka budynków ma te same współrzędne, edytor pomija je wszystkie. Jeśli liczba zajętych rekordów budynków nie zgadza się z danymi w nagłówku, edytor odmawia otwarcia zapisu.

Historię wersji znajdziesz w sekcji **Pomoc** oraz na [osobnej stronie](changelog.html#pl).

## Uruchamianie ze źródeł

Zainstaluj Node.js 24 i Git. W VS Code otwórz folder z plikiem `package.json` i uruchom w terminalu `npm run setup`. Przy kolejnym uruchomieniu wystarczy `npm start`. Jeśli PowerShell blokuje skrypt npm, użyj `npm.cmd run setup`.

Polecenie `npm run build` tworzy samodzielny plik `dist/Settlers-II-Gold-editor.html`. Aby uruchomić wszystkie kontrole po aktualizacji projektu, wykonaj kolejno `npm ci`, `npm run browsers` i `npm run check`. Więcej informacji zawiera [przewodnik dla programistów](architecture.md).
