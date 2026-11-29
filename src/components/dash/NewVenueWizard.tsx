import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Globe, MapPin, Store, ChevronDown, AlignLeft, Clock, Mail, Phone, Instagram, MapPinned, Hash, LogOut, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Logo } from '@/components/site/SiteLayout';
import { ThemeToggle } from '@/lib/panel-theme';
import { LangSwitch, useI18n, useVenueCopy } from '@/lib/i18n';
import { creationStep, venueSlug, isPostalCode, formatPostalCode, formatHoursLine, DEFAULT_VENUE_LANGUAGES } from '@/lib/venue-creation';
import { interpretVenueHours } from '@/lib/venue-hours.functions';
import { emptyWeek, entriesFromWeek, applyDaysToWeek } from '@/lib/venue-hours';
import { WeeklyHoursEditor } from '@/components/dash/WeeklyHoursEditor';
import { audit } from '@/lib/restaurant';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Category = Database['public']['Tables']['categories']['Row'];
const dayKeys = ['day.mon','day.tue','day.wed','day.thu','day.fri','day.sat','day.sun'] as const;
export function NewVenueWizard() {
 const { t, lang } = useI18n(); const c = useVenueCopy(); const qc = useQueryClient(); const navigate = useNavigate();
 const [step, setStep] = useState(0); const [busy,setBusy] = useState(false);
 const [menuName] = useState('Menu');
 const [created,setCreated] = useState<{id:string;name:string} | null>(null); const [menuId,setMenuId] = useState<string | null>(null);
 const [cats,setCats] = useState<Category[]>([]); const [creating,setCreating] = useState(false); const [leaving,setLeaving] = useState(false);
 const [f,setF] = useState({name:'',slug:'',description:'',address:'',postal_code:'',city:'',phone:'',email:'',website:'',instagram_url:'',google_reviews_url:'',opening_hours:''});
 const set = (k:keyof typeof f,v:string) => setF(p=>({...p,[k]:v,...(k==='name'?{slug:venueSlug(v)}:{})}));
 const [days,setDays] = useState<(typeof dayKeys)[number][]>([]); const [openFrom,setOpenFrom] = useState(''); const [openTo,setOpenTo] = useState('');
 const [week,setWeek] = useState(emptyWeek); const [weekOn,setWeekOn] = useState(false);
 const interpretHours = useServerFn(interpretVenueHours);
 const addHours = () => { const line = formatHoursLine(days.map(k=>t(k)),openFrom,openTo); if(!line) return; set('opening_hours', f.opening_hours ? `${f.opening_hours}\n${line}` : line); setWeek(w=>applyDaysToWeek(w, days.map(k=>dayKeys.indexOf(k)), openFrom, openTo)); setDays([]); setOpenFrom(''); setOpenTo(''); };
 const steps = [{label:c.identity,icon:Store,title:c.stepName},{label:c.location,icon:MapPin,title:c.stepLocation},{label:c.connections,icon:Globe,title:c.stepConnections},{label:c.finish,icon:CheckCircle2,title:c.stepFinish}];
 const icons: Partial<Record<keyof typeof f,LucideIcon>> = {name:Store,address:MapPin,postal_code:Hash,city:MapPinned,phone:Phone,email:Mail,website:Globe,instagram_url:Instagram,google_reviews_url:MapPinned,opening_hours:Clock};
 const field = (key:keyof typeof f,label:string,type='text',autoComplete?:string,extra:React.ComponentProps<typeof Input>={}) => {
  const Icon = icons[key] ?? Globe; const required = key==='name'||key==='address'||key==='postal_code'||key==='city';
  return <div className="venue-field"><Label htmlFor={`venue-${key}`}>{label}{required?' *':''}</Label><div className="venue-field-control"><Icon aria-hidden="true"/><Input autoFocus={key==='name'} required={required} id={`venue-${key}`} autoComplete={autoComplete} type={type} value={f[key]} onChange={e=>set(key,key==='postal_code'?formatPostalCode(e.target.value):e.target.value)} {...extra}/></div></div>;
 };
 const optional = (label:string,Icon:LucideIcon,children:React.ReactNode) => <details className="venue-optional"><summary><Icon aria-hidden="true"/><span>{label}</span><span className="venue-optional-label">{c.optional}</span><ChevronDown className="venue-chevron"/></summary><div className="venue-optional-content">{children}</div></details>;
 async function ensureMenu(venueId:string) {
  let id = menuId;
  if (!id) {
   const {data,error}=await supabase.from('menus').insert({restaurant_id:venueId,name:menuName.trim()||'Menu',name_i18n:{en:menuName.trim()||'Menu'}}).select().single();
   if(error) throw error; id=data.id; setMenuId(id);
  }
  if (!cats.length) {
   const {data,error}=await supabase.from('categories').insert({restaurant_id:venueId,menu_id:id,name:lang==='pt'?'Entradas':'Starters',name_i18n:{en:'Starters'}}).select().single();
   if(error) throw error; setCats([data]);
  }
 }
 async function create() {
  if (busy || created) return;
  const invalid = creationStep(f.name,f.address,f.postal_code,f.city);
  if (invalid !== null) {setStep(invalid);toast.error(invalid===0?c.identityRequired:c.addressRequired);return;}
  setBusy(true); setCreating(true); const startedAt = Date.now();
  try {
   const {data:auth,error:authError}=await supabase.auth.getUser(); if(authError||!auth.user) throw new Error(c.error);
   const base = venueSlug(f.name);
   let result = await supabase.from('restaurants').insert({...f,name:f.name.trim(),address:f.address.trim(),slug:base,created_by:auth.user.id,languages:DEFAULT_VENUE_LANGUAGES}).select().single();
   if (result.error?.code==='23505') {
    const uniqueSlug = `${base}-${crypto.randomUUID().slice(0,8)}`;
    result = await supabase.from('restaurants').insert({...f,name:f.name.trim(),address:f.address.trim(),slug:uniqueSlug,created_by:auth.user.id,languages:DEFAULT_VENUE_LANGUAGES}).select().single();
   }
   if(result.error) throw result.error;
   const data=result.data; if(!data) throw new Error(c.error);
   set('slug',data.slug);
   setCreated({id:data.id,name:data.name}); localStorage.setItem('mt-current-restaurant',data.id);
   await audit('restaurant.create',data.id);
   await qc.invalidateQueries({queryKey:['admin-restaurants']});
   const weekEntries = weekOn ? entriesFromWeek(week) : [];
   if (weekOn) { const {error:hErr} = await supabase.from('restaurants').update({hours:weekEntries.length?weekEntries:null,holiday_hours:week.holidays}).eq('id',data.id); if(hErr) toast.error(t('hours.failed')); }
   if (!weekEntries.length && f.opening_hours.trim()) { try { await interpretHours({ data: { venueId: data.id, text: f.opening_hours } }); } catch { toast.error(t('hours.failed')); } }
   try {await ensureMenu(data.id);} catch {toast.error(c.retryMenu);}
   await new Promise(r=>setTimeout(r, Math.max(0, 700-(Date.now()-startedAt))));
   setLeaving(true);
   await new Promise(r=>setTimeout(r, 300));
   await open('/dashboard');
  } catch(e) {toast.error(e instanceof Error?e.message:c.error); setCreating(false); setLeaving(false);} finally {setBusy(false);}
 }
 async function open(to:'/dashboard'|'/dashboard/menus') {
  if(created)localStorage.setItem('mt-current-restaurant',created.id);
  await qc.invalidateQueries({queryKey:['my-restaurants']}); await qc.invalidateQueries({queryKey:['admin-managed']}); await navigate({to});
 }
 async function signOut() {
  await qc.cancelQueries(); qc.clear();
  await supabase.auth.signOut();
  await navigate({to:'/auth', replace:true});
 }
 function advance(e:React.FormEvent) {e.preventDefault();if(step===0&&!f.name.trim())return toast.error(c.identityRequired);if(step===1){if(!f.address.trim()||!f.postal_code.trim()||!f.city.trim())return toast.error(c.addressRequired);if(!isPostalCode(f.postal_code))return toast.error(c.postalInvalid);}if(step<3)setStep(s=>s+1);else void create();}
 return <div className="venue-onboarding min-h-screen bg-background">
  <header className="venue-onboarding-top"><Logo/><div className="flex items-center gap-2"><LangSwitch/><Button variant="outline" size="icon" type="button" onClick={signOut} aria-label={c.signOut} title={c.signOut} className="rounded-xl bg-card text-foreground/80"><LogOut className="h-4 w-4"/></Button><ThemeToggle/><Button asChild variant="ghost" size="icon" aria-label={c.back}><Link to="/admin" search={{s:'restaurants'}}><ArrowLeft/></Link></Button></div></header>
  <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-10 sm:py-12">
   <>
    <nav aria-label={c.intro} className="venue-stepper">{steps.map((s,i)=><Button key={s.label} variant="ghost" disabled={i>step} aria-current={i===step?'step':undefined} onClick={()=>setStep(i)} className={`venue-step ${i===step?'is-current':''}`}><span className="venue-step-icon">{i<step?<Check/>:<s.icon/>}</span><span>{s.label}</span></Button>)}</nav>
    <form onSubmit={advance} className="venue-step-form" key={step}>
     <p className="mb-3 text-xs font-medium text-muted-foreground">{c.intro} · {step+1} / 4</p>
     <div className="venue-step-fields">
      {step===0 && <>
       {field('name',t('f.name'))}
       {optional(t('f.description'),AlignLeft,<div className="venue-field"><Label htmlFor="venue-description">{t('f.description')}</Label><Textarea id="venue-description" value={f.description} onChange={e=>set('description',e.target.value)} rows={3}/></div>)}
      </>}
      {step===1 && <>{field('address',c.address,'text','street-address')}<div className="grid gap-4 sm:grid-cols-2">{field('postal_code',c.postal,'text','postal-code',{inputMode:'numeric',maxLength:8,placeholder:'1000-001'})}{field('city',c.city,'text','address-level2')}</div>{optional(t('f.hours'),Clock,<><div className="venue-day-chips" role="group" aria-label={t('hours.days')}>{dayKeys.map(k=><Button variant="outline" type="button" key={k} data-selection="filled" aria-pressed={days.includes(k)} onClick={()=>setDays(p=>p.includes(k)?p.filter(d=>d!==k):[...p,k])} className={`venue-day-chip ${days.includes(k)?'is-on':''}`}>{t(k)}</Button>)}</div><div className="venue-hours-times"><div className="venue-field"><Label htmlFor="venue-hours-from">{t('hours.from')}</Label><Input id="venue-hours-from" type="time" value={openFrom} onChange={e=>setOpenFrom(e.target.value)}/></div><div className="venue-field"><Label htmlFor="venue-hours-to">{t('hours.to')}</Label><Input id="venue-hours-to" type="time" value={openTo} onChange={e=>setOpenTo(e.target.value)}/></div></div><Button type="button" variant="outline" className="venue-action" disabled={!days.length||!openFrom||!openTo} onClick={addHours}><Clock/>{t('hours.add')}</Button>{field('opening_hours',t('f.hours'))}<WeeklyHoursEditor value={week} onChange={setWeek} open={weekOn} onOpenChange={setWeekOn}/></>)}</>}
      {step===2 && <>{optional(c.connections,Phone,<div className="grid gap-4 sm:grid-cols-2">{field('phone',t('f.phone'),'tel','tel')}{field('email',t('f.email'),'email','email')}</div>)}{optional(t('f.website'),Globe,field('website',t('f.website'),'url'))}{optional(t('f.instagram'),Instagram,field('instagram_url',t('f.instagram'),'url'))}{optional(t('f.reviews'),MapPinned,field('google_reviews_url',t('f.reviews'),'url'))}</>}
      {step===3 && <>
       <div className="venue-review"><Store className="size-7 text-primary"/><div><h2 className="text-xl font-semibold">{f.name}</h2><p className="text-sm text-muted-foreground">crumb.pt/{f.slug}</p></div><Button size="icon" variant="ghost" aria-label={c.identity} onClick={()=>setStep(0)}><ArrowLeft/></Button></div>
       <div className="border-y py-4"><div className="flex items-start gap-3"><MapPin className="mt-1 size-4 text-muted-foreground"/><div className="min-w-0 flex-1 text-sm"><p>{f.address||'—'}</p><p className="text-muted-foreground">{[f.postal_code,f.city].filter(Boolean).join(' · ')||'—'}</p></div><Button size="icon" variant="ghost" aria-label={c.location} onClick={()=>setStep(1)}><ArrowLeft/></Button></div></div>
      </>}
     </div>
     <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5"><Button type="button" variant="ghost" disabled={step===0||busy} onClick={()=>setStep(s=>s-1)}><ArrowLeft/>{c.back}</Button><div className="flex flex-wrap gap-2"><Button type="submit" data-button-fill={step < 3 ? "continue" : undefined} disabled={busy}>{busy?c.creating:step===3?c.create:c.next}{!busy&&<ArrowRight/>}</Button></div></footer>
    </form>
   </>
  </main>
  {creating && <div className={`venue-creating ${leaving?'is-leaving':''}`} role="status" aria-live="polite">
   <p className="venue-creating-name">{created?.name ?? f.name}</p>
   <span className="venue-creating-bar" aria-hidden="true"><span/></span>
  </div>}
 </div>;
}
