import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChefHat, Globe, MapPin, Plus, Store } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Logo } from '@/components/site/SiteLayout';
import { DishDialog } from '@/components/dash/DishDialog';
import { ThemeToggle } from '@/lib/panel-theme';
import { LangSwitch, useI18n, useVenueCopy } from '@/lib/i18n';
import { slugify } from '@/lib/menu';
import { audit } from '@/lib/restaurant';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Category = Database['public']['Tables']['categories']['Row'];
export function NewVenueWizard() {
 const { t, lang } = useI18n(); const c = useVenueCopy(); const qc = useQueryClient(); const navigate = useNavigate();
 const [step, setStep] = useState(0); const [busy,setBusy] = useState(false); const [slugTouched,setSlugTouched] = useState(false);
 const [english,setEnglish] = useState(true); const [withMenu,setWithMenu] = useState(true); const [menuName,setMenuName] = useState('Menu');
 const [created,setCreated] = useState<{id:string;name:string} | null>(null); const [menuId,setMenuId] = useState<string | null>(null);
 const [cats,setCats] = useState<Category[]>([]); const [dishOpen,setDishOpen] = useState(false);
 const [f,setF] = useState({name:'',slug:'',description:'',address:'',postal_code:'',city:'',phone:'',email:'',website:'',instagram_url:'',google_reviews_url:'',opening_hours:''});
 const set = (k:keyof typeof f,v:string) => setF(p=>({...p,[k]:v,...(k==='name'&&!slugTouched?{slug:slugify(v)}:{})}));
 const steps = [{label:c.identity,icon:Store,title:c.stepName},{label:c.location,icon:MapPin,title:c.stepLocation},{label:c.connections,icon:Globe,title:c.stepConnections},{label:c.finish,icon:CheckCircle2,title:c.stepFinish}];
 const current = steps[step];
 const field = (key:keyof typeof f,label:string,type='text',autoComplete?:string) => <div className="space-y-2"><Label htmlFor={`venue-${key}`}>{label}</Label><Input id={`venue-${key}`} autoComplete={autoComplete} type={type} value={f[key]} onChange={e=>set(key,e.target.value)}/></div>;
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
 async function create(addDish=false) {
  if (busy || created) return;
  if (!f.name.trim() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) {setStep(0);toast.error(c.identityRequired);return;}
  setBusy(true);
  try {
   const {data:auth,error:authError}=await supabase.auth.getUser(); if(authError||!auth.user) throw new Error(c.error);
   const {data,error}=await supabase.from('restaurants').insert({...f,name:f.name.trim(),created_by:auth.user.id,languages:english?['pt','en']:['pt']}).select().single();
   if(error) { if(error.code==='23505'){setStep(0);throw new Error(c.slugTaken);} throw error; }
   setCreated({id:data.id,name:data.name}); localStorage.setItem('mt-current-restaurant',data.id);
   await audit('restaurant.create',data.id);
   await qc.invalidateQueries({queryKey:['admin-restaurants']});
   if(withMenu||addDish) {try {await ensureMenu(data.id);if(addDish)setDishOpen(true);} catch {toast.error(c.retryMenu);} }
  } catch(e) {toast.error(e instanceof Error?e.message:c.error);} finally {setBusy(false);}
 }
 async function quickMenu(dish:boolean) {
  if(!created||busy)return; setBusy(true);
  try {await ensureMenu(created.id); if(dish)setDishOpen(true);else toast.success(c.menuCreated);} catch {toast.error(c.error);} finally {setBusy(false);}
 }
 async function open(to:'/dashboard'|'/dashboard/menus') {
  if(created)localStorage.setItem('mt-current-restaurant',created.id);
  await qc.invalidateQueries({queryKey:['my-restaurants']}); await qc.invalidateQueries({queryKey:['admin-managed']}); await navigate({to});
 }
 function advance(e:React.FormEvent) {e.preventDefault();if(step===0 && (!f.name.trim()||!f.slug))return toast.error(c.identityRequired);if(step<3)setStep(s=>s+1);else void create();}
 return <div className="venue-onboarding min-h-screen bg-background">
  <header className="venue-onboarding-top"><Logo/><div className="flex items-center gap-2"><LangSwitch/><ThemeToggle/><Button asChild variant="ghost" size="icon" aria-label={c.back}><Link to="/admin" search={{s:'restaurants'}}><ArrowLeft/></Link></Button></div></header>
  <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-10 sm:py-12">
   {!created ? <>
    <nav aria-label={c.intro} className="venue-stepper">{steps.map((s,i)=><Button key={s.label} variant="ghost" disabled={i>step} aria-current={i===step?'step':undefined} onClick={()=>setStep(i)} className={`venue-step ${i===step?'is-current':''}`}><span className="venue-step-icon">{i<step?<Check/>:<s.icon/>}</span><span>{s.label}</span></Button>)}</nav>
    <form onSubmit={advance} className="venue-step-form" key={step}>
     <p className="mb-3 text-xs font-medium text-muted-foreground">{c.intro} · {step+1} / 4</p><h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{current?.title}</h1>
     <div className="venue-step-fields">
      {step===0 && <>
       <div className="space-y-2"><Label htmlFor="venue-name">{t('f.name')} *</Label><Input autoFocus required id="venue-name" value={f.name} onChange={e=>set('name',e.target.value)} className="venue-name-input"/></div>
       <div className="space-y-2"><Label htmlFor="venue-slug">{t('f.slug')} *</Label><div className="venue-slug"><span>crumb.pt/r/</span><input id="venue-slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={f.slug} onChange={e=>{setSlugTouched(true);set('slug',slugify(e.target.value));}}/></div></div>
       <div className="space-y-2"><Label htmlFor="venue-description">{t('f.description')}</Label><Textarea id="venue-description" value={f.description} onChange={e=>set('description',e.target.value)} rows={3}/></div>
       <div className="flex items-center justify-between gap-3 border-t pt-4"><Label htmlFor="venue-english">{t('f.languages')} · PT + EN</Label><Switch id="venue-english" checked={english} onCheckedChange={setEnglish}/></div>
      </>}
      {step===1 && <>{field('address',c.address,'text','street-address')}<div className="grid grid-cols-[1fr_1.6fr] gap-4">{field('postal_code',c.postal,'text','postal-code')}{field('city',c.city,'text','address-level2')}</div>{field('opening_hours',t('f.hours'))}</>}
      {step===2 && <><div className="grid gap-4 sm:grid-cols-2">{field('phone',t('f.phone'),'tel','tel')}{field('email',t('f.email'),'email','email')}</div>{field('website',t('f.website'),'url')}{field('instagram_url',t('f.instagram'),'url')}{field('google_reviews_url',t('f.reviews'),'url')}</>}
      {step===3 && <>
       <div className="venue-review"><Store className="size-7 text-primary"/><div><h2 className="text-xl font-semibold">{f.name}</h2><p className="text-sm text-muted-foreground">crumb.pt/r/{f.slug}</p></div><Button size="icon" variant="ghost" aria-label={c.identity} onClick={()=>setStep(0)}><ArrowLeft/></Button></div>
       <div className="border-y py-4"><div className="flex items-start gap-3"><MapPin className="mt-1 size-4 text-muted-foreground"/><div className="min-w-0 flex-1 text-sm"><p>{f.address||'—'}</p><p className="text-muted-foreground">{[f.postal_code,f.city].filter(Boolean).join(' · ')||'—'}</p></div><Button size="icon" variant="ghost" aria-label={c.location} onClick={()=>setStep(1)}><ArrowLeft/></Button></div></div>
       <div className="flex items-center justify-between gap-3"><Label htmlFor="venue-first-menu" className="flex items-center gap-2"><BookOpen className="size-4"/>{c.createMenu}</Label><Switch id="venue-first-menu" checked={withMenu} onCheckedChange={setWithMenu}/></div>
       {withMenu && <div className="space-y-2"><Label htmlFor="venue-menu-name">{c.menuName}</Label><Input id="venue-menu-name" required value={menuName} onChange={e=>setMenuName(e.target.value)}/></div>}
      </>}
     </div>
     <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5"><Button type="button" variant="ghost" disabled={step===0||busy} onClick={()=>setStep(s=>s-1)}><ArrowLeft/>{c.back}</Button><div className="flex flex-wrap gap-2">{step===3&&<Button type="button" variant="outline" disabled={busy} onClick={()=>create(true)}><ChefHat/>{c.createDish}</Button>}<Button type="submit" disabled={busy}>{busy?c.creating:step===3?c.create:c.next}{!busy&&<ArrowRight/>}</Button></div></footer>
    </form>
   </> : <div className="venue-created py-8">
    <CheckCircle2 className="mb-5 size-12 text-primary"/><p className="mb-2 text-sm text-muted-foreground">{c.ready}</p><h1 className="mb-2 text-4xl font-semibold">{created.name}</h1><p className="mb-8 text-sm text-muted-foreground">{[f.address,f.postal_code,f.city].filter(Boolean).join(' · ')}</p>
    <div className="grid gap-3 sm:grid-cols-2"><Button variant="outline" className="h-16 justify-start" disabled={busy||!!menuId&&!!cats.length} onClick={()=>quickMenu(false)}><BookOpen/>{menuId&&cats.length?c.createdMenu:c.createMenu}{menuId&&cats.length?<Check className="ml-auto"/>:<Plus className="ml-auto"/>}</Button><Button variant="outline" className="h-16 justify-start" disabled={busy} onClick={()=>quickMenu(true)}><ChefHat/>{c.createDish}<Plus className="ml-auto"/></Button></div>
    <div className="mt-8 flex flex-wrap gap-3"><Button disabled={busy} onClick={()=>open('/dashboard')}><ArrowRight/>{c.openPanel}</Button><Button variant="ghost" disabled={busy} onClick={()=>open('/dashboard/menus')}><BookOpen/>{c.openMenus}</Button></div>
   </div>}
  </main>
  {created&&cats[0]&&<DishDialog dish={null} cats={cats} restaurantId={created.id} defaultCategoryId={cats[0].id} open={dishOpen} onClose={()=>setDishOpen(false)} onSaved={()=>{setDishOpen(false);qc.invalidateQueries({queryKey:['catalog',created.id]});}}/>}
 </div>;
}
