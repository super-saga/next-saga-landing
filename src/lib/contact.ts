// Contact field rules shared by the lead forms (browser) and their API routes.

const PHONE_CHARS = /^\+?[\d\s\-()]+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accepts 08xx, 628xx and +628xx styles, with spaces, dashes or parentheses. */
export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return PHONE_CHARS.test(value) && digits.length >= 9 && digits.length <= 15;
}

export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL.test(value);
}
