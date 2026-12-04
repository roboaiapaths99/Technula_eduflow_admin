/**
 * Shared Indian 10-digit mobile number sanitization and validation helpers.
 * Accepts digits 0-9 only, exact 10-digit length, starting with 6-9,
 * and rejects repetitive or known dummy/placeholder sequences.
 */

const KNOWN_FAKE_PHONES = new Set([
  '1234567890', '0123456789', '9876543210', '9876598765', '9999912345',
  '9123456780', '9898989898', '9090909090', '8080808080', '7070707070',
  '9123456789', '9876501234', '6000000000', '7000000000', '8000000000',
  '9000000000', '9999999999', '8888888888', '7777777777', '6666666666',
  '0000000000', '1111111111', '2222222222', '3333333333', '4444444444',
  '5555555555',
]);

/**
 * Strip all non-digit characters (alphabets, decimals, special characters)
 * and cap at 10 digits. Safe for both typing and pasting.
 */
export function sanitizeMobileInput(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\D/g, '').slice(0, 10);
}

/**
 * Validate a strict Indian 10-digit mobile number (0-9 only, starting 6-9).
 * Returns an error message string, or null if valid.
 */
export function validateIndianMobile(value, { required = false, label = 'Mobile Number' } = {}) {
  const raw = value === null || value === undefined ? '' : String(value).trim();
  if (!raw) {
    return required ? `${label} is required.` : null;
  }
  if (!/^\d{10}$/.test(raw)) {
    return `${label} must be exactly 10 numeric digits (0-9 only).`;
  }
  if (!/^[6-9]/.test(raw)) {
    return `${label} must start with 6, 7, 8, or 9.`;
  }
  if (/^(\d)\1{9}$/.test(raw) || KNOWN_FAKE_PHONES.has(raw) || new Set(raw).size < 3) {
    return `Please enter a genuine ${label} (dummy or repetitive numbers are not allowed).`;
  }
  return null;
}

export function isValidIndianMobile(value, options = {}) {
  return validateIndianMobile(value, options) === null;
}
