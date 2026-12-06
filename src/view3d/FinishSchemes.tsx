import { useState } from 'react';
import type { FinishScheme, Level, Project } from '../model/types';
import { useStore } from '../model/store';
import { activeLevels } from '../model/schemes';
import { applyScheme, makeScheme, renameScheme, schemeRoomNames } from '../model/finishSchemes';

/** Saved colour schemes: keep a floor's finishes under room names, apply, rename or delete them. */
export function FinishSchemes({ level }: { level: Level }) {
  const schemes = useStore((s) => s.project.schemes) ?? [];
  const commit = useStore((s) => s.commit);
  const editLevel = useStore((s) => s.editLevel);
  const toast = useStore((s) => s.toast);
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; text: string } | null>(null);

  const save = () => {
    const scheme = makeScheme(level, name);
    commit(`Save colour scheme: ${scheme.name}`, (d) => {
      d.schemes = [...(d.schemes ?? []), scheme];
    });
    setName('');
    toast(`Saved the colour scheme “${scheme.name}”.`);
  };

  const apply = (scheme: FinishScheme, all: boolean) => {
    const project = useStore.getState().project;
    const targets = all ? activeLevels(project) : [level];
    const matched = targets.reduce((n, L) => n + L.rooms.filter((r) => scheme.rooms[r.name]).length, 0);
    if (matched === 0) {
      toast('No room has the same name as a room in that colour scheme.', 'warn');
      return;
    }
    if (all) {
      commit(`Apply colour scheme: ${scheme.name}`, (d) => {
        for (const L of activeLevels(d as Project)) applyScheme(L, scheme);
      });
    } else {
      editLevel(`Apply colour scheme: ${scheme.name}`, (L) => void applyScheme(L, scheme));
    }
    toast(`Applied “${scheme.name}” to ${matched} ${matched === 1 ? 'room' : 'rooms'}, matched by room name.`);
  };

  const finishRename = () => {
    if (!renaming) return;
    const text = renaming.text.trim();
    const target = renaming.id;
    setRenaming(null);
    if (!text || schemes.find((s) => s.id === target)?.name === text) return;
    commit(`Rename colour scheme: ${text}`, (d) => {
      const s = (d.schemes ?? []).find((x) => x.id === target);
      if (s) renameScheme(s, text);
    });
  };

  return (
    <div className="field column" data-testid="schemes">
      <span className="field-label">Colour schemes</span>
      <p className="note">
        A colour scheme is a snapshot of every room's floor, wall, ceiling and woodwork finish, kept by room name. Applying one puts those finishes back exactly as they were saved, so
        anything you changed since is replaced. To copy one floor to every room, use the buttons on the Floor tab.
      </p>
      <div className="paint-hex-row">
        <input
          className="paint-hex-input"
          style={{ width: 'auto', flex: 1 }}
          aria-label="Colour scheme name"
          placeholder="Name, e.g. Calm and pale"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') save();
          }}
        />
      </div>
      <button className="btn" disabled={level.rooms.length === 0} onClick={save}>
        Save these finishes as a colour scheme
      </button>
      {schemes.length > 0 && <span className="field-label">Apply a colour scheme…</span>}
      {schemes.map((s) => (
        <div key={s.id} className="scheme-row" data-testid="scheme-row">
          {renaming?.id === s.id ? (
            <input
              className="paint-hex-input scheme-name"
              aria-label={`New name for ${s.name}`}
              autoFocus
              value={renaming.text}
              maxLength={60}
              onChange={(e) => setRenaming({ id: s.id, text: e.target.value })}
              onBlur={finishRename}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter') finishRename();
                if (e.key === 'Escape') setRenaming(null);
              }}
            />
          ) : (
            <span className="scheme-name" title={schemeRoomNames(s)}>
              {s.name}
            </span>
          )}
          <button title="Use these finishes on this floor, in rooms with the same names" className="btn small" onClick={() => apply(s, false)} aria-label={`Apply ${s.name} to this floor`}>
            This floor
          </button>
          <button title="Use these finishes on every floor, in rooms with the same names" className="btn small" onClick={() => apply(s, true)} aria-label={`Apply ${s.name} to all floors`}>
            All floors
          </button>
          <button title="Rename this colour scheme" className="btn small" aria-label={`Rename colour scheme ${s.name}`} onClick={() => setRenaming({ id: s.id, text: s.name })}>
            Rename
          </button>
          <button
            title="Delete this colour scheme"
            className="btn small"
            aria-label={`Delete colour scheme ${s.name}`}
            onClick={() =>
              commit(`Delete colour scheme: ${s.name}`, (d) => {
                d.schemes = (d.schemes ?? []).filter((x) => x.id !== s.id);
              })
            }
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}
