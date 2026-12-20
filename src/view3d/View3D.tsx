import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec2 } from '../model/types';
import { useStore } from '../model/store';
import { LevelMesh } from './LevelMesh';
import { WalkRig, walkState } from './WalkRig';
import { CUTAWAY_HEIGHT, levelBoundsMm, MM } from './sceneBuild';
import { activeLevelsResolved } from '../model/schemes';
import { FinishPanel, type FaceSel } from './FinishPanel';
import { wallSideRooms } from '../model/faces';
import { roomViewBridge, type RoomView3D } from './captureBridge';
import { SunRig, SunHeatmap } from './SunRig';
import { DepthRange } from './DepthRange';
import { SunPanel } from './SunPanel';
import { StudioEnvironment } from './StudioEnvironment';
import { BeautifulPost } from './postfx';
import { PhotoRig } from './Photo';
import { QualityPanel } from './QualityPanel';
import { useProfile, useQuality } from './quality';
import { OrbitRig, type RoomFrame } from './OrbitRig';
import { StillRig, type StillGoal } from './StillRig';
import { SoftGround } from './SoftGround';
import { Probe } from './Probe';
import { FaceHighlight } from './FaceHighlight';
import { Joystick, LookPad } from './TouchControls';
import { WalkMiniPlan, miniRooms } from './WalkMiniPlan';
import { ViewsPanel } from './ViewsPanel';
import { useRoomViews } from './useRoomViews';
import { walkStart } from './cameraViews';
import { PhoneDock, type PhoneRoom } from './phone/PhoneDock';
import { PhoneSheet } from './phone/PhoneSheet';
import { PhoneHint } from './phone/PhoneHint';
import './view3d.css';

// The plan's north offset lives in sun.ts (PLAN_UP_BEARING); re-exported here for older imports.
export { PLAN_UP_BEARING } from './sun';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const compassName = (deg: number) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

type View = 'orbit' | 'walk' | 'still';
interface Spawn {
  stand: Vec2;
  face: Vec2;
  n: number;
}

