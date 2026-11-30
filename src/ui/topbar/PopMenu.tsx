import { useRef, useState, type ReactNode } from 'react';
import { useDismiss } from '../useDialogEsc';

/** A button that opens a small menu under it; the menu closes on any outside press, Esc, or a pick. */
export function PopMenu({
  trigger,
  menuLabel,
  title,
  className = 'icon-btn',
  triggerLabel,
  align = 'right',
  testId,
  onClose,
  children,
}: {
  trigger: ReactNode;
  menuLabel: string;
  title: string;
  className?: string;
  /** Accessible name of the button when it shows only an icon. */
  triggerLabel?: string;
  align?: 'left' | 'right';
  testId?: string;
  onClose?: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  useDismiss(open, ref, close);
  return (
    <div className="menu-wrap" ref={ref}>
      <button
        type="button"
        className={className}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={triggerLabel ?? menuLabel}
        title={title}
        data-testid={testId}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {trigger}
      </button>
      {open && (
        <div className={`menu pop-menu ${align}`} role="menu" aria-label={menuLabel}>
          {children(close)}
        </div>
      )}
    </div>
  );
}

/** One row of a menu. */
export function MenuItem({ onPick, children, danger, title }: { onPick: () => void; children: ReactNode; danger?: boolean; title?: string }) {
  return (
    <button type="button" role="menuitem" className={danger ? 'danger' : undefined} title={title} onClick={onPick}>
      {children}
    </button>
  );
}

export function MenuHeading({ children }: { children: ReactNode }) {
  return (
    <div className="menu-heading" role="presentation">
      {children}
    </div>
  );
}
