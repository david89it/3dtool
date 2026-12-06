import { useEffect, useMemo, useState } from 'react';
import type { Level } from '../model/types';
import { useStore } from '../model/store';
import { faceRoomName, setWallFace, wallSideRooms } from '../model/faces';
import { WHITE_PAINT_ID } from '../model/palette';
import { defaultFloorId, defaultWallId, findFinish, FLOOR_FINISHES, leaseHint, wallFaceFinishId, WALL_FINISHES, type Finish } from './finishes';
import { FloorPatternPicker } from './FloorPatternPicker';
import { FinishSchemes } from './FinishSchemes';
import { FloorCopy } from './FloorCopy';
import { FLOOR_ANGLES, isWoodKind, patternInfo } from '../model/floorPatterns';
import { finishName, finishThumb, PaintGrid } from '../ui/PaintGrid';

/** A wall face picked by clicking it in the 3D view. L and R are the left and right of the wall from its first corner to its second. */
export interface FaceSel {
  levelId: string;
  wallId: string;
  side: 'L' | 'R';
}

type Tab = 'floor' | 'walls' | 'ceiling' | 'woodwork';
const TABS: { id: Tab; label: string }[] = [
  { id: 'floor', label: 'Floor' },
  { id: 'walls', label: 'Walls' },
  { id: 'ceiling', label: 'Ceiling' },
  { id: 'woodwork', label: 'Woodwork' },
];

function FloorGrid({ list, value, onPick, label }: { list: Finish[]; value: string; onPick: (id: string) => void; label: string }) {
  return (
    <div className="floor-grid" role="radiogroup" aria-label={label}>
      {list.map((f) => {
        const thumb = finishThumb(f);
        return (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={value === f.id}
            aria-label={f.name}
            className={value === f.id ? 'floor-swatch on' : 'floor-swatch'}
            title={f.name}
            onClick={() => onPick(f.id)}
          >
            <span className="chip-img" style={{ backgroundColor: f.color, backgroundImage: thumb ? `url(${thumb})` : undefined }} />
            <span className="chip-name">{f.name}</span>
          </button>
        );
      })}
    </div>
  );
}

const TEXTURED_WALLS = WALL_FINISHES.filter((f) => f.kind !== 'paint');

