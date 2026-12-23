import { dictionaries, languages } from './locale';
import type { Language } from './Language';
import { directory, download, illustration, repository, website } from './publication';

/**
 * Read the build-time language on a static page. Local copies and the development
 * server start in English, regardless of the previous tab or browser settings.
 * @returns A supported language code, with English as the fallback.
 */
export function initialLanguage(): Language {
  const code = document.documentElement.dataset.language;
  return languages.find((language) => language === code) ?? 'en';
}

/**
 * Capture the project path once at startup. A fragment link creates a history
 * entry that can outlive a language change, so the current URL and the last
 * rendered language may disagree after the user presses Back.
 * @param address - Address from the initial document request.
 * @returns Project path with a trailing slash, or null outside the hosted site.
 */
export function editorBase(address = location.href): string | null {
  if (!document.documentElement.dataset.language || address.startsWith('file:')) return null;
  return new URL(initialLanguage() === 'en' ? './' : '../', address).pathname;
}

/**
 * Restore the language of same-document history entries without reloading the
 * editor. Let the browser handle scroll restoration for section shortcuts.
 * @param base - Project path captured on mount.
 * @param change - Callback for a restored editor address in a supported language.
 * @returns A listener cleanup function on the hosted site, otherwise undefined.
 */
export function watchHistory(base: string | null, change: (code: Language) => void) {
  if (base === null) return;
  /**
   * Resolve a restored fragment or index page relative to the original project path.
   * @returns Nothing. Addresses outside the editor leave the current locale alone.
   */
  const restore = () => {
    const path = new URL('./', location.href).pathname;
    const language = languages.find((code) => base + directory(code) === path);
    if (language) change(language);
  };
  window.addEventListener('popstate', restore);
  return () => window.removeEventListener('popstate', restore);
}

/**
 * Synchronize the tab and the shareable address without navigating away from a draft.
 * Preserve the hosting subdirectory, query, anchor and browser state while switching.
 * @param language - Language already committed by the component tree.
 * @param base - Project path captured by the editor at startup.
 * @returns Nothing. Offline files keep their original file URL.
 */
export function syncPage(language: Language, base: string | null): void {
  const root = document.documentElement;
  const t = dictionaries[language];
  document.title = t.pageTitle;
  root.lang = language;
  if (base === null || initialLanguage() === language) return;
  const url = new URL(location.href);
  url.pathname = base + directory(language);
  if (url.pathname !== location.pathname) history.replaceState(history.state, '', url);
  root.dataset.language = language;
  const canonical = website + directory(language);
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical);
  const schema = document.querySelector('script[type="application/ld+json"]');
  if (schema?.textContent) {
    const data = JSON.parse(schema.textContent);
    schema.textContent = JSON.stringify({
      ...data,
      name: t.pageTitle,
      screenshot: website + 'images/' + illustration(language, 'editor'),
      url: canonical,
      description: t.description,
      inLanguage: language,
    });
  }
  const fields: Record<string, string> = {
    'meta[name="description"]': t.description,
    'meta[property="og:title"]': t.pageTitle,
    'meta[property="og:description"]': t.description,
    'meta[property="og:url"]': canonical,
    'meta[property="og:image:alt"]': t.tagline,
  };
  for (const [selector, value] of Object.entries(fields)) {
    document.querySelector(selector)?.setAttribute('content', value);
  }
}

/**
 * Build the footer links. The guide opens in a separate tab to protect drafts.
 * @param language - Active editor language.
 * @returns Localized labels paired with their public destinations.
 */
export function resources(language: Language) {
  const t = dictionaries[language];
  const guide = document.documentElement.dataset.language
    ? './guide/'
    : website + directory(language) + 'guide/';
  return [
    [t.guide, guide],
    [t.offline, download],
    [t.project, repository],
    [t.report, repository + '/issues/new'],
  ] as const;
}
