import { describe,expect,it } from 'vitest';
import { creationStep,venueSlug } from '@/lib/venue-creation';
describe('venue creation',()=>{
 it('requires a name',()=>expect(creationStep('  ','Rua 1')).toBe(0));
 it('requires an address',()=>expect(creationStep('Café','  ')).toBe(1));
 it('allows omitted optional fields',()=>expect(creationStep('Café','Rua 1')).toBeNull());
 it('generates the short menu address from the name',()=>expect(`https://crumb.pt/${venueSlug('Café do Largo')}`).toBe('https://crumb.pt/cafe-do-largo'));
 it('avoids existing application paths',()=>expect(venueSlug('Admin')).toBe('admin-espaco'));
});
