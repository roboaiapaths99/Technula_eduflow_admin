import { describe, it, expect } from 'vitest';
import { applySchoolTheme, resetSchoolTheme, getContrastTextColor } from './schoolTheme';

describe('schoolTheme', () => {
  it('computes accessible contrast text color', () => {
    expect(getContrastTextColor('#0f172a')).toBe('#ffffff');
    expect(getContrastTextColor('#f8fafc')).toBe('#0f172a');
  });

  it('applies and resets CSS custom properties on documentElement', () => {
    applySchoolTheme('#1e40af');
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('#1e40af');
    resetSchoolTheme();
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('#635bff');
  });
});
