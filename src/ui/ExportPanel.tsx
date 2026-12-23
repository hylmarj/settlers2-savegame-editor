import { useContext } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import type { EditorProps } from './EditorProps';
import type { ExportPanelProps } from './ExportPanelProps';
import { Glyph } from './Glyph';

/**
 * Ask about the existing backup and show the proposed download name for the detected game.
 * The example has no backing file, so it only explains why saving is disabled.
 *
 * @param props - Document supplying the backup choice and destination filename.
 * @returns A demo explanation or the backup checkbox and destination.
 */
function BackupNotice({ doc }: EditorProps) {
  const t = useContext(Locale);
  if (doc.isDemo) return <p class="notice">{t.demoInfo}</p>;
  return (
    <>
      <label class="agree">
        <input
          data-testid="agree"
          type="checkbox"
          checked={doc.agreed}
          onChange={(event) => {
            doc.agreed = event.currentTarget.checked;
          }}
        />
        {t.agree}
      </label>
      <div class="destination">
        <span>{doc.edition === 'rttr' ? 'RttR · SAV' : t.destination}</span>
        <strong data-testid="export-name">{doc.exportName}</strong>
      </div>
    </>
  );
}

/**
 * Separate the pre-existing backup from receipt of this exact exported file.
 * A browser is free to block or cancel the request after link activation.
 * A failed retry takes precedence over a previous receipt in the panel.
 * The receipt itself stays valid for the already verified file.
 * @param props - Document owning the export and the current army advisory.
 * @returns Backup, retry and version-specific receipt controls.
 */
export function ExportPanel({ doc, armyWarning }: ExportPanelProps) {
  const t = useContext(Locale);
  const confirmed = doc.confirmed;
  const retry = doc.prepared || confirmed;
  return (
    <>
      <BackupNotice doc={doc} />
      <button
        class={retry ? 'retry' : 'primary'}
        data-testid="save"
        aria-describedby={armyWarning ? 'army-growth' : undefined}
        disabled={!doc.canExport}
        onClick={() => doc.prepareDownload()}
      >
        <Glyph name="down" />
        {retry ? t.again : t.download}
        {/* The action can stay visible after the heading has scrolled
            away. The button description already points to the same text. */}
        {armyWarning && (
          <span class="army-indicator" aria-hidden="true" data-testid="download-advisory">
            {armyWarning}
          </span>
        )}
      </button>
      {doc.failure && (
        <p role="alert" class="problem" data-testid="export-error">
          {t.errors[doc.failure]}
        </p>
      )}
      {doc.prepared && (
        <div class="receipt">
          <p role="status" data-testid="prepared">
            {t.prepared}
          </p>
          <button class="primary" data-testid="confirm-saved" onClick={() => doc.confirmSaved()}>
            <Glyph name="check" />
            {t.confirmSaved}
          </button>
        </div>
      )}
      {confirmed && !doc.failure && (
        <div role="status" data-testid="confirmed" class="confirmed">
          <Glyph name="check" />
          {t.saved}
        </div>
      )}
    </>
  );
}
