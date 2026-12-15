const RESERVED = new Set(['admin','api','auth','contact','dashboard','faq','gestao-de-mesas','index','lovable','pricing','privacy','r','refund','reset-password','terms']);
export const DEFAULT_VENUE_LANGUAGES = ['pt', 'en', 'es', 'fr', 'de', 'it'];
export const POSTAL_CODE_PATTERN = /^\d{4}-\d{3}$/;
export function venueSlug(name: string) {
 const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 return !slug ? 'espaco' : RESERVED.has(slug) ? `${slug}-espaco` : slug;
}
export function isPostalCode(value: string) { return POSTAL_CODE_PATTERN.test(value.trim()); }
export function formatPostalCode(value: string) {
 const digits = value.replace(/\D/g, '').slice(0, 7);
 return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
}
export function formatHoursLine(dayLabels: string[], from: string, to: string) {
 const days = dayLabels.filter(d => d.trim());
 if (!days.length || !from.trim() || !to.trim()) return '';
 return `${days.join(', ')}: ${from.trim()}–${to.trim()}`;
}
export function creationStep(name: string, address: string, postalCode = '', city = ''): 0 | 1 | null {
 if (!name.trim()) return 0;
 if (!address.trim() || !postalCode.trim() || !city.trim() || !isPostalCode(postalCode)) return 1;
 return null;
}
