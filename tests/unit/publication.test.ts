/** @jest-environment jsdom */
import { afterEach, describe, expect, it } from '@jest/globals';
import {
  editorBase,
  initialLanguage,
  resources,
  syncPage,
  watchHistory,
} from '../../src/i18n/page';
import { dictionaries, languages } from '../../src/i18n/locale';
import { website, directory } from '../../src/i18n/publication';

describe('Localized page state', () => {
  const root = document.documentElement;
  const latest = 'https://github.com/hylmarj/settlers2-savegame-editor/releases/latest';
  const prefix = '/preview/settlers2-savegame-editor/';
  const originalURL = location.href;
  afterEach(() => {
    delete root.dataset.language;
    root.lang = '';
    history.replaceState(null, '', originalURL);
    document.head.replaceChildren();
  });
  it.each([undefined, '', 'en-US', 'not-a-locale', 'constructor'])(
    'defaults to English for an unsupported page marker %s',
    (code) => {
      if (code !== undefined) root.dataset.language = code;
      expect(initialLanguage()).toBe('en');
    },
  );
  it.each(languages)(
    'points offline users to the online guide for %s without rewriting the file URL',
    (language) => {
      const t = dictionaries[language];
      syncPage(language, editorBase());
      expect(document.title).toBe(t.pageTitle);
      expect(resources(language)[0]).toEqual([t.guide, website + directory(language) + 'guide/']);
      expect(resources(language)).toContainEqual([t.offline, latest]);
      expect(location.href).toBe(originalURL);
    },
  );
  it('leaves a downloaded localized web page at its file address', () => {
    root.dataset.language = 'de';
    syncPage('es', editorBase('file:///D:/Games/Settlers%202/editor.html'));
    expect(location.href).toBe(originalURL);
    expect(root.lang).toBe('es');
  });
  it('keeps the host prefix, query, anchor and browser state while switching between languages', () => {
    history.replaceState({ key: 5 }, '', prefix + '?test=1#review');
    root.dataset.language = 'en';
    document.head.innerHTML =
      '<link rel="canonical"><meta name="description"><script type="application/ld+json">{"softwareVersion":"1.2.0"}</script>';
    for (const language of [...languages.filter((code) => code !== 'en'), 'en'] as const) {
      syncPage(language, editorBase());
      const path = language === 'en' ? '' : language + '/';
      expect(initialLanguage()).toBe(language);
      expect(location.pathname + location.search + location.hash).toBe(
        prefix + path + '?test=1#review',
      );
      expect(history.state).toEqual({ key: 5 });
      expect(resources(language)[0][1]).toBe('./guide/');
      expect(resources(language)).toContainEqual([dictionaries[language].offline, latest]);
      const t = dictionaries[language];
      expect(document.querySelector('link')?.getAttribute('href')).toBe(website + path);
      expect(document.querySelector('meta')?.content).toBe(t.description);
      expect(JSON.parse(document.querySelector('script')!.textContent!)).toEqual({
        softwareVersion: '1.2.0',
        inLanguage: language,
        url: website + path,
        name: t.pageTitle,
        screenshot:
          website + 'images/' + (language === 'en' ? 'editor.png' : `editor-${language}.jpg`),
        description: t.description,
      });
    }
  });
  it('restores a prior language without changing the project directory or keeping stale listeners', () => {
    root.dataset.language = 'de';
    history.replaceState(null, '', prefix + 'de/index.html');
    const base = editorBase();
    const seen: string[] = [];
    const stop = watchHistory(base, (language) => {
      seen.push(language);
      syncPage(language, base);
    });
    for (const path of ['#goods', 'guide/', 'pl/']) {
      history.replaceState(null, '', prefix + path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    expect(seen).toEqual(['en', 'pl']);
    expect(root.lang).toBe('pl');
    stop!();
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(seen).toHaveLength(2);
  });
  it('supports a host with no social or structured metadata', () => {
    root.dataset.language = 'cs';
    history.replaceState(null, '', prefix + 'cs/');
    syncPage('de', editorBase());
    expect(location.pathname).toBe(prefix + 'de/');
    syncPage('de', editorBase());
    expect(location.pathname).toBe(prefix + 'de/');
  });
});
