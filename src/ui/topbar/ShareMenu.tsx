import { useStore } from '../../model/store';
import { downloadDataUrl, safeFileName } from '../../model/persistence';
import { canvasApi } from '../../editor2d/canvasApi';
import { usePrint } from '../../print/state';
import { useLookbook } from '../../lookbook/state';
import { saveCopyToFile } from '../saveCopy';
import { useMarkup } from '../../editor2d/markup/state';
import { IconShare } from '../icons';
import { MenuItem, PopMenu } from './PopMenu';

function exportFloorPng() {
  const s = useStore.getState();
  const url = canvasApi.exportPng();
  const level = s.project.levels.find((l) => l.id === s.levelId);
  if (url) downloadDataUrl(url, `${safeFileName(s.project.name)}-${safeFileName(level?.name ?? 'plan')}.png`);
}

/** Share: the look-book, the engineer's print pack, a picture of the floor, or a copy of the plan. */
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
            title="A magazine-style PDF: a page per room with photos, finishes and furniture"
            onPick={() => {
              close();
              useLookbook.getState().setOpen(true);
            }}
          >
            Look-book (PDF)…
          </MenuItem>
          <MenuItem
            title="Make a picture of this floor with your drawings and comments, and a message, to give to Claude"
            onPick={() => {
              close();
              useMarkup.getState().setSendOpen(true);
            }}
          >
            Send markup to Claude…
          </MenuItem>
          <MenuItem
            onPick={() => {
              const m = useMarkup.getState();
              m.setShow(!m.show);
              close();
            }}
          >
            {useMarkup.getState().show ? 'Hide' : 'Show'} markup on the plan
          </MenuItem>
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
