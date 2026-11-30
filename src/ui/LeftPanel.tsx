import { countRender } from '../perf';
import type { WallKind } from '../model/types';
import { useStore, type Tool } from '../model/store';
import { OpeningsPalette } from './OpeningsPalette';
import { FurnishPanel } from './FurnishPanel';
import { NotesPanel } from './leftpanel/NotesPanel';
import { UnderlayPanel } from './leftpanel/UnderlayPanel';
import { useSurvey } from './viewMode';

function ToolButton({ tool, label, keyHint, desc }: { tool: Tool; label: string; keyHint: string; desc: string }) {
  const current = useStore((s) => s.tool);
  const setTool = useStore((s) => s.setTool);
  return (
    <button
      className={current === tool ? 'tool-btn on' : 'tool-btn'}
      aria-pressed={current === tool}
      onClick={() => setTool(tool)}
      title={`${label} (${keyHint})`}
      data-tour={tool === 'draw' ? 'draw-walls' : undefined}
    >
      <span className="tool-label">{label}</span>
      <span className="tool-desc">{desc}</span>
      <kbd>{keyHint}</kbd>
    </button>
  );
}

const KINDS: { value: WallKind; label: string }[] = [
  { value: 'internal', label: 'Inside' },
  { value: 'external', label: 'Outside' },
  { value: 'party', label: 'Shared' },
];

export function LeftPanel() {
  countRender('LeftPanel');
  const mode = useStore((s) => s.mode);
  if (mode === 'furnish') {
    return (
      <aside className="leftpanel" aria-label="Tools">
        <FurnishPanel />
      </aside>
    );
  }
  return <PlanPanel />;
}

/** Plan: walls, then doors and windows, then notes; Survey adds the plan image. */
function PlanPanel() {
  const tool = useStore((s) => s.tool);
  const drawKind = useStore((s) => s.drawKind);
  const setDrawKind = useStore((s) => s.setDrawKind);
  const survey = useSurvey();
  return (
    <aside className="leftpanel" aria-label="Tools">
      <section className="panel-section">
        <h2>Walls</h2>
        <ToolButton tool="select" label="Select & edit" keyHint="V" desc="Click walls, doors or windows; drag or type a length" />
        <ToolButton tool="draw" label="Draw walls" keyHint="W" desc="Click to place corners" />
        {tool === 'draw' && (
          <div className="field column">
            <span className="field-label">New walls are</span>
            <div className="segmented" role="radiogroup" aria-label="New wall type">
              {KINDS.map((k) => (
                <button key={k.value} role="radio" aria-checked={drawKind === k.value} className={drawKind === k.value ? 'on' : ''} onClick={() => setDrawKind(k.value)}>
                  {k.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
      <OpeningsPalette />
      <NotesPanel />
      {survey && <UnderlayPanel />}
    </aside>
  );
}
