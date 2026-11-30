import { afterEach, describe, expect, it } from 'vitest';
import { askExtensionCommands, askFreeTextOffers } from '../ui/askBar';
import { useStore } from '../model/store';
import { registerAiAskBar } from './register';
import { visibleTabCount } from '../ui/topbar/floorTabFit';

describe('the AI entries in the Ask bar', () => {
  const off = registerAiAskBar();
  afterEach(() => useStore.setState({ adviceEnabled: false, adviceKeySaved: false, settingsOpen: false }));

  it('without a key they say "Connect Claude to use this" and open Settings', () => {
    const offer = askFreeTextOffers('paint the kitchen walls sage')[0];
    expect(offer.label).toBe('Ask Claude: “paint the kitchen walls sage”');
    expect(offer.detail).toBe('Connect Claude to use this');
    void offer.run();
    expect(useStore.getState().settingsOpen).toBe(true);
    const cmds = askExtensionCommands().filter((c) => c.id.startsWith('cmd:ai-'));
    expect(cmds.map((c) => c.label)).toEqual(['Furnish this room…', 'Use a photo for colours and finishes…']);
    expect(cmds.every((c) => c.detail === 'Connect Claude to use this')).toBe(true);
  });

  it('with a key the entries are live, and very short words are not offered', () => {
    useStore.setState({ adviceEnabled: true, adviceKeySaved: true });
    expect(askFreeTextOffers('paint the kitchen')[0].detail).not.toMatch(/Connect/);
    expect(askExtensionCommands().find((c) => c.id === 'cmd:ai-photo')!.detail).toBeUndefined();
    expect(askFreeTextOffers('ab')).toEqual([]);
    off();
    expect(askFreeTextOffers('paint the kitchen')).toEqual([]);
  });
});

describe('floor tabs that do not all fit', () => {
  it('shows everything when it fits', () => {
    expect(visibleTabCount([100, 100, 100], 400, 124)).toBe(3);
  });
  it('keeps room for the "More floors" button, and always shows at least one tab', () => {
    // Five tabs of 130 (650) do not fit in 600: 124 + 3 * 130 = 514 fits three, 644 would not, so two go to the menu.
    expect(visibleTabCount([130, 130, 130, 130, 130], 600, 124)).toBe(3);
    expect(visibleTabCount([300, 300], 200, 124)).toBe(1);
  });
  it('shows everything before the row has been laid out', () => {
    expect(visibleTabCount([100, 100], 0, 124)).toBe(2);
    expect(visibleTabCount([], 500, 124)).toBe(0);
  });
});
