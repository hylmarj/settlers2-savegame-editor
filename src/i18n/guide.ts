import type { Language } from './Language';

/** Instructions specific to the illustrated RttR example, outside the offline editor. */
interface GuideText {
  /** Distinguishes a completed harbor from a site and a shipyard. */
  readonly harbor: string;
  /** Explains the visible and available quantities before and after the edit. */
  readonly example: string;
  /** Accessible alternative for the localized harbor screenshot. */
  readonly screenshot: string;
  /** Explains reservations and soldiers protected by armor. */
  readonly minimum: string;
  /** Explains the initial selection and owner notices for each lobby composition. */
  readonly owners: string;
  /** Describes the helper adjustment specific to version 0.9.5. */
  readonly helpers: string;
  /** Gives the input name and the suggested output name. */
  readonly copy: string;
}

/** Keep these quantities in sync with the synthetic harbor in scripts/screenshots.mjs. */
export const guideText = {
  en: {
    harbor:
      'A harbor appears in the list once construction is complete. A harbor site marks where you can build one. A shipyard builds ships.',
    example:
      'The harbor holds 20 boards, of which 18 are available. Enter 25. The two reserved boards stay reserved, leaving 23 available. The player total goes up by five.',
    screenshot: 'RttR harbor after editing the boards. Total 25, available 23, minimum 2.',
    minimum:
      'The minimum protects reserved stock and, for soldiers, those already wearing armor. It applies to individual edits and bulk changes. If one log and two boards are reserved, the smallest value you can set for the whole group is 2.',
    owners:
      'When you are the only human player, the editor selects your headquarters first. If you have lost it, the editor opens your first available warehouse or harbor. In a single-player game, the review flags changes to computer-controlled players even if you are in a later slot. With several human players, it lists everyone whose inventory you changed.',
    helpers:
      'After you resume play, RttR 0.9.5 gradually adjusts the number of helpers in each warehouse toward 100.',
    copy: 'For Island.sav the editor suggests Island-edited.sav. Keep both files and load the edited copy in the same version of RttR.',
  },
  cs: {
    harbor:
      'Přístav se v seznamu objeví až po dokončení stavby. Přístavní bod označuje místo, kde lze přístav postavit. Loděnice slouží ke stavbě lodí.',
    example:
      'V přístavu je 20 prken, z toho 18 volných. Zadej 25. Dvě prkna zůstanou rezervovaná, takže volných bude 23. Celkový počet prken hráče se zvýší o pět.',
    screenshot: 'Přístav v RttR po úpravě zásob prken. Celkem 25, k dispozici 23, minimum 2.',
    minimum:
      'Minimum chrání rezervované zásoby a u vojáků také ty, kteří už mají zbroj. Platí pro jednotlivé i hromadné úpravy. Když je rezervovaná jedna kláda a dvě prkna, můžeš pro celou skupinu zadat nejméně 2. Druhá a čtvrtá hodnost se v RttR jmenují Desátníci a Plukovníci.',
    owners:
      'Pokud jsi jediný lidský hráč, editor nejdřív vybere tvoje velitelství. Pokud už ho nemáš, otevře tvůj první dostupný sklad nebo přístav. Ve hře pro jednoho tě editor upozorní na změny u počítače, i když nejsi první hráč. Pokud hraje víc lidí, uvidíš jména všech hráčů, kterým jsi změnil zásoby.',
    helpers:
      'Po spuštění simulace v RttR 0.9.5 hra v každém skladu postupně zvyšuje nebo snižuje počet pomocníků směrem ke 100.',
    copy: 'Pro soubor Island.sav editor navrhne název Island-edited.sav. Ponech si oba soubory a upravenou kopii načti ve stejné verzi RttR.',
  },
  ru: {
    harbor:
      'Порт появится в списке после завершения строительства. Точка для порта показывает, где его можно построить. На верфи строят корабли.',
    example:
      'В порту 20 досок, из них доступно 18. Введите 25. Две доски останутся в резерве, поэтому доступно будет 23. Общее число досок игрока увеличится на пять.',
    screenshot: 'Порт в RttR после изменения запаса досок. Всего 25, доступно 23, минимум 2.',
    minimum:
      'Минимум защищает зарезервированные запасы и солдат, которые уже носят доспехи. Он действует и при изменении одной позиции, и при групповой правке. Если зарезервированы одно бревно и две доски, для всей группы можно задать не меньше 2.',
    owners:
      'Если вы играете без других людей, редактор сначала выбирает ваш штаб. Если вы его потеряли, откроется ваш первый доступный склад или порт. В одиночной игре редактор предупредит об изменениях у компьютерных игроков, даже если вы не первый в списке. Если играют несколько человек, в сводке появятся имена всех игроков, чьи запасы вы изменили.',
    helpers:
      'После возобновления игры RttR 0.9.5 постепенно доводит число подсобных рабочих на каждом складе до 100, увеличивая или уменьшая его.',
    copy: 'Для файла Island.sav редактор предлагает имя Island-edited.sav. Сохраните оба файла и загрузите изменённую копию в той же версии RttR.',
  },
  uk: {
    harbor:
      "Порт з'явиться у списку після завершення будівництва. Позначка для порту показує, де його можна збудувати. На верфі будують кораблі.",
    example:
      "У порту 20 дощок, з них доступно 18. Введіть 25. Дві дошки залишаться в резерві, тож доступно буде 23. Загальна кількість дощок гравця зросте на п'ять.",
    screenshot: 'Порт у RttR після зміни запасу дощок. Усього 25, доступно 23, мінімум 2.',
    minimum:
      'Мінімум захищає зарезервовані запаси та солдатів, які вже мають обладунки. Він діє як для окремих, так і для групових змін. Якщо зарезервовано одну колоду й дві дошки, для всієї групи можна вказати щонайменше 2.',
    owners:
      "Якщо ви граєте без інших людей, редактор спочатку вибирає ваш штаб. Якщо ви його втратили, відкриється ваш перший доступний склад або порт. У грі для одного редактор попередить про зміни у гравців під керуванням комп'ютера, навіть якщо ви не перші в списку. Якщо грають кілька людей, у підсумку з'являться імена всіх гравців, чиї запаси ви змінили.",
    helpers:
      'Після відновлення гри RttR 0.9.5 поступово збільшує або зменшує кількість підсобних робітників на кожному складі до 100.',
    copy: 'Для файлу Island.sav редактор пропонує назву Island-edited.sav. Збережіть обидва файли та завантажте змінену копію в тій самій версії RttR.',
  },
  de: {
    harbor:
      'Ein Hafen erscheint in der Liste, sobald er fertig gebaut ist. Ein Hafenplatz zeigt, wo du einen Hafen bauen kannst. In der Werft entstehen Schiffe.',
    example:
      'Im Hafen liegen 20 Bretter, davon sind 18 verfügbar. Gib 25 ein. Zwei Bretter bleiben reserviert, also sind jetzt 23 verfügbar. Der Gesamtbestand des Spielers steigt um fünf.',
    screenshot:
      'Hafen in RttR nach der Änderung. Insgesamt 25 Bretter, davon 23 verfügbar, Minimum 2.',
    minimum:
      'Das Minimum schützt reservierte Bestände und Soldaten, die bereits eine Rüstung tragen. Es gilt für einzelne Änderungen und für Gruppenänderungen. Sind ein Baumstamm und zwei Bretter reserviert, kannst du für die gesamte Gruppe mindestens 2 einstellen.',
    owners:
      'Wenn du als einziger Mensch mitspielst, wählt der Editor zuerst dein Hauptquartier aus. Hast du es verloren, öffnet er dein erstes verfügbares Lagerhaus oder deinen ersten Hafen. Im Einzelspiel weist die Übersicht auf Änderungen bei Computerspielern hin, auch wenn du nicht an erster Stelle stehst. Spielen mehrere Menschen mit, siehst du die Namen aller Spieler, deren Bestände du geändert hast.',
    helpers:
      'Wenn du weiterspielst, erhöht oder senkt RttR 0.9.5 die Zahl der Gehilfen in jedem Lager schrittweise auf 100.',
    copy: 'Für Island.sav schlägt der Editor den Namen Island-edited.sav vor. Behalte beide Dateien und lade die bearbeitete Kopie in derselben Version von RttR.',
  },
  pl: {
    harbor:
      'Port pojawi się na liście po zakończeniu budowy. Punkt portowy wskazuje miejsce, w którym można zbudować port. W stoczni buduje się statki.',
    example:
      'W porcie jest 20 desek, z czego 18 jest dostępnych. Wpisz 25. Dwie deski pozostaną zarezerwowane, więc dostępne będą 23. Łączna liczba desek gracza wzrośnie o pięć.',
    screenshot: 'Port w RttR po zmianie liczby desek. Razem 25, dostępne 23, minimum 2.',
    minimum:
      'Minimum chroni zarezerwowane zapasy oraz żołnierzy, którzy już noszą zbroję. Obowiązuje przy zmianach pojedynczych i zbiorczych. Jeśli zarezerwowano jedną kłodę i dwie deski, najmniejsza wartość dla całej grupy to 2.',
    owners:
      'Jeśli jesteś jedynym graczem sterowanym przez człowieka, edytor najpierw wybiera twoją kwaterę główną. Jeśli już jej nie masz, otwiera twój pierwszy dostępny magazyn lub port. W grze jednoosobowej zobaczysz ostrzeżenie o zmianach u graczy komputerowych, nawet jeśli nie zajmujesz pierwszego miejsca na liście. Gdy gra kilka osób, w podsumowaniu znajdziesz nazwy wszystkich graczy, których zapasy się zmieniły.',
    helpers:
      'Po wznowieniu gry RttR 0.9.5 stopniowo zwiększa lub zmniejsza liczbę pomocników w każdym magazynie do 100.',
    copy: 'Dla pliku Island.sav edytor proponuje nazwę Island-edited.sav. Zachowaj oba pliki i wczytaj zmienioną kopię w tej samej wersji RttR.',
  },
  es: {
    harbor:
      'El puerto aparece en la lista cuando termina su construcción. El punto portuario indica dónde se puede construir un puerto. En el astillero se construyen barcos.',
    example:
      'El puerto tiene 20 tablones, de los que hay 18 disponibles. Escribe 25. Dos tablones siguen reservados, así que ahora hay 23 disponibles. El total del jugador aumenta en cinco.',
    screenshot: 'Puerto de RttR tras modificar los tablones. Total 25, disponibles 23, mínimo 2.',
    minimum:
      'El mínimo protege las existencias reservadas y a los soldados que ya llevan armadura. Se aplica tanto a cambios individuales como a cambios en grupo. Si hay una unidad de madera y dos tablones reservados, la cantidad mínima que puedes asignar a todo el grupo es 2.',
    owners:
      'Si eres el único jugador humano, el editor selecciona primero tu cuartel general. Si lo has perdido, abre tu primer almacén o puerto disponible. En una partida individual, el editor te avisa si cambias las existencias de jugadores controlados por el ordenador, aunque no seas el primer jugador. Si juegan varias personas, el resumen muestra los nombres de todos los jugadores afectados.',
    helpers:
      'Al reanudar la partida, RttR 0.9.5 aumenta o reduce poco a poco el número de ayudantes de cada almacén hasta llegar a 100.',
    copy: 'Para Island.sav, el editor propone el nombre Island-edited.sav. Conserva ambos archivos y carga la copia modificada en la misma versión de RttR.',
  },
  fr: {
    harbor:
      'Le port apparaît dans la liste une fois sa construction terminée. Un emplacement portuaire indique où vous pouvez construire un port. Le chantier naval sert à construire des navires.',
    example:
      'Le port contient 20 planches dont 18 sont disponibles. Saisissez 25. Deux planches restent réservées, ce qui laisse 23 planches disponibles. Le total du joueur augmente de cinq.',
    screenshot:
      'Port dans RttR après modification du stock de planches. Total 25, disponibles 23, minimum 2.',
    minimum:
      'Le minimum protège les stocks réservés et les soldats qui portent déjà une armure. Il vaut pour les modifications individuelles et groupées. Si une bûche et deux planches sont réservées, la valeur minimale pour tout le groupe est de 2.',
    owners:
      "Si vous êtes le seul joueur humain, l'éditeur sélectionne votre quartier général en priorité. Si vous l'avez perdu, il ouvre votre premier entrepôt ou port disponible. En solo, le récapitulatif signale les modifications chez les joueurs contrôlés par ordinateur, même si vous ne figurez pas en tête de liste. Si plusieurs personnes jouent, il indique le nom de tous les joueurs concernés.",
    helpers:
      'À la reprise de la partie, RttR 0.9.5 augmente ou diminue progressivement le nombre de manœuvres dans chaque entrepôt pour le ramener à 100.',
    copy: "Pour Island.sav, l'éditeur propose le nom Island-edited.sav. Conservez les deux fichiers et chargez la copie modifiée dans la même version de RttR.",
  },
} as const satisfies Record<Language, GuideText>;
