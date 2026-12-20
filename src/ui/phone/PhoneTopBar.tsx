// The phone's only chrome at the top: the flat's name and one floor picker. Nothing overlaps:
// the name takes what is left, the picker takes what it needs.

import { useMemo, useRef, useState } from 'react';
import { useStore } from '../../model/store';
import { activeLevels, groupOf } from '../../model/schemes';
import type { Level } from '../../model/types';
import { useDismiss } from '../useDialogEsc';

const label = (l: Level) => `${l.name}${l.scheme ? ` · ${l.scheme.name}` : ''}`;

function FloorPicker() {
  const sig = useStore((s) => JSON.stringify(activeLevels(s.project).map((l) => ({ id: l.id, group: groupOf(l), text: label(l) }))));
  const levels = useMemo(() => JSON.parse(sig) as { id: string; group: string; text: string }[], [sig]);
  const levelId = useStore((s) => s.levelId);
  const setLevel = useStore((s) => s.setLevel);
  const group = useStore((s) => {
    const l = s.project.levels.find((x) => x.id === s.levelId);
    return l ? groupOf(l) : '';
  });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, () => setOpen(false));
  const current = levels.find((l) => l.group === group) ?? levels.find((l) => l.id === levelId) ?? levels[0];
  if (!current) return null;
  if (levels.length < 2) return <span className="phone-pill phone-floor-static" title={current.text}>{current.text}</span>;
  return (
    <div className="phone-floor" ref={ref}>
      <button className="phone-pill phone-floor-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Floor: ${current.text}. Change floor`} title={current.text} data-testid="phone-floor" onClick={() => setOpen((o) => !o)}>
        <span className="phone-floor-name">{current.text}</span>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="phone-floor-menu" role="menu" aria-label="Floors">
          {levels.map((l) => (
            <button
              key={l.group}
              role="menuitemradio"
              aria-checked={l.group === current.group}
              className={l.group === current.group ? 'on' : ''}
              onClick={() => {
                setLevel(l.id);
                setOpen(false);
              }}
            >
              {l.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PhoneTopBar() {
  const name = useStore((s) => s.project.name);
  return (
    <header className="phone-top">
      <div className="phone-pill phone-brand">
        <span className="logo" aria-hidden />
        <span className="phone-name" title={name}>
          {name}
        </span>
      </div>
      <FloorPicker />
    </header>
  );
}
