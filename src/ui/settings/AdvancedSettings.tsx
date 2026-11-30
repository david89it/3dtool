import { useState } from 'react';
import { useStore } from '../../model/store';
import { flushSave } from '../../model/persistence';
import { createStartProject, PUBLIC_BUILD } from '../../model/firstRun';
import { UnitsSwitch } from '../topbar/UnitsSwitch';

export function UnitsSettings() {
  return (
    <section className="settings-section" aria-label="Units">
      <h3>Units</h3>
      <UnitsSwitch />
    </section>
  );
}

/** The one button that throws the plan away, kept out of the everyday menus. */
export function AdvancedSettings() {
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="settings-section" aria-label="Advanced">
      <h3>Advanced</h3>
      <p className="note">
        {PUBLIC_BUILD
          ? 'Throw this plan away and begin with an empty one.'
          : 'Go back to the plan this app started with. Your own changes are replaced; Undo and Versions can bring them back.'}
      </p>
      <button
        type="button"
        className="btn danger"
        onBlur={() => setConfirm(false)}
        onClick={async () => {
          if (!confirm) {
            setConfirm(true);
            return;
          }
          setConfirm(false);
          const fresh = await createStartProject();
          useStore.getState().snapshotBefore('starting again');
          useStore.getState().loadProject(fresh);
          useStore.getState().setSettingsOpen(false);
          await flushSave();
        }}
      >
        {confirm ? 'Click again: your changes will be lost' : PUBLIC_BUILD ? 'Start a new empty plan' : "Start again from the agent's plan"}
      </button>
    </section>
  );
}
