// Markup mode on the plan: a clear sheet over the canvas that takes every touch, so nothing under
// it (walls, furniture) can be selected or moved by accident. It draws, drops comments, erases, and
// pans and zooms the plan the way the normal plan does.
import { useRef, type Dispatch, type SetStateAction } from 'react';
import type { Level, Vec2 } from '../../model/types';
import { useStore } from '../../model/store';
import { addMarkupNote, addStroke, deleteMarkupNote, deleteStroke, PEN_WIDTHS_PX, setMarkupNoteDone, setMarkupNoteText, smoothPoints, strokeAt } from '../../model/markup';
import { dist } from '../../geometry/vec';
import { toWorld, zoomAt, type View } from '../view';
import { PIN_RADIUS } from '../layers/MarkupLayer';
import { useMarkup } from './state';
import { NoteBox, PinMenu } from './NoteBox';

const TAP_SLOP_PX = 8;

interface Props {
  level: Level;
  view: View;
  setView: Dispatch<SetStateAction<View>>;
}

/** Which pin (if any) is under a screen point. */
function pinAt(level: Level, view: View, screen: Vec2): string | undefined {
  const notes = level.markup?.notes ?? [];
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    const s = { x: n.at.x * view.scale + view.x, y: n.at.y * view.scale + view.y };
    if (dist(s, screen) <= PIN_RADIUS + 8) return n.id;
  }
  return undefined;
}

