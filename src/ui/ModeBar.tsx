import { countRender } from '../perf';
import { useStore, type Mode } from '../model/store';
import { IconCube, IconFurnish, IconPlan } from './icons';
import { ViewSwitch } from './topbar/ViewSwitch';
import { ChecksButton } from './topbar/ChecksButton';
import { BudgetButton } from './topbar/BudgetButton';
import { MarkupButton } from './topbar/MarkupButton';
import type { ReactNode } from 'react';

const MODES: { id: Mode; label: string; icon: ReactNode; hint: string }[] = [
  { id: 'plan', label: 'Plan', icon: <IconPlan />, hint: 'Plan: draw walls, place doors and windows, shape the rooms' },
  { id: 'furnish', label: 'Furnish & finish', icon: <IconFurnish />, hint: 'Furnish and finish: add furniture, choose floors, walls and colours' },
  { id: '3d', label: '3D', icon: <IconCube />, hint: 'Look around and walk through in 3D (Tab)' },
];

/** The second strip: the three modes on the left; Design/Survey, Checks and Budget on the right. */
export function ModeBar() {
  countRender('ModeBar');
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  return (
    <div className="modebar">
      <nav className="mode-switch" aria-label="Modes">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={mode === m.id ? 'mode on' : 'mode'}
            aria-pressed={mode === m.id}
            aria-label={m.label === 'Furnish & finish' ? 'Furnish and finish' : m.label}
            title={m.hint}
            onClick={() => setMode(m.id)}
            data-tour={`mode-${m.id}`}
          >
            {m.icon}
            <span className="mode-label">{m.label}</span>
          </button>
        ))}
      </nav>
      <div className="modebar-right">
        {mode !== '3d' && <ViewSwitch />}
        {mode !== '3d' && <MarkupButton />}
        <ChecksButton />
        <BudgetButton />
      </div>
    </div>
  );
}
