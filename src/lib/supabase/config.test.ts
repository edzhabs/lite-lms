import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSupabaseConfig } from './config';

describe('Supabase client configuration', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('reads the public settings without surrounding whitespace', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321 ');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', ' example ');

    expect(getSupabaseConfig()).toEqual({
      url: 'http://127.0.0.1:54321',
      publishableKey: 'example',
    });
  });

  it.each([
    [undefined, 'example'],
    ['http://127.0.0.1:54321', '   '],
  ])('rejects incomplete local settings', (url, key) => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', key);

    expect(getSupabaseConfig).toThrow('.env.local');
  });
});
