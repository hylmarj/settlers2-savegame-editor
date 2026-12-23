import { inventoryLabels } from './inventoryLabels';
import { memo } from 'preact/compat';
import { useContext, useState } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { count } from '../i18n/numbers';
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
function EditGroup({ label, entries, select, expandedByDefault, id, edition }: EditGroupProps) {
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
        data-testid={'edits-' + id}
        aria-expanded={expanded}
        aria-label={t.reviewGroup + ' ' + label + ', ' + status}
        onClick={() => setManual(!expanded)}
      >
        <span>{label}</span>
        <b>{status}</b>
      </button>
      {expanded &&
        entries.map((entry) => (
          <button key={entry.item} class="change" onClick={() => select(entry)}>
            <span>{labels[entry.item]}</span>
            <b>
              {count(t, entry.before)} → {entry.value === null ? t.fix : count(t, entry.value)}
            </b>
          </button>
        ))}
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
      {!buildings.length && <p>{t.blank}</p>}
      {buildings.map(({ id }) => (
        <Group
          key={id}
          id={id}
          edition={doc.edition}
          select={select}
          label={doc.index.description(id, t)}
          entries={doc.session.entriesFor(id)}
          expandedByDefault={small || id === doc.selected.id}
        />
      ))}
    </>
  );
}
