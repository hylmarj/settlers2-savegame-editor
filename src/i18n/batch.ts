import type { Language } from './Language';

const en = {
  changed: 'Buildings changed',
  undo: 'Undo this batch',
  undone: 'Batch undone.',
  limit: 'No free space',
  quota: 'This change would exceed the limit for the selected rank.',
  none: 'No buildings in this selection. Check the player and map filters.',
};

/** These labels supplement the shared military terms in the main catalogs. */
export const batch = {
  en,
  cs: {
    changed: 'Upravené budovy',
    undo: 'Vrátit tuto úpravu',
    undone: 'Hromadná úprava byla vrácena.',
    limit: 'Žádné volné místo',
    quota: 'Tato změna by překročila limit pro vybranou hodnost.',
    none: 'Výběru neodpovídá žádná budova. Zkontroluj hráče a filtry na mapě.',
  },
  ru: {
    changed: 'Изменено зданий',
    undo: 'Отменить эту операцию',
    undone: 'Массовое изменение отменено.',
    limit: 'Нет свободного места',
    quota: 'Это изменение превысит лимит для выбранного звания.',
    none: 'Нет подходящих зданий. Проверьте выбор игрока и фильтры карты.',
  },
  uk: {
    changed: 'Змінено будівель',
    undo: 'Скасувати цю операцію',
    undone: 'Масову зміну скасовано.',
    limit: 'Немає вільного місця',
    quota: 'Ця зміна перевищить ліміт для вибраного звання.',
    none: 'Немає відповідних будівель. Перевірте вибір гравця та фільтри карти.',
  },
  de: {
    changed: 'Geänderte Gebäude',
    undo: 'Sammelbearbeitung rückgängig machen',
    undone: 'Sammelbearbeitung rückgängig gemacht.',
    limit: 'Kein Platz frei',
    quota: 'Diese Änderung würde das Limit für den gewählten Rang überschreiten.',
    none: 'Keine Gebäude in der Auswahl. Prüfe den Spieler und die Kartenfilter.',
  },
  pl: {
    changed: 'Zmienione budynki',
    undo: 'Cofnij tę operację',
    undone: 'Cofnięto zmiany zbiorcze.',
    limit: 'Brak wolnego miejsca',
    quota: 'Ta zmiana przekroczyłaby limit dla wybranego stopnia.',
    none: 'Brak pasujących budynków. Sprawdź wybór gracza i filtry mapy.',
  },
  es: {
    changed: 'Edificios modificados',
    undo: 'Deshacer este lote',
    undone: 'Se han deshecho los cambios en lote.',
    limit: 'Sin espacio libre',
    quota: 'Este cambio superaría el límite del rango elegido.',
    none: 'No hay edificios en la selección. Revisa el jugador y los filtros del mapa.',
  },
  fr: {
    changed: 'Bâtiments modifiés',
    undo: 'Annuler ces modifications',
    undone: 'Modifications groupées annulées.',
    limit: 'Aucune place libre',
    quota: 'Cette modification dépasserait la limite du grade choisi.',
    none: 'Aucun bâtiment sélectionné. Vérifiez le joueur et les filtres de la carte.',
  },
} satisfies Record<Language, typeof en>;
