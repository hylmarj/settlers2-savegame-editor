import { saveDirectory } from './support/inputFiles';
import { it } from './support/scenarios';

it.use({ localFile: true });

it('finishes the offline folder picker and loads the intended slot from disk', async ({
  editor,
}, info) => {
  const directory = await saveDirectory(info);
  const picker = await editor.choose('Open folder');
  const slot = editor.control('slot-TRANS901.DAT');
  // Keep the adapter and the application outcomes separate. A failed
  // picker must fail the test even if the UI had already loaded the slot.
  const [delivery, appearance] = await Promise.allSettled([
    picker.setFiles(directory, { timeout: 12500 }),
    slot.waitFor({ state: 'visible', timeout: 12500 }),
  ]);
  if (appearance.status === 'rejected') throw appearance.reason;
  await editor.selectSecondSlot();
  if (delivery.status === 'rejected') throw delivery.reason;
});
