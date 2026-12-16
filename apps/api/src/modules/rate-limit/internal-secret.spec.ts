import { hasInternalSecret } from './internal-secret.js';

const SECRET = 'a'.repeat(32);

describe('hasInternalSecret', () => {
  it('accepts only the exact secret', () => {
    expect(hasInternalSecret(SECRET, SECRET)).toBe(true);
    expect(hasInternalSecret(`${SECRET}b`, SECRET)).toBe(false);
    expect(hasInternalSecret('', SECRET)).toBe(false);
    expect(hasInternalSecret(undefined, SECRET)).toBe(false);
    expect(hasInternalSecret([SECRET], SECRET)).toBe(false);
  });

  it('never matches when no secret is configured', () => {
    expect(hasInternalSecret('', undefined)).toBe(false);
    expect(hasInternalSecret('anything', '')).toBe(false);
  });
});
