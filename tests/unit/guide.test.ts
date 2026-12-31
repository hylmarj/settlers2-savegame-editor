import { describe, expect, it } from '@jest/globals';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { guideText } from '../../src/i18n/guide';
import { dictionaries, languages } from '../../src/i18n/locale';
import captures from '../../docs/images/captures.json';

const docs = join(__dirname, '../../docs');
const latestRelease = 'https://github.com/hylmarj/settlers2-savegame-editor/releases/latest';
const steps = ['welcome', 'rttr', 'military', 'editor', 'finder'] as const;

describe('Illustrated quick starts', () => {
  it.each(languages)(
    'publishes the matching %s screenshots, RttR guidance and latest release link',
    (code) => {
      const source = readFileSync(join(docs, `quickstart-${code}.md`), 'utf8');
      const t = dictionaries[code];
      const details = guideText[code];
      const suffix = code === 'en' ? '.png' : `-${code}.jpg`;
      const alternatives = {
        military: t.posts.alt,
        welcome: t.start,
        rttr: details.screenshot,
        editor: t.screenshot,
        finder: t.finder.alt,
      };
      // The finder screenshot uses the Gold demo. In Spanish its boards are
      // Tablas, whereas the RttR harbor displays Tablones.
      expect(t.finder.alt).toContain(t.items.boards);
      const links = Array.from(source.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g), (match) => [
        match[1],
        match[2],
      ]);
      expect(links).toEqual(steps.map((step) => [alternatives[step], 'images/' + step + suffix]));
      for (const step of steps) {
        const bytes = readFileSync(join(docs, 'images', step + suffix));
        expect(captures[code]).toHaveProperty(
          step,
          createHash('sha256').update(bytes).digest('hex'),
        );
      }
      // A guide can outlive the release it shipped with. Its download instructions
      // must not require a fixed filename at the moving latest-release address.
      expect(source).toContain('](' + latestRelease + ')');
      expect(source).toContain('`Settlers-II-Editor-vX.Y.Z.html`');
      expect(source).not.toMatch(/Settlers-II-Editor-v\d+\.\d+\.\d+\.html/);
      const prose = source.replaceAll('`', '');
      for (const note of [
        t.finder.title,
        t.finder.help,
        t.finder.confirm,
        t.posts.help,
        t.posts.gold,
        t.posts.rules,
        t.posts.reassign,
        details.minimum,
        details.owners,
        t.helpNoStorage,
        t.helpHeadquarters,
        t.helpGoldScope,
        t.helpWorkers,
        t.postBatch.scope,
        t.postBatch.protected,
        t.posts.lockArmor,
        details.harbor,
        details.helpers,
        details.copy,
      ]) {
        expect(prose).toContain(note);
      }
    },
  );

  // Check the inflected profession names and the two parts of the ownership
  // warning independently of the catalogs shared by the app and guide.
  it.each([
    ['en', 'number of helpers', "another player's building", 'Check the owner'],
    ['cs', 'počet pomocníků', 'budovu jiného hráče', 'zkontroluj, komu patří'],
    ['ru', 'число помощников', 'здание другого игрока', 'проверьте, кому оно принадлежит'],
    [
      'uk',
      'кількість підсобних робітників',
      'будівлю іншого гравця',
      'перевірте, кому вона належить',
    ],
    ['de', 'Zahl der Gehilfen', 'Gebäude eines anderen Spielers', 'wem es gehört'],
    ['pl', 'liczbę osadników', 'budynek innego gracza', 'sprawdź, do kogo należy'],
    ['es', 'número de ayudantes', 'edificio de otro jugador', 'Comprueba a quién pertenece'],
    ['fr', "nombre d'assistants", "bâtiment d'un autre joueur", 'Vérifiez à qui il appartient'],
  ] as const)(
    'names the helpers and warns about another owner in %s',
    (code, term, building, check) => {
      const { helpers } = guideText[code];
      expect(helpers).toContain(term);
      expect(helpers).toContain('0.9.5');
      expect(helpers).toContain('100');
      const { helpNoStorage } = dictionaries[code];
      expect(helpNoStorage).toContain(building);
      expect(helpNoStorage).toContain(check);
    },
  );

  it('uses a distinct image for every step and language', () => {
    const hashes = languages.flatMap((code) => Object.values(captures[code]));
    expect(new Set(hashes).size).toBe(languages.length * steps.length);
  });
});
