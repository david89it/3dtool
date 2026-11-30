// "Views": three good pictures of the chosen room, one click each, and one
// button that saves all three as photos.

import { useMemo } from 'react';
import type { Vec2 } from '../model/types';
import type { Still } from './cameraViews';

const W = 120;
const H = 75;

/** Until a real picture is ready: the room's outline, where the camera stands and what it sees. */
function Schematic({ poly, still }: { poly: Vec2[]; still: Still }) {
  const g = useMemo(() => {
    const xs = poly.map((p) => p.x);
    const ys = poly.map((p) => p.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const s = Math.min((W - 14) / Math.max(w, 1), (H - 14) / Math.max(h, 1));
    const ox = (W - w * s) / 2 - Math.min(...xs) * s;
    const oy = (H - h * s) / 2 - Math.min(...ys) * s;
    return { to: (p: Vec2) => ({ x: p.x * s + ox, y: p.y * s + oy }), reach: Math.min(w, h) * 0.55 * s };
  }, [poly]);
  const e = g.to(still.eye);
  const half = (still.fovH / 2) * (Math.PI / 180);
  const ang = Math.atan2(still.dir.y, still.dir.x);
  const tip = (a: number) => `${(e.x + Math.cos(a) * g.reach).toFixed(1)} ${(e.y + Math.sin(a) * g.reach).toFixed(1)}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="still-schematic">
      <polygon points={poly.map((p) => `${g.to(p).x.toFixed(1)},${g.to(p).y.toFixed(1)}`).join(' ')} className="room" />
      <path d={`M${e.x.toFixed(1)} ${e.y.toFixed(1)} L${tip(ang - half)} L${tip(ang + half)} Z`} className="cone" />
      <circle cx={e.x} cy={e.y} r="3.2" className="eye" />
    </svg>
  );
}

export function ViewsPanel({
  roomName,
  poly,
  stills,
  thumbs,
  active,
  busy,
  note,
  onPick,
  onPhotos,
}: {
  roomName: string;
  poly: Vec2[];
  stills: Still[];
  thumbs: (string | null)[];
  active: number | null;
  busy: boolean;
  note: string;
  onPick: (i: number) => void;
  onPhotos: () => void;
}) {
  if (stills.length === 0) return null;
  return (
    <section className="panel-section" aria-label="Views" data-testid="views-panel">
      <h2>Views of {roomName}</h2>
      <div className="view-thumbs">
        {stills.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={active === i ? 'view-thumb on' : 'view-thumb'}
            data-testid={`view-thumb-${i}`}
            aria-pressed={active === i}
            title={s.label}
            onClick={() => onPick(i)}
          >
            {thumbs[i] ? <img src={thumbs[i]!} alt="" /> : <Schematic poly={poly} still={s} />}
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <button className="btn" disabled={busy} onClick={onPhotos} data-testid="room-photos" title="Saves three pictures of this room to your downloads">
        Take photos of this room
      </button>
      {note && (
        <p className="note" role="status" data-testid="views-note">
          {note}
        </p>
      )}
    </section>
  );
}
