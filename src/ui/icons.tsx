// A small set of line icons (20 px, 1.6 stroke) so the chrome reads as one family.
import type { ReactNode } from 'react';

function Svg({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="ico">
      {children}
    </svg>
  );
}

export const IconUndo = () => (
  <Svg>
    <path d="M7.5 4.5L3.5 8.5l4 4" />
    <path d="M4 8.5h7.5a4.5 4.5 0 010 9H8" />
  </Svg>
);
export const IconRedo = () => (
  <Svg>
    <path d="M12.5 4.5l4 4-4 4" />
    <path d="M16 8.5H8.5a4.5 4.5 0 000 9H12" />
  </Svg>
);
export const IconSearch = () => (
  <Svg>
    <circle cx="8.8" cy="8.8" r="5.3" />
    <path d="M12.8 12.8L16.5 16.5" />
  </Svg>
);
export const IconShare = () => (
  <Svg>
    <path d="M10 12.5V3.5" />
    <path d="M6.5 6.5L10 3l3.5 3.5" />
    <path d="M4.5 10v5.5a1 1 0 001 1h9a1 1 0 001-1V10" />
  </Svg>
);
export const IconMenu = () => (
  <Svg>
    <circle cx="4.5" cy="10" r="1" fill="currentColor" />
    <circle cx="10" cy="10" r="1" fill="currentColor" />
    <circle cx="15.5" cy="10" r="1" fill="currentColor" />
  </Svg>
);
export const IconChecks = () => (
  <Svg>
    <path d="M10 2.8l6 2.2v4.6c0 3.6-2.5 6.3-6 7.6-3.5-1.3-6-4-6-7.6V5z" />
    <path d="M7.2 10l2 2 3.6-4" />
  </Svg>
);
export const IconBudget = () => (
  <Svg>
    <rect x="3" y="5" width="14" height="10" rx="2" />
    <circle cx="10" cy="10" r="2.2" />
    <path d="M5.5 8v.01M14.5 12v.01" />
  </Svg>
);
export const IconPlan = () => (
  <Svg>
    <path d="M3.5 3.5h13v13h-13z" />
    <path d="M3.5 10h6V3.5M13 16.5v-4h3.5" />
  </Svg>
);
export const IconFurnish = () => (
  <Svg>
    <path d="M4 9V7a2 2 0 012-2h8a2 2 0 012 2v2" />
    <path d="M2.8 11a1.6 1.6 0 013.2 0v1.5h8V11a1.6 1.6 0 013.2 0v3.2a1 1 0 01-1 1H3.8a1 1 0 01-1-1z" />
    <path d="M5 15.2v1.3M15 15.2v1.3" />
  </Svg>
);
export const IconCube = () => (
  <Svg>
    <path d="M10 2.8l6.2 3.5v7.4L10 17.2l-6.2-3.5V6.3z" />
    <path d="M3.8 6.3L10 9.8l6.2-3.5M10 9.8v7.4" />
  </Svg>
);
export const IconChevron = () => (
  <Svg size={16}>
    <path d="M5 7.5l5 5 5-5" />
  </Svg>
);
export const IconSpark = () => (
  <Svg>
    <path d="M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6z" />
  </Svg>
);
export const IconPen = () => (
  <Svg>
    <path d="M13.5 3.5l3 3L7 16l-4 1 1-4 9.5-9.5z" />
    <path d="M11.5 5.5l3 3" />
  </Svg>
);
