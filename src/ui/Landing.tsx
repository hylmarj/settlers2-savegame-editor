import { useContext, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Locale } from '../i18n/locale';
import { icon } from '../icons/icon';
import { village } from '../icons/village';
import { slotNumber } from '../files/selection';
import type { OpenController } from '../app/OpenController';
import { fileChoices, snapshotFiles } from './fileChoices';
import { Glyph } from './Glyph';

/**
 * Render one import result. Never infer the contents of a file from its name.
 * @param props - Controller with the last acknowledged selection.
 * @returns Localized recovery instructions, a selection list or no message.
 */
function Selection({ controller }: { controller: OpenController }) {
  const t = useContext(Locale);
  const { state } = controller;
  const files = useMemo(() => (state.kind === 'choose' ? snapshotFiles(state.files) : []), [state]);
  const firstChoice = useRef<HTMLButtonElement>(null);
  // Only a new import transfers focus. Translating an existing list must leave
  // the user on the current control, even if the date labels have changed.
  useLayoutEffect(() => {
    firstChoice.current?.focus();
  }, [state]);
  switch (state.kind) {
    case 'loading':
      return (
        <p role="status" class="notice">
          {t.loading}
        </p>
      );
    case 'error':
      return (
        <p data-testid="error" role="alert" class="problem">
          {t.errors[state.code]}
        </p>
      );
    case 'missing':
      return (
        <p data-testid="error" role="alert" class="problem">
          {t.missing[state.reason]} <strong>{state.expected.join(', ')}</strong>
        </p>
      );
    case 'choose': {
      const { choices, ambiguous } = fileChoices(files, t.locale);
      const warning = ambiguous.length > 0 && (
        <p data-testid="error" role="alert" class="problem">
          {t.ambiguousFiles} <strong>{ambiguous.join(', ')}</strong>
        </p>
      );
      if (!choices.length) return warning;
      return (
        <section class="panel chooser">
          <div class="bar">
            <h2>{t.selectSlot}</h2>
            <button onClick={() => controller.cancel()}>{t.cancel}</button>
          </div>
          <div>
            {warning}
            {choices.map(({ file, size, modified }, i) => {
              const slot = slotNumber(file.name);
              return (
                <button
                  key={i}
                  ref={i === 0 ? firstChoice : null}
                  data-testid={'slot-' + file.name}
                  onClick={() => void controller.open([file], false)}
                >
                  <Glyph name="file" />
                  <span>
                    <b>{file.name}</b>{' '}
                    {slot && (
                      <small>
                        {t.slot} {slot}
                      </small>
                    )}
                  </span>
                  <small>
                    {size} B · {modified}
                  </small>
                  <Glyph name="arrow" />
                </button>
              );
            })}
          </div>
        </section>
      );
    }
    default:
      return null;
  }
}

/**
 * Offer the same import actions on the welcome screen and during recovery.
 * @param props - Import coordinator and the two native picker triggers.
 * @returns Welcome illustration, file actions and backup instructions.
 */
export function Landing({
  controller,
  controls,
}: {
  controller: OpenController;
  controls: ComponentChildren;
}) {
  const t = useContext(Locale);
  const steps = [
    [t.backup, t.backupText, 'boards'],
    [t.choose, t.chooseText, 'generals'],
    [t.play, t.playText, 'coins'],
  ] as const;
  return (
    <div class="landing">
      <Selection controller={controller} />
      <section class="hero panel">
        <div class="intro">
          <span class="eyebrow">{t.format}</span>
          <h1>{t.title}</h1>
          <p>{t.tagline}</p>
          {controls}
          <small class="drop-hint">{t.drag}</small>
          <button class="link" data-testid="demo" onClick={() => controller.demo()}>
            {t.example}
            <Glyph name="arrow" />
          </button>
        </div>
        <img class="village" src={village} alt="" />
      </section>
      <div class="guide">
        <h2>{t.start}</h2>
        <ol>
          {steps.map(([heading, body, item]) => (
            <li key={item}>
              <div class="art">
                <img src={icon(item)} alt="" />
              </div>
              <div>
                <h3>{heading}</h3>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
