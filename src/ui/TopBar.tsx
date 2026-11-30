import { useShallow } from 'zustand/react/shallow';
import { countRender } from '../perf';
import { useStore } from '../model/store';
import { activeLevels, groupOf } from '../model/schemes';
import type { Project } from '../model/types';
import { FloorTabs } from './topbar/FloorTabs';
import { AskBar } from './topbar/AskBar';
import { UndoRedo } from './topbar/UndoRedo';
import { ShareMenu } from './topbar/ShareMenu';
import { AppMenu } from './topbar/AppMenu';

/** Everything the floor tabs show, as one string, so a drag that changes nothing there changes nothing here. */
function tabsSignature(p: Project): string {
  return activeLevels(p)
    .map((l) => `${l.id}|${l.name}|${groupOf(l)}|${l.scheme?.name ?? ''}`)
    .join('\n');
}

/** One slim row: the plan's name and floors, the Ask bar, undo and redo, Share and the Menu. */
export function TopBar() {
  countRender('TopBar');
  // The bar only changes when the plan's name or its floor tabs do, not on every drag; re-read the plan then.
  useStore(useShallow((s) => ({ name: s.project.name, tabs: tabsSignature(s.project) })));
  const project = useStore.getState().project;
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <span className="logo" aria-hidden />
          <span className="project-name" title={project.name}>
            {project.name}
          </span>
        </div>
        <FloorTabs project={project} />
      </div>
      <AskBar />
      <div className="topbar-right">
        <UndoRedo />
        <ShareMenu />
        <AppMenu />
      </div>
    </header>
  );
}
