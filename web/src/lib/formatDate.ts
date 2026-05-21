import { getLocale } from './ar.js';

/**
 * Intl locale: Arabic UI where applicable, always Western digits (0–9).
 * Use instead of bare `ar-SY`, which renders Eastern Arabic numerals (٢٠٢٦).
 */
export function getIntlLocale(): string {
  return getLocale() === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US';
}

function toDate(value: string | Date | number): Date {
  return typeof value === 'number' ? new Date(value) : typeof value === 'string' ? new Date(value) : value;
}

export function formatDateTime(
  value: string | Date | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' },
): string {
  return toDate(value).toLocaleString(getIntlLocale(), options);
}

export function formatDate(
  value: string | Date | number,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
): string {
  return toDate(value).toLocaleDateString(getIntlLocale(), options);
}

export function formatTime(
  value: string | Date | number,
  options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' },
): string {
  return toDate(value).toLocaleTimeString(getIntlLocale(), options);
}
