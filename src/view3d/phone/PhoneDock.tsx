// The phone's bottom bar: Overview / Walk, a scrolling row of room chips, and a "Views" button
// that opens the sheet above it. Everything is at least 44 px tall.

import type { ReactNode } from 'react';

export interface PhoneRoom {
  key: string;
  id: string;
  name: string;
}

export type PhoneView = 'orbit' | 'walk' | 'still';

export function PhoneDock({
  view,
  rooms,
  activeKey,
  sheetOpen,
  onView,
  onRoom,
  onSheet,
  sheet,
}: {
  view: PhoneView;
  rooms: PhoneRoom[];
  activeKey: string | undefined;
  sheetOpen: boolean;
  onView: (v: 'orbit' | 'walk') => void;
  onRoom: (r: PhoneRoom) => void;
  onSheet: () => void;
  sheet: ReactNode;
}) {
  return (
    <div className="phone-dock" data-testid="phone-dock">
      {sheetOpen && sheet}
      {rooms.length > 0 && (
        <div className="phone-chips" role="group" aria-label="Rooms" data-testid="phone-chips">
          {rooms.map((r) => (
            <button key={r.key} type="button" className={r.key === activeKey && view === 'still' ? 'phone-chip on' : 'phone-chip'} aria-pressed={r.key === activeKey && view === 'still'} onClick={() => onRoom(r)}>
              {r.name}
            </button>
          ))}
        </div>
      )}
      <div className="phone-controls">
        <div className="phone-seg" role="radiogroup" aria-label="Camera">
          <button type="button" role="radio" aria-checked={view === 'orbit'} className={view === 'orbit' ? 'on' : ''} onClick={() => onView('orbit')}>
            Overview
          </button>
          <button type="button" role="radio" aria-checked={view === 'walk'} className={view === 'walk' ? 'on' : ''} onClick={() => onView('walk')}>
            Walk
          </button>
        </div>
        <button type="button" className={sheetOpen ? 'phone-views on' : 'phone-views'} aria-expanded={sheetOpen} data-testid="phone-views-btn" onClick={onSheet}>
          Views
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className={sheetOpen ? 'flip' : ''}>
            <path d="M3 9l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
