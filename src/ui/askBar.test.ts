import { describe, expect, it } from 'vitest';
import { askExtensionCommands, askFreeTextOffers, registerAskExtension } from './askBar';

describe('the Ask bar extension point', () => {
  it('adds commands and free-text offers, and lets go of them again', () => {
    expect(askFreeTextOffers('cosier living room')).toEqual([]);
    const off = registerAskExtension({
      id: 'test',
      commands: () => [{ id: 'cmd:test', label: 'Test action', keywords: [], run: () => {} }],
      freeText: (q) => (q.startsWith('cosy') ? null : { label: `Ask Claude: “${q}”`, run: () => {} }),
    });
    expect(askExtensionCommands().map((c) => c.id)).toContain('cmd:test');
    expect(askFreeTextOffers(' cosier living room ')[0].label).toBe('Ask Claude: “cosier living room”');
    expect(askFreeTextOffers('cosy')).toEqual([]);
    expect(askFreeTextOffers('   ')).toEqual([]);
    off();
    expect(askExtensionCommands().map((c) => c.id)).not.toContain('cmd:test');
  });

  it('registering the same id again replaces it', () => {
    const a = registerAskExtension({ id: 'same', freeText: () => ({ label: 'A', run: () => {} }) });
    registerAskExtension({ id: 'same', freeText: () => ({ label: 'B', run: () => {} }) });
    expect(askFreeTextOffers('x').map((o) => o.label)).toEqual(['B']);
    a(); // the first registration no longer owns the id
    expect(askFreeTextOffers('x').map((o) => o.label)).toEqual(['B']);
  });
});
