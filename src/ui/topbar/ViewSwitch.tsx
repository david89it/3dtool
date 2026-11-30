import { useView, type ViewMode } from '../viewMode';
import { useStore } from '../../model/store';

/** Design (calm, the default) or Survey (estimates, "?" pins, the plan image and its controls). */
export function ViewSwitch() {
  const view = useView((s) => s.view);
  const choose = (v: ViewMode) => {
    useView.getState().setView(v);
    // The plan-image tools only exist in Survey.
    const s = useStore.getState();
    if (v === 'design' && (s.tool === 'calibrate' || s.tool === 'moveImage')) s.setTool('select');
  };
  return (
    <div className="segmented view-switch" role="radiogroup" aria-label="View" data-tour="view-switch">
      <button type="button" role="radio" aria-checked={view === 'design'} className={view === 'design' ? 'on' : ''} title="Design: a calm plan without the measuring detail" onClick={() => choose('design')}>
        Design
      </button>
      <button type="button" role="radio" aria-checked={view === 'survey'} className={view === 'survey' ? 'on' : ''} title="Survey: estimates, “measure me” pins, the plan image and its scale" onClick={() => choose('survey')}>
        Survey
      </button>
    </div>
  );
}
