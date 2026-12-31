import {describe,expect,it} from 'vitest';
import {PLANS,hasPaidAccess,paymentEnvironment,withPrices,validPlanCents,planByPrice,shouldEnableOnlineBooking,planFeature,planWidget} from '@/lib/billing-rules';
describe('account subscription rules',()=>{
  const now=Date.parse('2026-11-10T17:00:00Z');
  it('keeps account access until the canceled paid period ends',()=>{
    expect(hasPaidAccess('canceled','2026-11-20T17:00:00Z',now)).toBe(true);
    expect(hasPaidAccess('canceled','2026-11-10T17:00:00Z',now)).toBe(false);
  });
  it('has the three agreed plans',()=>{
    expect(PLANS.map(p=>[p.priceId,p.cents])).toEqual([['menutap_monthly',900],['crumb_takeaway_monthly',1200],['menutap_reservas_monthly',1800]]);
    expect(PLANS.map(p=>p.takeaway)).toEqual([false,true,true]);
    expect(PLANS.map(p=>p.reservations)).toEqual([false,false,true]);
  });
  it('uses admin-set prices over defaults',()=>{
    expect(withPrices([{price_id:'menutap_reservas_monthly',cents:2490}]).map(p=>p.cents)).toEqual([900,1200,2490]);
    expect(validPlanCents(50)).toBe(false);
    expect(validPlanCents(1290)).toBe(true);
  });
  it('still names retired tiers for existing subscribers',()=>{
    expect(planByPrice('menutap_6_monthly')?.name).toBe('Pro');
  });
  it('switches online booking on only for an active reservations-plan subscription',()=>{
    expect(shouldEnableOnlineBooking('menutap_reservas_monthly','active')).toBe(true);
    expect(shouldEnableOnlineBooking('menutap_reservas_monthly','trialing')).toBe(true);
    expect(shouldEnableOnlineBooking('menutap_monthly','active')).toBe(false);
    expect(shouldEnableOnlineBooking('menutap_reservas_monthly','canceled')).toBe(false);
  });
  it('never treats missing or test payment configuration as live',()=>{
    expect(paymentEnvironment(undefined)).toBeNull();
    expect(paymentEnvironment('test_abc')).toBe('sandbox');
    expect(paymentEnvironment('live_abc')).toBe('live');
  });
});

describe("three-tier feature access", () => {
  it("Menu includes analytics and intelligence but no ordering or bookings", () => {
    expect(planFeature("menu", "analytics")).toBe(true);
    expect(planFeature("menu", "orders")).toBe(false);
    expect(planFeature("menu", "booking")).toBe(false);
  });
  it("Take Away includes pickup orders but not tables, bookings or team", () => {
    expect(planFeature("takeaway", "takeaway")).toBe(true);
    for (const feature of ["table", "reservations", "room_edit", "team"]) expect(planFeature("takeaway", feature)).toBe(false);
  });
  it("Restaurante includes every operational feature", () => {
    for (const feature of ["takeaway", "table", "reservations", "room_edit", "team"]) expect(planFeature("restaurant", feature)).toBe(true);
  });
  it("inactive access cannot open premium operations but can edit stored menus", () => {
    expect(planFeature(null, "orders")).toBe(false);
    expect(planFeature(null, "menus")).toBe(true);
  });
  it("widgets follow the same tier without changing saved geometry", () => {
    expect(planWidget("menu", "floor")).toBe(false);
    expect(planWidget("menu", "intelligence")).toBe(true);
    expect(planWidget("takeaway", "orders")).toBe(true);
    expect(planWidget("takeaway", "floor")).toBe(false);
    expect(planWidget("restaurant", "floor")).toBe(true);
  });
});
