// On-screen walking controls for touch devices: a thumb joystick and a look pad.

import { useRef, useState } from 'react';
import { touchInput } from './WalkRig';

export function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const update = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2;
    const l = Math.hypot(dx, dy);
    const k = l > max ? max / l : 1;
    setKnob({ x: dx * k, y: dy * k });
    touchInput.move = { x: (dx * k) / max, y: -(dy * k) / max };
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    touchInput.move = { x: 0, y: 0 };
  };
  return (
    <div
      ref={base}
      className="joystick"
      aria-label="Move"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

export function LookPad() {
  const last = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      className="lookpad"
      aria-label="Look around"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!last.current) return;
        touchInput.look.dx += e.clientX - last.current.x;
        touchInput.look.dy += e.clientY - last.current.y;
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (last.current = null)}
      onPointerCancel={() => (last.current = null)}
    />
  );
}