export function MarkupOverlay({ level, view, setView }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const levelRef = useRef(level);
  levelRef.current = level;
  const pointers = useRef(new Map<number, Vec2>());
  const penSeen = useRef(false);
  const penDown = useRef(false);
  const pinch = useRef<{ d: number; mid: Vec2 } | null>(null);
  /** What the one active pointer is doing. */
  const gesture = useRef<{ id: number; kind: 'draw' | 'pan' | 'tap'; start: Vec2; last: Vec2; moved: boolean; world: Vec2[] } | null>(null);
  const afterPinch = useRef(false);

  const local = (e: React.PointerEvent): Vec2 => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) return;
    const ui = useMarkup.getState();
    // Tapping elsewhere closes a pin's menu; a comment box saves itself when it loses focus.
    if (ui.pinMenu) ui.setPinMenu(null);
    ref.current?.setPointerCapture(e.pointerId);
    const p = local(e);
    if (e.pointerType === 'pen') penSeen.current = penDown.current = true;
    // A palm resting on the glass while the pencil draws is ignored.
    if (e.pointerType === 'touch' && penDown.current) return;
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2) {
      // Two fingers: zoom and move the plan; drop whatever the first one started.
      useMarkup.getState().setDraft(null);
      gesture.current = null;
      afterPinch.current = true;
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: dist(a, b), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      return;
    }
    if (pointers.current.size > 2 || afterPinch.current) return;
    const world = toWorld(viewRef.current, p);
    const isMiddle = e.button === 1;
    // With a pencil around, a finger only moves the plan.
    const fingerPans = e.pointerType === 'touch' && penSeen.current;
    const t = useMarkup.getState().tool;
    if (isMiddle || fingerPans) gesture.current = { id: e.pointerId, kind: 'pan', start: p, last: p, moved: false, world: [] };
    else if (t === 'pen') {
      gesture.current = { id: e.pointerId, kind: 'draw', start: p, last: p, moved: false, world: [world] };
      useMarkup.getState().setDraft({ points: [world], color: ui.color, width: (ui.thick ? PEN_WIDTHS_PX.thick : PEN_WIDTHS_PX.thin) / viewRef.current.scale });
    } else gesture.current = { id: e.pointerId, kind: 'tap', start: p, last: p, moved: false, world: [world] };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const d = dist(a, b);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const prev = pinch.current;
      setView((v) => {
        const z = zoomAt(v, mid, d / Math.max(prev.d, 1));
        return { ...z, x: z.x + mid.x - prev.mid.x, y: z.y + mid.y - prev.mid.y };
      });
      pinch.current = { d, mid };
      return;
    }
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved && dist(g.start, p) > TAP_SLOP_PX) g.moved = true;
    if (g.kind === 'pan') {
      const last = g.last;
      setView((v) => ({ ...v, x: v.x + p.x - last.x, y: v.y + p.y - last.y }));
      g.last = p;
    } else if (g.kind === 'draw') {
      const ui = useMarkup.getState();
      const world = toWorld(viewRef.current, p);
      g.world.push(world);
      if (ui.draft) ui.setDraft({ ...ui.draft, points: [...g.world] });
      g.last = p;
    }
  };

  const finish = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.pointerType === 'pen') penDown.current = false;
    const had = pointers.current.delete(e.pointerId);
    if (!had) return;
    if (pinch.current) {
      if (pointers.current.size < 2) pinch.current = null;
      return;
    }
    if (afterPinch.current) {
      if (pointers.current.size === 0) afterPinch.current = false;
      return;
    }
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== e.pointerId) return;
    const ui = useMarkup.getState();
    const L = levelRef.current;
    const v = viewRef.current;
    const s = useStore.getState();
    const cancelled = e.type === 'pointercancel';
    if (g.kind === 'draw') {
      ui.setDraft(null);
      if (cancelled) return;
      if (!g.moved) {
        // A tap with the pen: a pin under it opens, otherwise nothing is drawn.
        const pin = pinAt(L, v, g.start);
        if (pin) ui.setPinMenu(pin);
        return;
      }
      const pts = smoothPoints(g.world, 2.5 / v.scale);
      const width = (ui.thick ? PEN_WIDTHS_PX.thick : PEN_WIDTHS_PX.thin) / v.scale;
      if (pts.length >= 4) s.editLevel('Draw mark', (lv) => void addStroke(lv, pts, ui.color, width));
      return;
    }
    if (g.kind === 'tap' && !g.moved && !cancelled) {
      const pin = pinAt(L, v, g.start);
      if (pin) {
        ui.setPinMenu(pin);
        return;
      }
      const w = g.world[0];
      if (ui.tool === 'eraser') {
        const hit = strokeAt(L, w, 10 / v.scale);
        if (hit) s.editLevel('Erase mark', (lv) => deleteStroke(lv, hit.id));
      } else if (ui.tool === 'comment') {
        ui.setNoteEdit({ at: w, text: '' });
      }
    }
  };

  const noteEdit = useMarkup((s) => s.noteEdit);
  const pinMenu = useMarkup((s) => s.pinMenu);
  const color = useMarkup((s) => s.color);
  const tool = useMarkup((s) => s.tool);
  const store = useStore.getState;

  const saveNote = (text: string) => {
    const ne = useMarkup.getState().noteEdit;
    useMarkup.getState().setNoteEdit(null);
    if (!ne) return;
    const t = text.trim();
    if (ne.id) {
      if (t) store().editLevel('Edit comment', (lv) => setMarkupNoteText(lv, ne.id!, t));
    } else if (t) store().editLevel('Add comment', (lv) => void addMarkupNote(lv, ne.at, t, color));
  };

  const pinNote = pinMenu ? level.markup?.notes.find((n) => n.id === pinMenu) : undefined;

  return (
    <div
      ref={ref}
      className={`markup-surface tool-${tool}`}
      data-testid="markup-surface"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {noteEdit && <NoteBox at={noteEdit.at} view={view} initial={noteEdit.text} number={noteEdit.id ? level.markup?.notes.find((n) => n.id === noteEdit.id)?.n : undefined} onSave={saveNote} onCancel={() => useMarkup.getState().setNoteEdit(null)} />}
      {pinNote && (
        <PinMenu
          note={pinNote}
          view={view}
          onEdit={() => useMarkup.getState().setNoteEdit({ id: pinNote.id, at: pinNote.at, text: pinNote.text })}
          onDone={() => {
            store().editLevel(pinNote.done ? 'Reopen comment' : 'Mark comment done', (lv) => setMarkupNoteDone(lv, pinNote.id, !pinNote.done));
            useMarkup.getState().setPinMenu(null);
          }}
          onDelete={() => {
            store().editLevel('Delete comment', (lv) => deleteMarkupNote(lv, pinNote.id));
            useMarkup.getState().setPinMenu(null);
          }}
          onClose={() => useMarkup.getState().setPinMenu(null)}
        />
      )}
    </div>
  );
}
