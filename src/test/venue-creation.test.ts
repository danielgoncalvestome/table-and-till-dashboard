import { describe,expect,it } from 'vitest';
import { creationStep,venueSlug,isPostalCode,formatPostalCode,formatHoursLine,DEFAULT_VENUE_LANGUAGES } from '@/lib/venue-creation';
describe('venue creation',()=>{
 it('starts new venues in every menu language',()=>expect(DEFAULT_VENUE_LANGUAGES).toEqual(['pt','en','es','fr','de','it']));
 it('requires a name',()=>expect(creationStep('  ','Rua 1','1000-001','Lisboa')).toBe(0));
 it('requires an address',()=>expect(creationStep('Café','  ','1000-001','Lisboa')).toBe(1));
 it('requires a postal code',()=>expect(creationStep('Café','Rua 1',' ','Lisboa')).toBe(1));
 it('requires the XXXX-XXX postal code format',()=>{expect(creationStep('Café','Rua 1','1000001','Lisboa')).toBe(1);expect(creationStep('Café','Rua 1','1000-01','Lisboa')).toBe(1);expect(creationStep('Café','Rua 1','1000-001','Lisboa')).toBeNull();});
 it('accepts only four digits, a hyphen and three digits',()=>{expect(isPostalCode('1000-001')).toBe(true);expect(isPostalCode('100-0001')).toBe(false);expect(isPostalCode('1000-001A')).toBe(false);});
 it('types postal codes into XXXX-XXX as they are written',()=>{expect(formatPostalCode('1000001')).toBe('1000-001');expect(formatPostalCode('1000')).toBe('1000');expect(formatPostalCode('10 00-001')).toBe('1000-001');expect(formatPostalCode('10000012345')).toBe('1000-001');expect(formatPostalCode('abc')).toBe('');});
 it('requires a city',()=>expect(creationStep('Café','Rua 1','1000-001',' ')).toBe(1));
 it('allows omitted optional fields',()=>expect(creationStep('Café','Rua 1','1000-001','Lisboa')).toBeNull());
 it('generates the short menu address from the name',()=>expect(`https://crumb.pt/${venueSlug('Café do Largo')}`).toBe('https://crumb.pt/cafe-do-largo'));
 it('avoids reserved application paths',()=>expect(venueSlug('Admin')).toBe('admin-espaco'));
 it('builds an opening hours line from the quick picker',()=>{expect(formatHoursLine(['Seg','Ter'],'09:00','18:00')).toBe('Seg, Ter: 09:00–18:00');expect(formatHoursLine([],'09:00','18:00')).toBe('');expect(formatHoursLine(['Seg'],'','18:00')).toBe('');expect(formatHoursLine(['Seg'],'09:00','')).toBe('');});
});
