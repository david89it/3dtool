import { useEffect, useRef, useState } from 'react';
import { useDismiss } from '../useDialogEsc';
import { useStore } from '../../model/store';
import { groupOf, optionsOf } from '../../model/schemes';
import { isMainLayout, layoutName } from '../../model/layouts';
import { useCompare } from './compareState';
import { addIdeaLayouts, deleteCurrentLayout, makeCurrentMain, renameCurrentLayout, showLayout, tryAlternative } from './layoutActions';

/**
 * The layout pill on the plan: which layout of this floor is showing, a list
 * to switch, and the actions (try an alternative, rename, make main, delete,
 * compare side by side).
 */
export function LayoutPill() {
  const project = useStore((s) => s.project);
  const levelId = useStore((s) => s.levelId);
  const level = project.levels.find((l) => l.id === levelId);
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    setRenaming(false);
    setConfirmDelete(false);
  };
  useDismiss(open, ref, close);
  if (!level) return null;

  const opts = optionsOf(project, groupOf(level));
  const several = opts.length > 1;
  const name = layoutName(level);
  const done = (fn: () => void) => () => {
    fn();
    close();
  };
  const commitRename = (v: string) => {
    // Trimmed and not empty; an empty name keeps the old one.
    const next = v.trim();
    if (next && next !== name) renameCurrentLayout(next);
    close();
  };
  const compare = () => {
    const other = opts.find((o) => o.id !== level.id) ?? level;
    useCompare.getState().show(level.id, other.id);
  };

  return (
    <div className="layout-pill" ref={ref} onPointerDown={(e) => e.stopPropagation()} data-testid="layout-pill">
      <button
        className="btn layout-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="option-switcher"
        title="Layouts of this floor: try a different arrangement without losing this one (key: L)"
        onClick={() => (open ? close() : setOpen(true))}
        // Double-click (or double-tap) the name to rename it.
        onDoubleClick={() => {
          setOpen(true);
          setRenaming(true);
        }}
      >
        {!/^layout/i.test(name) && <span className="layout-label">Layout </span>}{name} ▾
      </button>
      {open && (
        <div className="menu layout-menu" role="menu">
          <p className="layout-title">Layouts of {level.name}</p>
          {opts.map((o) => (
            <button
              key={o.id}
              role="menuitemradio"
              aria-checked={o.id === levelId}
              className={o.id === levelId ? 'on' : ''}
              onClick={done(() => showLayout(o.id))}
            >
              {o.id === levelId ? '● ' : '○ '}
              {layoutName(o)}
              {several && isMainLayout(project, o) && <span className="layout-main"> ★ main</span>}
            </button>
          ))}
          <hr />
          <button role="menuitem" onClick={done(tryAlternative)}>
            ＋ Try an alternative
          </button>
          <button role="menuitem" data-testid="add-ideas" onClick={done(addIdeaLayouts)} title="Ready-made alternative layouts for every floor, added as extra layouts. Nothing of yours is changed.">
            ＋ Add Claude's layout ideas
          </button>
          {several && (
            <button role="menuitem" onClick={done(compare)}>
              Compare side by side
            </button>
          )}
          {!renaming && (
            <button role="menuitem" data-testid="rename-layout" onClick={() => setRenaming(true)}>
              Rename {name}
            </button>
          )}
          {renaming && <RenameField name={name} onDone={(v) => commitRename(v)} onCancel={() => setRenaming(false)} />}
          {several && !isMainLayout(project, level) && (
            <button role="menuitem" onClick={done(makeCurrentMain)}>
              Make this the main layout
            </button>
          )}
          {several && (
            <button
              role="menuitem"
              className="danger"
              onClick={() => {
                if (!confirmDelete) return setConfirmDelete(true);
                deleteCurrentLayout();
                close();
              }}
            >
              {confirmDelete ? `Click again to delete ${name}` : `Delete ${name}`}
            </button>
          )}
          <p className="note menu-note">
            Walls, doors, furniture and notes are saved separately in each layout, so you can try ideas safely. Press L to flip between them.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * The rename box. Saves on Enter (also the iPad keyboard's "Done") and when it loses focus; Esc cancels.
 * A name saved once is not saved again by the blur that follows.
 */
function RenameField({ name, onDone, onCancel }: { name: string; onDone: (v: string) => void; onCancel: () => void }) {
  const finished = useRef(false);
  const box = useRef<HTMLInputElement>(null);
  // The menu closing under a tap elsewhere removes the box without a blur: keep what she typed.
  useEffect(
    () => () => {
      const v = box.current?.value;
      if (!finished.current && v !== undefined && v.trim() && v.trim() !== name) onDone(v);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const finish = (v: string) => {
    if (finished.current) return;
    finished.current = true;
    onDone(v);
  };
  return (
    <input
      ref={box}
      className="text-field"
      aria-label="Layout name"
      data-testid="rename-layout-input"
      enterKeyHint="done"
      autoComplete="off"
      maxLength={60}
      autoFocus
      defaultValue={name}
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          finished.current = true;
          onCancel();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          finish(e.currentTarget.value);
        }
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
    />
  );
}
