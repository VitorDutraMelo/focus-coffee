import { describe, expect, it } from 'vitest';
import storeSource from './store.ts?raw';

// store.ts talks to the native billing plugin, so its policy wiring is checked on the source.
describe('store policy wiring', () => {
  it('commercial builds acknowledge only purchases the server confirmed', () => {
    expect(storeSource).toMatch(/const ok = 'valid' in v \? v\.valid : policy === 'test';/);
    expect(storeSource).toMatch(/if \(!p\.acknowledged && ok\)/);
  });
  it('the policy comes from the distribution channel and reaches every grant', () => {
    expect(storeSource).toMatch(/policy = isCommercial\(d\.channel\) \? 'commercial' : 'test'/);
    expect(storeSource).toMatch(/buildEntitlements\([^\n]*, prev, policy\)/);
    expect(storeSource).toMatch(/mergePurchase\([^\n]*, policy\)/);
  });
  it('without the verification server a commercial build does not sell', () => {
    expect(storeSource).toMatch(/policy === 'commercial' && !serverReady \? 'unavailable' : 'ready'/);
  });
});
