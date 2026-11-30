import type { LookItem, LookRoom, Swatch } from './data';
import { formatPrice } from './data';
import type { RoomMedia } from './useLookbookMedia';

const MAX_LISTED = 15;

export function LookCover({ name, date, hero, rooms }: { name: string; date: string; hero?: string | null; rooms: number }) {
  return (
    <section className="print-page look-page look-cover" data-testid="look-cover">
      <div className="look-cover-text">
        <p className="look-kicker">A look-book</p>
        <h1>{name}</h1>
        <p className="look-rule" aria-hidden />
        <p className="look-date">{date}</p>
        <p className="look-small">
          {rooms} {rooms === 1 ? 'room' : 'rooms'}: plans, photographs, finishes and furniture.
        </p>
      </div>
      <div className="look-cover-pic">{hero ? <img src={hero} alt="" /> : <span aria-hidden />}</div>
    </section>
  );
}

function Pic({ src, label, className }: { src: string | null | undefined; label?: string; className?: string }) {
  return (
    <figure className={`look-pic ${className ?? ''}`}>
      {src ? <img src={src} alt={label ?? ''} /> : <p className="look-wait">{src === null ? 'This picture could not be made.' : 'Taking the picture…'}</p>}
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}

function Chip({ s }: { s: Swatch }) {
  return (
    <span className="look-swatch">
      <span className="look-chip" style={{ background: s.color }} aria-hidden />
      {s.name}
    </span>
  );
}

function Furniture({ items }: { items: LookItem[] }) {
  if (items.length === 0) return <p className="look-small">No furniture in this room yet.</p>;
  const shown = items.slice(0, MAX_LISTED);
  return (
    <>
      <ul className="look-items">
        {shown.map((it, i) => (
          <li key={i}>
            <span className="look-item-name">
              {it.count > 1 ? `${it.count} × ` : ''}
              {it.name}
            </span>
            <span className="look-item-meta">
              {it.size}
              {it.price !== undefined && ` · ${formatPrice(it.price)}${it.count > 1 ? ' each' : ''}`}
              {it.link && (
                <>
                  {' · '}
                  <a href={it.link} target="_blank" rel="noreferrer">
                    {it.linkLabel}
                  </a>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      {items.length > shown.length && <p className="look-small">and {items.length - shown.length} more.</p>}
    </>
  );
}

export function RoomSpread({ room, media }: { room: LookRoom; media: RoomMedia | undefined }) {
  const stills = media?.stills ?? [];
  return (
    <section className="print-page look-page look-room" data-testid="look-room">
      <header>
        <p className="look-kicker">{room.levelName}</p>
        <h2>{room.name}</h2>
        <p className="look-area">{room.area}</p>
      </header>
      <div className="look-left">
        <Pic src={media?.plan} label="Plan" className="look-plan" />
        <div className="look-finishes">
          <h3>Finishes</h3>
          <dl>
            <dt>Floor</dt>
            <dd>
              <Chip s={room.floor} />
            </dd>
            <dt>Walls</dt>
            <dd>
              {room.walls.map((w, i) => (
                <Chip key={i} s={w} />
              ))}
            </dd>
            {room.woodwork && (
              <>
                <dt>Woodwork</dt>
                <dd>
                  <Chip s={room.woodwork} />
                </dd>
              </>
            )}
          </dl>
        </div>
      </div>
      <div className="look-stills">
        <Pic src={stills[0]} label={media?.labels[0]} className="look-hero" />
        <Pic src={stills[1]} label={media?.labels[1]} />
        <Pic src={stills[2]} label={media?.labels[2]} />
      </div>
      <div className="look-furniture">
        <h3>Furniture</h3>
        <Furniture items={room.items} />
      </div>
    </section>
  );
}
