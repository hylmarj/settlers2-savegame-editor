import { version } from '../../package.json';
import { useContext, useRef } from 'preact/hooks';
import { dictionaries, languages, Locale } from '../i18n/locale';
import type { Language } from '../i18n/Language';
import { Glyph } from './Glyph';

/**
 * Keep language controls reachable on every screen. The native dialog handles
 * escape, focus trapping and returning focus to the help button.
 * @param props - Selected language and callback to apply a new language.
 * @returns The masthead, crest, language switch and reference dialog.
 */
export function Header({
  language,
  change,
}: {
  language: Language;
  change: (language: Language) => void;
}) {
  const t = useContext(Locale);
  const help = useRef<HTMLDialogElement>(null);
  return (
    <header>
      <div class="wrap bar">
        <div class="brand">
          <svg viewBox="0 0 44 52" aria-hidden="true">
            <path
              d="M2 3h40v23Q42 40 22 50 2 40 2 26Z"
              fill="#10312d"
              stroke="#eec36b"
              stroke-width="2.5"
            />
            <path
              fill="#f3c76b"
              d="M9 12h6v5h4v-5h6v5h4v-5h6v10l-3 2v11h-7v-5a3 3 0 0 0-6 0v5h-7V24l-3-2z"
            />
            <path fill="#b67a31" d="M9 22h26l-3 2H12z" />
          </svg>
          <div>
            The Settlers II<small>{t.edition}</small>
          </div>
        </div>
        <div class="actions">
          <button
            class="help"
            data-testid="help"
            aria-label={t.help}
            onClick={() => help.current!.showModal()}
          >
            <Glyph name="book" />
            <span>{t.help}</span>
          </button>
          <select
            class="languages"
            data-testid="language"
            aria-label={t.language}
            value={language}
            onChange={(event) => change(event.currentTarget.value as Language)}
          >
            {languages.map((code) => (
              <option key={code} value={code} lang={code}>
                {dictionaries[code].languageName}
              </option>
            ))}
          </select>
        </div>
        <dialog ref={help} aria-labelledby="help-title">
          <div class="bar">
            <h2 id="help-title">{t.help}</h2>
            <button aria-label={t.close} data-testid="close" onClick={() => help.current!.close()}>
              <Glyph name="close" />
            </button>
          </div>
          <ol>
            {[t.backupText, t.chooseText, t.playText].map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
          <h3>{t.control}</h3>
          {[
            t.helpHeadquarters,
            t.helpGoldScope,
            t.helpWorkers,
            t.helpOwner,
            t.helpRttr,
            t.helpNoStorage,
            t.finder.help,
            t.posts.help,
            t.finder.confirm,
            t.postBatch.help,
            t.posts.rules,
            t.posts.gold,
            t.helpChanges,
            t.helpCounts,
            t.helpExport,
          ].map((text) => (
            <p key={text}>{text}</p>
          ))}
          <details class="history" data-testid="history">
            <summary>{t.history.title}</summary>
            <dl>
              {[
                [version, t.history.current],
                ['2.2.0', t.history.batches],
                ['2.1.1', t.history.emptyMap],
                ['2.1.0', t.history.military],
                ['2.0.3', t.history.storageHelp],
                ['2.0.2', t.history.warehouseNames],
                ['2.0.1', t.history.review],
                ['2.0.0', t.history.dualFormat],
                ['1.2.0', t.history.links],
                ['1.1.6', t.history.languages],
                ['1.1.5', t.history.drop],
                ['1.1.4', t.history.layout],
                ['1.1.3', t.history.retry],
                ['1.1.2', t.history.inventory],
                ['1.1.1', t.history.addition],
                ['1.1.0', t.history.previous],
                ['1.0.0', t.history.initial],
              ].map(([number, notes]) => (
                <div key={number}>
                  <dt>{number}</dt>
                  <dd>{notes}</dd>
                </div>
              ))}
            </dl>
          </details>
        </dialog>
      </div>
    </header>
  );
}
