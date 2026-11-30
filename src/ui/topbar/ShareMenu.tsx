import { useStore } from '../../model/store';
import { downloadDataUrl, safeFileName } from '../../model/persistence';
import { canvasApi } from '../../editor2d/canvasApi';
import { usePrint } from '../../print/state';
import { saveCopyToFile } from '../saveCopy';
import { IconShare } from '../icons';
import { MenuItem, PopMenu } from './PopMenu';

function exportFloorPng() {
  const s = useStore.getState();
  const url = canvasApi.exportPng();
  const level = s.project.levels.find((l) => l.id === s.levelId);
  if (url) downloadDataUrl(url, `${safeFileName(s.project.name)}-${safeFileName(level?.name ?? 'plan')}.png`);
}

/** Share: the print pack and picture export for now; a look-book joins them later. */
export function ShareMenu() {
  return (
    <PopMenu
      trigger={
        <>
          <IconShare />
          <span className="btn-text">Share</span>
        </>
      }
      className="btn share-btn"
      triggerLabel="Share"
      menuLabel="Share"
      title="Share: print the pack, save a picture or a copy of the plan"
      testId="share-menu"
    >
      {(close) => (
        <>
          <MenuItem
            onPick={() => {
              close();
              usePrint.getState().setOpen(true);
            }}
          >
            Print or save as PDF…
          </MenuItem>
          <MenuItem
            onPick={() => {
              close();
              exportFloorPng();
            }}
          >
            Export this floor as a picture (PNG)
          </MenuItem>
          <MenuItem
            onPick={() => {
              close();
              void saveCopyToFile();
            }}
          >
            Save a copy to my computer
          </MenuItem>
        </>
      )}
    </PopMenu>
  );
}
