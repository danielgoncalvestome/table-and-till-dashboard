import { useRef } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FONTS } from "@/lib/menu";
import { useBookingVisualCopy, useVisualDesignCopy } from "@/lib/i18n";
import type { MenuDesign } from "@/lib/menu-design";

export function BookingDesignEditor({ f, onChange, onUpload, uploading, editing, children }: { f: MenuDesign; onChange: (f: MenuDesign) => void; onUpload: (f: File) => Promise<string>; uploading: boolean; editing: boolean; children: React.ReactNode }) {
  const c = useBookingVisualCopy(); const copy = useVisualDesignCopy(); const ref = useRef<HTMLInputElement>(null);
  return <div className={`booking-design-editor ${editing ? '' : 'preview-only'}`}>
    <div className="booking-design-stage"><div className="booking-design-document">{children}</div></div>
    {editing && <aside className="editor-inspector"><header className="border-b px-4 py-4"><h2 className="text-sm font-medium">{copy.booking}</h2></header><div className="editor-inspector-body">
      <label className="editor-field"><span>{copy.font}</span><Select value={f.font} onValueChange={font => onChange({ ...f, font })}><SelectTrigger aria-label={copy.font}><SelectValue /></SelectTrigger><SelectContent>{FONTS.map(font => <SelectItem key={font.id} value={font.id}><span style={{ fontFamily: font.css }}>{font.label}</span></SelectItem>)}</SelectContent></Select></label>
      <label className="editor-field"><span>{copy.colour}</span><div className="booking-background-control"><input type="color" aria-label={copy.colour} value={f.primary_color} onChange={(e) => onChange({ ...f, primary_color: e.target.value })} /><span className="text-xs text-muted-foreground">{f.primary_color}</span></div></label>
      <label className="editor-field"><span>{c.background}</span><div className="booking-background-control"><input type="color" aria-label={c.background} value={f.background_color} onChange={(e) => onChange({ ...f, background_color: e.target.value })} /><span className="text-xs text-muted-foreground">{f.background_color}</span></div></label>
      <div className="editor-field"><span>{c.backgroundImage}</span><div className="flex items-center gap-2"><Button variant="ghost" size="sm" disabled={uploading} onClick={() => ref.current?.click()}>{uploading ? <Loader2 className="animate-spin" /> : <Upload />}{c.replace}</Button>{f.booking_background_url && <Button variant="ghost" size="icon" aria-label={c.remove} onClick={() => onChange({ ...f, booking_background_url: '' })}><X /></Button>}</div><input ref={ref} type="file" accept="image/*" className="hidden" onChange={async e => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; const url = await onUpload(file); if (url) onChange({ ...f, booking_background_url: url }); }} /></div>
    </div></aside>}
  </div>;
}