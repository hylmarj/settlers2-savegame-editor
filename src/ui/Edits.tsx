import { reserveIncrease } from '../domain/reserveIncrease';
import { inventoryLabels } from './inventoryLabels';
import { memo } from 'preact/compat';
import { useContext, useState } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { count, numbers } from '../i18n/numbers';
import type { EditorProps } from './EditorProps';
import type { Building } from '../model/Building';
import type { EditGroupProps } from './EditGroupProps';
import { itemIds } from '../model/items';

/**
 * Render one inventory's edits on demand. A manual toggle takes precedence
 * over the initial expansion policy. The heading always identifies invalid
 * groups, including those collapsed by the user.
 * @param props - Detected edition, building label, immutable entries and selection command.
 * @returns Group summary and, when expanded, its individual change buttons.
 */
function EditGroup({
  label,
  entries,
  select,
  expandedByDefault,
  building,
  edition,
}: EditGroupProps) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, edition);
  const [manual, setManual] = useState<boolean>();
  const invalid = entries.some((e) => e.value === null);
  const status = invalid ? t.fix : count(t, entries.length);
  const expanded = manual ?? (invalid || expandedByDefault);
  return (
    <section class="edit-group">
      <button
        class="edit-toggle"
        data-testid={'edits-' + building.id}
        aria-expanded={expanded}
        aria-label={t.reviewGroup + ' ' + label + ', ' + status}
        onClick={() => setManual(!expanded)}
      >
        <span>{label}</span>
        <b>{status}</b>
      </button>
      {expanded &&
        entries.map((entry) => {
          const guards = reserveIncrease(building, entry.item, entry.value);
          return (
            <button key={entry.item} class="change" onClick={() => select(entry)}>
              <span>{labels[entry.item]}</span>
              <b>
                {count(t, entry.before)} → {entry.value === null ? t.fix : count(t, entry.value)}
              </b>
              {guards > 0 && (
                <small class="entry-reserve">{numbers(t, t.reserveAdded, { count: guards })}</small>
              )}
            </button>
          );
        })}
    </section>
  );
}

const Group = memo(EditGroup);

/**
 * Avoid thousands of mounted fields by expanding just the active inventory
 * and invalid groups when edits span more than one full inventory.
 * @param props - Document, affected buildings in directory order and field navigation.
 * @returns A navigable list, including items that cannot be exported yet.
 */
export function Edits({
  doc,
  buildings,
  select,
}: EditorProps & Pick<EditGroupProps, 'select'> & { buildings: readonly Building[] }) {
  const t = useContext(Locale);
  const small = doc.session.entries.length <= itemIds.length;
  return (
    <>
      {!doc.session.dirty && <p>{t.blank}</p>}
      {buildings.map((building) => (
        <Group
          key={building.id}
          building={building}
          edition={doc.edition}
          select={select}
          label={doc.index.description(building.id, t)}
          entries={doc.session.entriesFor(building.id)}
          expandedByDefault={small || building.id === doc.selected.id}
        />
      ))}
    </>
  );
}
