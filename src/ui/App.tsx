import { version } from '../../package.json';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { OpenController } from '../app/OpenController';
import { dictionaries, Locale } from '../i18n/locale';
import type { Language } from '../i18n/Language';
import { useSubscription } from './useSubscription';
import { useDrop } from './useDrop';
import { editorBase, initialLanguage, resources, syncPage, watchHistory } from '../i18n/page';
import { Header } from './Header';
import { Landing } from './Landing';
import { Workspace } from './Workspace';
import { Glyph } from './Glyph';

/**
 * Own a single import coordinator for this page. Its discard prompt reads
 * the latest translation even after the user switches languages mid-edit.
 * @returns The application rooted in the active dictionary.
 * @example render(<App />, document.body);
 */
export function App() {
  const [base] = useState(editorBase);
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const t = dictionaries[language];
  const prompt = useRef(t.discard);
  prompt.current = t.discard;
  const [controller] = useState(() => new OpenController(() => window.confirm(prompt.current)));
  useSubscription(controller);
  const dragging = useDrop(controller);
  const { state } = controller;
  const file = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => watchHistory(base, setLanguage), [base]);
  useLayoutEffect(() => {
    syncPage(language, base);
  }, [language, base]);
  /**
   * Snapshot before clearing the control so choosing the same path retriggers change.
   * @param input - Native picker, optionally in directory mode.
   * @returns Nothing. The controller publishes the eventual result.
   */
  function read(input: HTMLInputElement): void {
    const files = Array.from(input.files!);
    input.value = '';
    if (files.length) void controller.open(files, input === folder.current);
  }
  const controls = (
    <div class="actions openers">
      {state.kind === 'document' && (
        <button
          class="exit"
          data-testid="exit"
          onClick={() => controller.cancel()}
          aria-label={t.close}
          title={t.close}
        >
          <Glyph name="close" />
        </button>
      )}
      <button class="primary" data-testid="open-file" onClick={() => file.current!.click()}>
        <Glyph name="open" />
        {t.open}
      </button>
      <button data-testid="open-folder" onClick={() => folder.current!.click()}>
        <Glyph name="folder" />
        {t.folder}
      </button>
    </div>
  );
  return (
    <Locale.Provider value={t}>
      <Header language={language} change={setLanguage} />
      {/* Commit :lang styles before child layout effects measure the selected row. */}
      <main class="wrap" lang={language}>
        <input
          hidden
          ref={file}
          data-testid="file"
          type="file"
          multiple
          onChange={(event) => read(event.currentTarget)}
        />
        <input
          hidden
          ref={folder}
          data-testid="folder"
          type="file"
          multiple
          {...{ webkitdirectory: true }}
          onChange={(event) => read(event.currentTarget)}
        />
        {state.kind === 'document' ? (
          <Workspace doc={state.doc} controls={controls} />
        ) : (
          <Landing controller={controller} controls={controls} />
        )}
      </main>
      <nav class="wrap resources" aria-label={t.help}>
        {resources(language).map(([title, url]) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer">
            {title}
          </a>
        ))}
      </nav>
      <footer class="wrap">
        <span>
          <Glyph name="lock" />
          {t.local}
        </span>
        <span>
          {t.unofficial} · v{version}
        </span>
      </footer>
      {dragging && (
        <div class="drop" role="status">
          {t.dragActive}
        </div>
      )}
    </Locale.Provider>
  );
}
