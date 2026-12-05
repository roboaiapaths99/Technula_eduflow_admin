import { describe, it, expect, beforeEach } from 'vitest';
import { resolveAssetUrl, getUser, formatUserError } from './api';

describe('api helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('resolveAssetUrl preserves full http/https/data URLs', () => {
    expect(resolveAssetUrl('https://cdn.example.com/logo.png')).toBe('https://cdn.example.com/logo.png');
    expect(resolveAssetUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
  });

  it('resolveAssetUrl resolves /static/ paths without duplicating /api', () => {
    const resolved = resolveAssetUrl('/static/uploads/photo.jpg');
    expect(resolved.endsWith('/static/uploads/photo.jpg')).toBe(true);
    expect(resolved.includes('/api/static/')).toBe(false);
  });

  it('getUser recovers safely from corrupted localStorage JSON', () => {
    localStorage.setItem('technulaeduflow_user', '{invalid-json');
    expect(getUser()).toBeNull();
    expect(localStorage.getItem('technulaeduflow_user')).toBeNull();
  });

  it('formatUserError sanitizes database and network errors', () => {
    expect(formatUserError('sqlalchemy.exc.IntegrityError')).toContain('temporarily busy');
    expect(formatUserError('Failed to fetch')).toContain('Unable to reach the school server');
    expect(formatUserError('Session expired')).toContain('session has expired');
  });
});
