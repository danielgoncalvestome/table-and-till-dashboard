import { useState, type ReactNode } from 'react';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useMenuEditorCopy } from '@/lib/i18n';

export function MenuOptionalSection({ title, icon: Icon, filled = false, children }: { title: string; icon: LucideIcon; filled?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const c = useMenuEditorCopy();
  return <Collapsible open={open} onOpenChange={setOpen} className="menu-optional border-b last:border-b-0">
    <CollapsibleTrigger asChild><Button type="button" variant="ghost" className="h-auto min-h-12 w-full justify-start gap-3 px-0 py-3 text-left">
      <Icon className="size-4 text-muted-foreground" /><span className="min-w-0 flex-1 whitespace-normal text-sm">{title}</span>
      {filled ? <Check className="size-3.5 text-st-free" aria-label={c.content} /> : <span className="text-xs text-muted-foreground">{c.optional}</span>}
      <ChevronDown className={`size-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
    </Button></CollapsibleTrigger>
    <CollapsibleContent className="menu-optional-content"><div className="space-y-4 pb-5 pt-1">{children}</div></CollapsibleContent>
  </Collapsible>;
}