import { useRef } from 'react';
import { useStore } from '../../model/store';
import { readPlanFile } from '../../model/persistence';
import { saveCopyToFile } from '../saveCopy';
import { useVersionsUi } from '../versionsUi';
import { useSeedAvailable, useUnlock } from '../UnlockDialog';
import { useSiteMeasure } from '../../sitemeasure/state';
import { useReportUi } from '../../report/state';
import { IconMenu } from '../icons';
import { addIdeaLayouts } from '../layouts/layoutActions';
import { UnitsSwitch } from './UnitsSwitch';
import { MenuHeading, MenuItem, PopMenu } from './PopMenu';

/** Everything that is not an everyday action: files, versions, settings, units, help and reporting a problem. */
export function AppMenu() {
  const fileRef = useRef<HTMLInputElement>(null);
  const hasFlat = useSeedAvailable();
  const s = () => useStore.getState();
  return (
    <>
      <PopMenu trigger={<IconMenu />} menuLabel="Menu" title="Menu: files, versions, settings, units and help" testId="app-menu">
        {(close) => {
          const go = (fn: () => void) => () => {
            close();
            fn();
          };
          return (
            <>
              <MenuHeading>File</MenuHeading>
              <MenuItem onPick={go(() => void saveCopyToFile())}>Save a copy to my computer</MenuItem>
              <MenuItem onPick={go(() => fileRef.current?.click())}>Open a saved plan…</MenuItem>
              {hasFlat && <MenuItem onPick={go(() => useUnlock.getState().setOpen(true))}>Open our flat…</MenuItem>}
              <MenuItem onPick={go(() => useVersionsUi.getState().setOpen(true))} title="Save and restore copies of your plan">
                Versions…
              </MenuItem>
              <hr />
              <MenuItem onPick={go(addIdeaLayouts)} title="Ready-made alternative layouts for every floor, added as extra layouts. Nothing of yours is changed.">
                Add Claude's layout ideas
              </MenuItem>
              <hr />
              <MenuItem onPick={go(() => s().setSettingsOpen(true))} title="Claude, layout rules, on-site tools and more">
                Settings…
              </MenuItem>
              <MenuHeading>Units</MenuHeading>
              <UnitsSwitch />
              <hr />
              <MenuHeading>On site</MenuHeading>
              <MenuItem onPick={go(() => useSiteMeasure.getState().setOpen(true))}>Measure on site</MenuItem>
              <MenuItem onPick={go(() => useSiteMeasure.getState().setImportOpen(true))}>Import a scan…</MenuItem>
              <hr />
              <MenuHeading>Help</MenuHeading>
              <MenuItem onPick={go(() => s().setTourStep(0))}>Show the tour again</MenuItem>
              <MenuItem onPick={go(() => s().setShortcutsOpen(true))} title="Keyboard shortcuts (?)">
                Keyboard shortcuts
              </MenuItem>
              <MenuItem onPick={go(() => useReportUi.getState().setOpen(true))}>Report a problem…</MenuItem>
            </>
          );
        }}
      </PopMenu>
      <input
        ref={fileRef}
        type="file"
        accept=".json,.flatplan.json,application/json"
        hidden
        data-testid="open-plan-input"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const { project: p, history } = await readPlanFile(f);
            s().snapshotBefore('opening a saved plan');
            s().loadProject(p);
            s().toast(`Opened “${p.name}”.`);
            if (history) useVersionsUi.getState().setOffer({ history, planName: p.name });
          } catch (err) {
            s().toast((err as Error).message, 'warn');
          }
        }}
      />
    </>
  );
}
