import type { Language } from './Language';

/** A choice in the rank menu is only a preview. The action button commits it. */
export const roster = {
  en: {
    hint: 'Choose a rank, then confirm with the button. Browsing the menu leaves the garrison unchanged.',
    recruit: 'Recruit rank',
    change: 'Change rank',
    previousRank: 'Previous rank',
    newRank: 'New rank',
    undo: 'Undo this change',
  },
  cs: {
    hint: 'Vyber hodnost a změnu potvrď tlačítkem. Samotný výběr posádku nezmění.',
    recruit: 'Hodnost posily',
    change: 'Změnit hodnost',
    previousRank: 'Původní hodnost',
    newRank: 'Nová hodnost',
    undo: 'Vrátit tuto změnu',
  },
  de: {
    hint: 'Wähle einen Rang. Erst die Bestätigung per Schaltfläche ändert die Besatzung.',
    recruit: 'Rang der Verstärkung',
    change: 'Rang ändern',
    previousRank: 'Bisheriger Rang',
    newRank: 'Neuer Rang',
    undo: 'Änderung rückgängig machen',
  },
  es: {
    hint: 'Elige un rango y confirma con el botón. La guarnición solo cambia al confirmar.',
    recruit: 'Rango del refuerzo',
    change: 'Cambiar rango',
    previousRank: 'Rango anterior',
    newRank: 'Nuevo rango',
    undo: 'Deshacer este cambio',
  },
  fr: {
    hint: 'Choisissez un grade, puis confirmez avec le bouton. La garnison ne change que lorsque vous confirmez.',
    recruit: 'Grade du renfort',
    change: 'Changer de grade',
    previousRank: 'Grade précédent',
    newRank: 'Nouveau grade',
    undo: 'Annuler ce changement',
  },
  pl: {
    hint: 'Wybierz stopień i zatwierdź zmianę przyciskiem. Sam wybór nie zmienia załogi.',
    recruit: 'Stopień rekruta',
    change: 'Zmień stopień',
    previousRank: 'Poprzedni stopień',
    newRank: 'Nowy stopień',
    undo: 'Cofnij tę zmianę',
  },
  ru: {
    hint: 'Выберите звание и подтвердите изменение кнопкой. Сам выбор не меняет состав гарнизона.',
    recruit: 'Звание новобранца',
    change: 'Изменить звание',
    previousRank: 'Прежнее звание',
    newRank: 'Новое звание',
    undo: 'Отменить это изменение',
  },
  uk: {
    hint: 'Виберіть звання та підтвердьте зміну кнопкою. Сам вибір не змінює склад гарнізону.',
    recruit: 'Звання новобранця',
    change: 'Змінити звання',
    previousRank: 'Попереднє звання',
    newRank: 'Нове звання',
    undo: 'Скасувати цю зміну',
  },
} satisfies Record<
  Language,
  Record<'hint' | 'recruit' | 'change' | 'previousRank' | 'newRank' | 'undo', string>
>;
