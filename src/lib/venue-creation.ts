const RESERVED = new Set(['admin','api','auth','contact','dashboard','faq','gestao-de-mesas','index','lovable','pricing','privacy','r','refund','reset-password','terms']);
export function venueSlug(name: string) {
 const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 return !slug ? 'espaco' : RESERVED.has(slug) ? `${slug}-espaco` : slug;
}
export function creationStep(name: string, address: string): 0 | 1 | null {
 if (!name.trim()) return 0;
 if (!address.trim()) return 1;
 return null;
}