export function FinishPanel({
  level,
  roomId,
  onPickRoom,
  face,
  onFace,
}: {
  level: Level;
  roomId: string | null;
  onPickRoom: (id: string) => void;
  face?: FaceSel | null;
  onFace?: (f: FaceSel | null) => void;
}) {
  const editLevel = useStore((s) => s.editLevel);
  const [tab, setTab] = useState<Tab>('floor');
  const room = level.rooms.find((r) => r.id === roomId);
  const sides = useMemo(() => wallSideRooms(level), [level]);

  // Clicking a wall in the view jumps to the Walls tab.
  const faceKey = face ? `${face.levelId}|${face.wallId}|${face.side}` : '';
  useEffect(() => {
    if (faceKey) setTab('walls');
  }, [faceKey]);

  const faceWall = face && face.levelId === level.id ? level.walls.find((w) => w.id === face.wallId) : undefined;
  const faceRoom = faceWall && face ? sides.get(faceWall.id)?.[face.side]?.room : undefined;
  const faceRoomLabel = faceWall && face ? faceRoomName(sides.get(faceWall.id), face.side) : undefined;

  const editRoom = (label: string, fn: (r: Level['rooms'][number]) => void) =>
    editLevel(label, (L) => {
      const r = L.rooms.find((x) => x.id === roomId);
      if (r) fn(r);
    });

  const floorId = room ? (room.floorFinish ?? defaultFloorId(room.name)) : '';
  const wallId = room ? (room.wallFinish ?? defaultWallId(room.name)) : '';
  const floor = findFinish(floorId, FLOOR_FINISHES);
  const hint = room && floor ? leaseHint(room.name, floor) : null;

  const paintFace = (id: string | undefined) => {
    if (!face) return;
    editLevel(id ? `Paint wall: ${finishName(id)}` : 'Back to the room colour', (L) => {
      const w = L.walls.find((x) => x.id === face.wallId);
      if (w) setWallFace(w, face.side, id);
    });
  };

  return (
    <section className="panel-section" aria-label="Finishes">
      <h2>Finishes</h2>
      {level.rooms.length === 0 && <p className="note">No rooms on this floor yet.</p>}
      <div className="room-chips" role="radiogroup" aria-label="Room">
        {level.rooms.map((r) => (
          <button key={r.id} role="radio" aria-checked={r.id === roomId} className={r.id === roomId ? 'chip on' : 'chip'} onClick={() => onPickRoom(r.id)}>
            {r.name}
          </button>
        ))}
      </div>
      {!room && !faceWall && level.rooms.length > 0 && <p className="note">Choose a room above, or click its floor or a wall in the view.</p>}

      {(room || faceWall) && (
        <>
          <div className="tabs" role="tablist" aria-label="What to change">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} id={`finish-tab-${t.id}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      {room && tab === 'floor' && (
        <div role="tabpanel" aria-labelledby="finish-tab-floor" className="finish-tab">
          <FloorGrid
            label="Floor finish"
            list={FLOOR_FINISHES}
            value={floorId}
            onPick={(id) => editRoom(`Floor: ${findFinish(id, FLOOR_FINISHES)?.name ?? id}`, (r) => void (r.floorFinish = id))}
          />
          {floor && isWoodKind(floor.kind) && (
            <FloorPatternPicker
              room={room}
              floor={floor}
              onPattern={(p) => editRoom(`Floor pattern: ${patternInfo(p).name}`, (r) => void (r.floorPattern = p))}
              onAngle={(a) => editRoom(`Floor direction: ${FLOOR_ANGLES.find((x) => x.id === a)?.name ?? a}`, (r) => void (r.floorAngle = a))}
            />
          )}
          <FloorCopy level={level} roomId={room.id} />
          {hint && (
            <p className="badge-amber" data-testid="lease-hint">
              {hint}
            </p>
          )}
        </div>
      )}

      {tab === 'walls' && (room || faceWall) && (
        <div role="tabpanel" aria-labelledby="finish-tab-walls" className="finish-tab">
          {faceWall && face && (
            <div className="face-banner" data-testid="face-banner">
              <strong>This wall face{faceRoomLabel ? `, facing ${faceRoomLabel}` : ''}</strong>
              <span className="note">
                {faceWall.faces?.[face.side] ? `Painted ${finishName(faceWall.faces[face.side])}.` : 'It still has the room colour. Pick a colour to paint just this wall.'}
              </span>
              <div className="actions">
                <button className="btn small" disabled={!faceWall.faces?.[face.side]} onClick={() => paintFace(undefined)}>
                  Back to the room colour
                </button>
                <button className="btn small" onClick={() => onFace?.(null)}>
                  Paint the whole room instead
                </button>
              </div>
            </div>
          )}
          {faceWall && face ? (
            <PaintGrid
              label="Wall face colour"
              value={wallFaceFinishId(faceRoom, faceWall, face.side)}
              extras={TEXTURED_WALLS}
              onPick={(id) => paintFace(id)}
            />
          ) : (
            room && (
              <>
                <PaintGrid
                  label="Wall colour"
                  value={wallId}
                  extras={TEXTURED_WALLS}
                  onPick={(id) => editRoom(`Walls: ${finishName(id)}`, (r) => void (r.wallFinish = id))}
                />
                <p className="note">Click a wall in the view to paint just that wall. A wall between two rooms takes each room's colour on its own side.</p>
              </>
            )
          )}
        </div>
      )}

      {room && tab === 'ceiling' && (
        <div role="tabpanel" aria-labelledby="finish-tab-ceiling" className="finish-tab">
          <PaintGrid
            label="Ceiling colour"
            value={room.ceilingFinish ?? WHITE_PAINT_ID}
            onPick={(id) => editRoom(`Ceiling: ${finishName(id)}`, (r) => void (r.ceilingFinish = id))}
          />
          <button title="Take the colour off and go back to white"
            className="btn small"
            disabled={!room.ceilingFinish}
            onClick={() => editRoom('Ceiling back to white', (r) => void delete r.ceilingFinish)}
          >
            Back to white
          </button>
        </div>
      )}

      {room && tab === 'woodwork' && (
        <div role="tabpanel" aria-labelledby="finish-tab-woodwork" className="finish-tab">
          <PaintGrid
            label="Woodwork colour"
            value={room.woodworkColor}
            onPick={(id) => editRoom(`Woodwork: ${finishName(id)}`, (r) => void (r.woodworkColor = id))}
          />
          <button title="Take the colour off and go back to white"
            className="btn small"
            disabled={!room.woodworkColor}
            onClick={() => editRoom('Woodwork back to white', (r) => void delete r.woodworkColor)}
          >
            Back to white
          </button>
          <p className="note">Skirting, door leaves and frames and window frames in this room.</p>
        </div>
      )}

      <FinishSchemes level={level} />
    </section>
  );
}
