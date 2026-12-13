// One short line that fades after a few seconds. Never wraps. Starts again when the camera changes.

export function PhoneHint({ viewKey, children, stay }: { viewKey: string; children: string; stay?: boolean }) {
  return (
    <div key={viewKey} className={stay ? 'phone-hint stay' : 'phone-hint'} role="status">
      <span>{children}</span>
    </div>
  );
}
