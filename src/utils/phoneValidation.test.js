import { describe, it, expect } from 'vitest';
import { sanitizeMobileInput, validateIndianMobile, isValidIndianMobile } from './phoneValidation';

describe('phoneValidation', () => {
  it('sanitizes non-digits and caps at 10 digits', () => {
    expect(sanitizeMobileInput('+91 98112-23344')).toBe('9198112233');
    expect(sanitizeMobileInput('98abc1122334499')).toBe('9811223344');
  });

  it('accepts valid 10-digit Indian mobile numbers starting with 6-9', () => {
    expect(isValidIndianMobile('9811223344', { required: true })).toBe(true);
    expect(isValidIndianMobile('6789012345', { required: true })).toBe(true);
  });

  it('rejects invalid prefixes, lengths, and known dummy sequences', () => {
    expect(validateIndianMobile('5811223344')).toContain('must start with 6, 7, 8, or 9');
    expect(validateIndianMobile('98112233')).toContain('exactly 10 numeric digits');
    expect(validateIndianMobile('9876543210')).toContain('genuine');
    expect(validateIndianMobile('9999999999')).toContain('genuine');
  });
});
