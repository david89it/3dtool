import { useLayoutEffect, useRef, useState } from 'react';
import type { Level, Project } from '../../model/types';
import { useStore } from '../../model/store';
import { activeLevels, groupOf } from '../../model/schemes';
import { MenuItem, PopMenu } from './PopMenu';
import { visibleTabCount } from './floorTabFit';

const MORE_WIDTH = 124; // room kept for the "More floors" button

const label = (l: Level) => `${l.name}${l.scheme ? ` · ${l.scheme.name}` : ''}`;

/**
 * One tab per floor. When they do not all fit, the first ones show and the rest are in a
 * "More floors" menu; the floor she is on always shows. Floors are never hidden without a way to reach them.
 */
export function FloorTabs({ project }: { project: Project }) {
  const levelId = useStore((s) => s.levelId);
  const setLevel = useStore((s) => s.setLevel);
  const levels = activeLevels(project);
  const current = project.levels.find((l) => l.id === levelId);
  const currentGroup = current ? groupOf(current) : '';
  const wrap = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(levels.length);
  const names = levels.map(label).join('\n');

  useLayoutEffect(() => {
    const el = wrap.current;
    const m = measure.current;
    if (!el || !m) return;
    const update = () => {
      const widths = [...m.children].map((c) => (c as HTMLElement).offsetWidth + 2);
      setFit(visibleTabCount(widths, el.clientWidth, MORE_WIDTH));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [names]);

  // The first `fit` floors, and the one she is on even when it is further along.
  let shown = levels.slice(0, fit);
  const currentIdx = levels.findIndex((l) => groupOf(l) === currentGroup);
  if (fit < levels.length && currentIdx >= fit && fit > 0) shown = [...levels.slice(0, fit - 1), levels[currentIdx]];
  const shownIds = new Set(shown.map((l) => l.id));
  const more = levels.filter((l) => !shownIds.has(l.id));

  return (
    <div className="topbar-floors" ref={wrap}>
      <nav className="levels" aria-label="Floors">
        {shown.map((l) => {
          const on = groupOf(l) === currentGroup;
          return (
            <button key={groupOf(l)} className={on ? 'level-tab on' : 'level-tab'} aria-pressed={on} title={`Show ${label(l)}`} onClick={() => setLevel(l.id)}>
              <span className="tab-text">
                <span className="tab-name">{l.name}</span>
                {l.scheme && <span className="tab-option">&nbsp;· {l.scheme.name}</span>}
              </span>
            </button>
          );
        })}
        {more.length > 0 && (
          <PopMenu className="level-tab more" align="left" menuLabel="More floors" title="Show another floor" testId="floor-more" trigger={<>More floors ▾</>}>
            {(close) =>
              more.map((l) => (
                <MenuItem
                  key={groupOf(l)}
                  onPick={() => {
                    setLevel(l.id);
                    close();
                  }}
                >
                  {label(l)}
                </MenuItem>
              ))
            }
          </PopMenu>
        )}
      </nav>
      {/* The same tabs, invisible, only to measure how wide each one is. */}
      <div className="levels-measure" ref={measure} aria-hidden>
        {levels.map((l) => (
          <span key={groupOf(l)} className="level-tab">
            {label(l)}
          </span>
        ))}
      </div>
    </div>
  );
}
