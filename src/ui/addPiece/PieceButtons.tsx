/** The two ways to finish: put it on the plan now, or just keep it under Your items. */
export function PieceButtons({ onPlace, onSave, onCancel, disabled }: { onPlace: () => void; onSave: () => void; onCancel?: () => void; disabled?: boolean }) {
  return (
    <div className="modal-actions piece-actions">
      {onCancel && (
        <button type="button" className="btn piece-cancel" title="Close without adding (Esc)" onClick={onCancel}>
          Cancel
        </button>
      )}
      <button type="button" className="btn" title="Keep it under Your items without placing it" disabled={disabled} onClick={onSave}>
        Save to Your items
      </button>
      <button type="button" className="btn primary" title="Then click the plan to put it down" disabled={disabled} onClick={onPlace}>
        Place it
      </button>
    </div>
  );
}
