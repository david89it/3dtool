// A small plan of the floor shown while walking: where you are and which way
// you face, and every room as a button that jumps you there.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Level, Vec2 } from '../model/types';
import type { DetectedRoom } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';
import { walkState } from './WalkRig';

export interface MiniRoom {
  room: DetectedRoom;
  name: string;
}

/** The open rooms of a floor with the names she gave them. */
export function miniRooms(level: Level, detected: DetectedRoom[]): MiniRoom[] {
  return detected
    .filter((r) => !r.solid)
    .map((room) => ({ room, name: level.rooms.find((x) => x.boundary.join('|') === room.nodeIds.join('|'))?.name ?? 'Room' }));
}

const W = 220;
const H = 160;
const PAD = 10;

export function WalkMiniPlan({ rooms, onGo }: { rooms: MiniRoom[]; onGo: (r: DetectedRoom) => void }) {
  const me = useRef<SVGGElement>(null);
  const [here, setHere] = useState(-1);

  const fit = useMemo(() => {
    const pts = rooms.flatMap((r) => r.room.inner);
    if (pts.length === 0) return null;
    const x0 = Math.min(...pts.map((p) => p.x));
    const y0 = Math.min(...pts.map((p) => p.y));
    const w = Math.max(...pts.map((p) => p.x)) - x0;
    const h = Math.max(...pts.map((p) => p.y)) - y0;
    const s = Math.min((W - 2 * PAD) / Math.max(w, 1), (H - 2 * PAD) / Math.max(h, 1));
    const ox = (W - w * s) / 2 - x0 * s;
    const oy = (H - h * s) / 2 - y0 * s;
    return { s, to: (p: Vec2) => ({ x: p.x * s + ox, y: p.y * s + oy }) };
  }, [rooms]);

  // Move the marker every frame without re-rendering; re-render only when you cross into another room.
  useEffect(() => {
    if (!fit) return;
    let raf = 0;
    const tick = () => {
      const p = fit.to(walkState.pos);
      const deg = (-walkState.yaw * 180) / Math.PI;
      me.current?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      const idx = rooms.findIndex((r) => pointInPolygon(walkState.pos, r.room.inner));
      setHere((prev) => (prev === idx ? prev : idx));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fit, rooms]);

  if (!fit || rooms.length === 0) return null;
  return (
    <div className="mini-plan" data-testid="mini-plan">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="group" aria-label="Plan of this floor: choose a room to walk to">
        {rooms.map((r, i) => {
          const pts = r.room.inner.map((p) => fit.to(p));
          const c = fit.to(r.room.label);
          const go = () => onGo(r.room);
          return (
            <g
              key={r.room.key}
              role="button"
              tabIndex={0}
              aria-label={`Walk to ${r.name}`}
              data-testid={`mini-room-${i}`}
              className={i === here ? 'mini-room here' : 'mini-room'}
              onClick={go}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  go();
                }
              }}
            >
              <title>{r.name}</title>
              <polygon points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />
              <text x={c.x} y={c.y + 3} textAnchor="middle">
                {r.name.length > 12 ? `${r.name.slice(0, 11)}…` : r.name}
              </text>
            </g>
          );
        })}
        <g ref={me} className="mini-me" pointerEvents="none">
          <circle r="4" />
          <path d="M0 -15 L6 -6.5 L-6 -6.5 Z" />
        </g>
      </svg>
    </div>
  );
}