/** `phone`: the viewer on a phone. Same 3D, but no side panel; a bottom dock and sheet instead. */
export function View3D({ phone = false }: { phone?: boolean }) {
  const project = useStore((s) => s.project);
  const levelId = useStore((s) => s.levelId);
  const level = project.levels.find((l) => l.id === levelId) ?? project.levels[0];
  const [view, setView] = useState<View>('orbit');
  const [lightsOn, setLightsOn] = useState(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [face, setFace] = useState<FaceSel | null>(null);
  const [locked, setLocked] = useState(false);
  const [cutaway, setCutaway] = useState(true);
  const [frame, setFrame] = useState<RoomFrame | null>(null);
  const [spawn, setSpawn] = useState<Spawn | null>(null);
  const [goal, setGoal] = useState<StillGoal | null>(null);
  const [activeStill, setActiveStill] = useState<number | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNote, setPhotoNote] = useState('');
  const profile = useProfile();
  const quality = useQuality((s) => s.quality);
  const coarse = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches, []);
  const touch = coarse || phone;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [jump, setJump] = useState<string | null>(null);

  const views = useRoomViews(level, project, roomId, view !== 'orbit');
  const viewsRef = useRef(views);
  viewsRef.current = views;

  useEffect(() => {
    const onChange = () => setLocked(!!document.pointerLockElement);
    document.addEventListener('pointerlockchange', onChange);
    return () => document.removeEventListener('pointerlockchange', onChange);
  }, []);

  useEffect(() => () => void (window.__flatplan3d = undefined), []);

  // Dev only, for the layout-idea pictures: hold the camera at a fixed eye (plan mm, height above the
  // floor mm) looking at a point, with walls and ceilings whole, like a still.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__flatplanStill = (eye, look, fovH = 65) => {
      const dx = look.x - eye.x;
      const dy = look.y - eye.y;
      const d = Math.hypot(dx, dy) || 1;
      const lv = useStore.getState().project.levels.find((l) => l.id === useStore.getState().levelId);
      const st = { id: 'corner', label: 'Test view', eye: { x: eye.x, y: eye.y }, dir: { x: dx / d, y: dy / d }, eyeY: eye.h, lookY: look.h, lookDist: d, fovH } as const;
      setGoal({ still: st as never, floorMm: lv?.elevation ?? 0, n: Date.now() });
      setActiveStill(null);
      setView('still');
    };
    return () => void (window.__flatplanStill = undefined);
  }, []);

  // Phone: a room chip chooses the room, then stands at its first view ("From the doorway").
  useEffect(() => {
    if (!jump || roomId !== jump || !views.room || views.stills.length === 0) return;
    setJump(null);
    goToStill(0);
  }, [jump, roomId, views.room, views.stills]); // eslint-disable-line react-hooks/exhaustive-deps

  const phoneRooms = useMemo<PhoneRoom[]>(() => {
    const out: PhoneRoom[] = [];
    for (const m of miniRooms(level, views.detected)) {
      const stored = level.rooms.find((x) => x.boundary.join('|') === m.room.nodeIds.join('|'));
      if (stored) out.push({ key: m.room.key, id: stored.id, name: m.name });
    }
    return out;
  }, [level, views.detected]);

  /** Stand in a room at the door, facing its longest view or a window. */
  const walkIn = (room: NonNullable<typeof views.room> | undefined, fallback?: { stand: Vec2; face: Vec2 }) => {
    const s = room ? walkStart(level, room, views.blockers) : fallback;
    setSpawn(s ? { ...s, n: Date.now() } : null);
    setGoal(null);
    setActiveStill(null);
    setView('walk');
  };

  // Walk always starts in the middle of a room: the room picked in 3D, else the floor's biggest. Leaving Walk forgets the
  // last place to stand, so coming back starts in the middle again.
  useEffect(() => {
    if (view !== 'walk') {
      if (spawn) setSpawn(null);
      return;
    }
    if (spawn) return;
    const room = views.room ?? views.detected.filter((d) => !d.solid).sort((p, q) => q.area - p.area)[0];
    if (room) setSpawn({ ...walkStart(level, room, views.blockers), n: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, spawn, level.id]);

  // "Frame this room" and "Walk in here" from the plan arrive through the bridge.
  useEffect(() => {
    const take = (r: RoomView3D) => {
      if (r.levelId !== level.id) return;
      if (r.kind === 'walk') {
        const v = viewsRef.current;
        const key = JSON.stringify(r.polygon);
        const room = v.detected.find((d) => JSON.stringify(d.inner) === key);
        const s = room ? walkStart(level, room, v.blockers) : r.stand && r.face ? { stand: r.stand, face: r.face } : null;
        setSpawn(s ? { ...s, n: Date.now() } : null);
        setView('walk');
      } else if (r.kind === 'frame') {
        setFrame({ levelId: r.levelId, polygon: r.polygon, n: Date.now() });
        setView('orbit');
      }
    };
    roomViewBridge.handler = take;
    const waiting = roomViewBridge.pending;
    roomViewBridge.pending = null;
    if (waiting) take(waiting);
    return () => {
      if (roomViewBridge.handler === take) roomViewBridge.handler = null;
    };
  }, [level.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const goToStill = (i: number) => {
    const still = viewsRef.current.stills[i];
    if (!still) return;
    setGoal({ still, floorMm: level.elevation, n: Date.now() });
    setActiveStill(i);
    setView('still');
  };

  const takePhotos = async () => {
    setPhotoBusy(true);
    setPhotoNote('Taking three photos…');
    const saved = await views.takePhotos(goToStill, quality);
    setPhotoNote(saved === views.stills.length ? `Saved ${saved} photos. Check your downloads.` : 'Sorry, the photos could not be made on this device. Try Fast quality under Advanced.');
    setPhotoBusy(false);
  };

  // In the overview, hide floors above the one she is looking at so she can see in.
  // Only the active option of each floor is built (compare mode).
  const shown = useMemo(() => activeLevelsResolved(project), [project]);
  const visible = useMemo(() => (view !== 'orbit' ? shown : shown.filter((l) => l.elevation <= level.elevation + 1)), [view, shown, level.elevation]);
  // Cut-away: in the overview, walls stop at 1.2 m so rooms and furniture read clearly.
  const cut = view === 'orbit' && cutaway ? CUTAWAY_HEIGHT : undefined;
  const footprint = useMemo(() => {
    const b = levelBoundsMm(level);
    return {
      min: [(b?.min.x ?? 0) * MM, (b?.min.y ?? 0) * MM] as [number, number],
      max: [(b?.max.x ?? 0) * MM, (b?.max.y ?? 0) * MM] as [number, number],
      y: Math.min(...visible.map((l) => l.elevation), level.elevation) * MM,
    };
  }, [level, visible]);
  // What the sun's shadow camera must cover: the floors in view, in world metres.
  const shadowBox = useMemo(() => {
    const lo = Math.min(...visible.map((l) => l.elevation), level.elevation);
    const pad = 500;
    return new THREE.Box3(
      new THREE.Vector3(footprint.min[0] - pad * MM, lo * MM, footprint.min[1] - pad * MM),
      new THREE.Vector3(footprint.max[0] + pad * MM, (level.elevation + level.ceilingHeight) * MM, footprint.max[1] + pad * MM),
    );
  }, [level, visible, footprint]);

  if (!level) return null;
  const still = view === 'still' && goal ? goal.still : null;

  return (
    <div className="view3d" data-testid="view3d">
      <div className="view3d-stage">
        <Canvas
          shadows="percentage"
          dpr={[1, profile.maxDpr]}
          gl={{ antialias: true, preserveDrawingBuffer: true }}
          camera={{ fov: 60, near: 0.1, far: 120, position: [8, 12, 14] }}
          onCreated={({ gl }) => {
            // Neutral tone mapping keeps paint and timber colours true to the swatches.
            gl.toneMapping = THREE.NeutralToneMapping;
            gl.toneMappingExposure = 0.85;
            // Automatic quality: a software or very basic graphics chip means Fast.
            try {
              const ctx = gl.getContext();
              const ext = ctx.getExtension('WEBGL_debug_renderer_info');
              if (ext) useQuality.getState().noteGpu(String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
            } catch {
              /* the chip stays unknown */
            }
          }}
        >
          <StudioEnvironment />
          <SunRig box={shadowBox} />
          <PhotoRig />
          {profile.ao && <BeautifulPost msaa={profile.msaa} />}
          <SunHeatmap levelId={level.id} />
          {visible.map((L) => (
            <LevelMesh
              key={L.id}
              level={L}
              project={project}
              lightsOn={lightsOn}
              bevelMm={profile.bevelMm}
              cutHeight={L.id === level.id || L.elevation >= level.elevation - 1 ? cut : undefined}
              onPickRoom={(lid, rid) => {
                if (lid !== useStore.getState().levelId) useStore.getState().setLevel(lid);
                setRoomId(rid);
                setFace(null);
              }}
              onPickFace={(lid, wallId, side) => {
                if (phone) return;
                const st = useStore.getState();
                if (lid !== st.levelId) st.setLevel(lid);
                const lv = st.project.levels.find((l) => l.id === lid);
                const room = lv ? wallSideRooms(lv).get(wallId)?.[side]?.room : undefined;
                if (room) setRoomId(room.id);
                setFace({ levelId: lid, wallId, side });
              }}
            />
          ))}
          {face && face.levelId === level.id && <FaceHighlight level={level} face={face} cut={cut} />}
          {view === 'orbit' && <SoftGround min={footprint.min} max={footprint.max} y={footprint.y} />}
          {view === 'orbit' && <OrbitRig level={level} frame={frame} cut={!!cut} lowest={footprint.y / MM} />}
          {view === 'still' && goal && <StillRig goal={goal} />}
          {view === 'walk' && (
            <WalkRig levels={shown} project={project} startLevel={level} spawn={spawn} touch={!!touch} onLevelChange={(id) => useStore.getState().setLevel(id)} />
          )}
          <DepthRange orbit={view === 'orbit'} />
          <Probe view={view} />
        </Canvas>

        {phone && view === 'orbit' && <PhoneHint viewKey="orbit">Drag to look around · pinch to zoom</PhoneHint>}
        {phone && view === 'walk' && <PhoneHint viewKey="walk">Left thumb to walk · drag right to look</PhoneHint>}
        {phone && view === 'still' && still && (
          <PhoneHint viewKey={`still-${still.id}`} stay>
            {`${still.label} · ${views.roomName}`}
          </PhoneHint>
        )}
        {!phone && (
        <div className="view3d-hud" role="status">
          {view === 'orbit' && <span>Drag to turn, scroll or pinch to zoom. Click a floor to choose its finish.</span>}
          {view === 'still' && still && (
            <span>
              <strong>{still.label}</strong> · {views.roomName}
            </span>
          )}
          {view === 'walk' && (
            <span>
              <strong>{level.name}</strong> ·{' '}
              {touch
                ? 'Left thumb to walk, drag on the right to look.'
                : locked
                  ? 'W A S D or arrow keys to walk. Esc to free the mouse.'
                  : 'Click the view to look around with the mouse. W A S D or arrow keys to walk.'}
            </span>
          )}
          {view === 'still' && still && (
            <button
              className="btn small"
              onClick={() => {
                setSpawn({ stand: still.eye, face: { x: still.eye.x + still.dir.x * 1000, y: still.eye.y + still.dir.y * 1000 }, n: Date.now() });
                setView('walk');
              }}
            >
              Look around from here
            </button>
          )}
          {view !== 'orbit' && (
            <button className="btn small" onClick={() => setView('orbit')}>
              Back to overview
            </button>
          )}
        </div>
        )}
        {view === 'walk' && !phone && <WalkMiniPlan rooms={miniRooms(level, views.detected)} onGo={(r) => walkIn(r)} />}
        {view === 'walk' && touch && (
          <>
            <LookPad />
            <Joystick />
          </>
        )}
      </div>

      {phone && (
        <PhoneDock
          view={view}
          rooms={phoneRooms}
          activeKey={views.room?.key}
          sheetOpen={sheetOpen}
          onView={(v) => (v === 'orbit' ? setView('orbit') : walkIn(views.room))}
          onRoom={(r) => {
            setRoomId(r.id);
            setFace(null);
            setJump(r.id);
          }}
          onSheet={() => setSheetOpen((o) => !o)}
          sheet={
            <PhoneSheet
              roomName={views.roomName}
              poly={views.room?.inner ?? []}
              stills={views.stills}
              thumbs={views.thumbs}
              active={view === 'still' ? activeStill : null}
              busy={photoBusy}
              note={photoNote}
              floorName={level.name}
              onPick={goToStill}
              onPhotos={() => void takePhotos()}
              onClose={() => setSheetOpen(false)}
            />
          }
        />
      )}

      {!phone && (
      <aside className="view3d-panel" aria-label="3D settings">
        <section className="panel-section">
          <h2>View</h2>
          <div className="segmented" role="radiogroup" aria-label="Camera">
            <button title="Look at the flat from outside" role="radio" aria-checked={view === 'orbit'} className={view === 'orbit' ? 'on' : ''} onClick={() => setView('orbit')}>
              Overview
            </button>
            <button title="Walk through the flat at eye height" role="radio" aria-checked={view === 'walk'} className={view === 'walk' ? 'on' : ''} onClick={() => walkIn(views.room)}>
              Walk
            </button>
          </div>
          <p className="note">
            {view === 'walk' ? 'Your eyes are 1.6 m above the floor. Stairs take you between floors.' : 'Floors above this one are hidden so you can see in. Tab goes back to the plan.'}
          </p>
        </section>

        <ViewsPanel
          roomName={views.roomName}
          poly={views.room?.inner ?? []}
          stills={views.stills}
          thumbs={views.thumbs}
          active={view === 'still' ? activeStill : null}
          busy={photoBusy}
          note={photoNote}
          onPick={goToStill}
          onPhotos={() => void takePhotos()}
        />

        <QualityPanel levelName={level.name} cutaway={cutaway} onCutaway={setCutaway} />

        <FinishPanel
          level={level}
          roomId={roomId}
          onPickRoom={(id) => {
            setRoomId(id);
            setFace(null);
          }}
          face={face}
          onFace={setFace}
        />

        <SunPanel project={project} level={level} lightsOn={lightsOn} onLights={setLightsOn} />
      </aside>
      )}
    </div>
  );
}

export { walkState };
