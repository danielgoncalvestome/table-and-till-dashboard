import { Armchair, Circle, Square, RectangleHorizontal, Plus, Copy, Trash2, RotateCw, Undo2, Redo2, Grid3x3, Save, X, MousePointer2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Colour } from "@/components/menu/EditorControls";
import { useI18n, useRoomPageCopy } from "@/lib/i18n";
import { ROOM_OBJECTS, TABLE_SHAPES, withSeats } from "@/lib/room-plan";
import type { RoomEditorState } from "./useRoomEditor";

const COPY = {
  pt: { title: "Editar sala", done: "Terminar edição", hint: "Arraste para mover. Use os cantos para redimensionar e o círculo para rodar. Shift seleciona várias mesas.", objects: "Adicionar objeto", noZone: "Escolha ou crie uma zona para adicionar objetos.", select: "Selecione uma mesa ou objeto na sala.", selected: "selecionados", width: "Largura", height: "Altura", rotation: "Rotação", colour: "Cor", text: "Texto", duplicate: "Duplicar", undo: "Desfazer", redo: "Refazer", grid: "Alinhar à grelha", unsaved: "Alterações por guardar", exit: "Guardar a sala antes de sair?", exitHint: "As alterações ainda não foram guardadas.", stay: "Continuar a editar", discard: "Sair sem guardar", saveExit: "Guardar e sair", remove: "Eliminar os elementos selecionados?", removeHint: "A eliminação só é aplicada ao guardar. Pode desfazer antes disso.", wall: "Parede", door: "Porta", window: "Janela", bar: "Balcão", pillar: "Pilar", plant: "Planta", area: "Área colorida", label: "Texto" },
  en: { title: "Edit room", done: "Finish editing", hint: "Drag to move. Use the corners to resize and the circle to rotate. Shift selects several tables.", objects: "Add object", noZone: "Select or create a zone to add objects.", select: "Select a table or object in the room.", selected: "selected", width: "Width", height: "Height", rotation: "Rotation", colour: "Colour", text: "Text", duplicate: "Duplicate", undo: "Undo", redo: "Redo", grid: "Snap to grid", unsaved: "Unsaved changes", exit: "Save the room before leaving?", exitHint: "Your changes have not been saved yet.", stay: "Keep editing", discard: "Leave without saving", saveExit: "Save and leave", remove: "Delete the selected items?", removeHint: "Deletion is applied when saving. You can undo it before that.", wall: "Wall", door: "Door", window: "Window", bar: "Counter", pillar: "Pillar", plant: "Plant", area: "Coloured area", label: "Text" },
} as const;
export function useRoomEditorCopy() { return COPY[useI18n().lang]; }

export function RoomEditorPanel({ editor: e, zones, zoneId, x, y, onAddZone, onDone }: { editor: RoomEditorState; zones: { id: string; name: string }[]; zoneId: string | null; x: number; y: number; onAddZone?: () => void; onDone: () => void }) {
  const c = useRoomPageCopy(), t = useRoomEditorCopy();
  const item = e.selected[0];
  const selectedZone = zoneId ?? zones[0]?.id ?? null;
  return <aside className="room-editor-panel" aria-label={t.title}>
    <header><strong>{t.title}</strong><Button size="icon" variant="ghost" aria-label={t.done} onClick={onDone}><X /></Button></header>
    <fieldset disabled={e.save.isPending} className="room-editor-body">
      <p className="text-xs text-muted-foreground">{t.hint}</p>
      <div className="grid grid-cols-3 gap-1">{TABLE_SHAPES.map((shape, i) => { const Icon = [Circle, Square, RectangleHorizontal][i] ?? Square; return <Button key={shape} variant="ghost" size="sm" className="!h-auto flex-col gap-1 !py-2" onClick={() => e.add("table", shape, "", shape === "rect" ? 140 : 80, 80, selectedZone, x, y)}><Icon className="h-4 w-4" />{c[shape]}</Button>; })}</div>
      <div className="flex gap-1">
        <Popover><PopoverTrigger asChild><Button variant="ghost" size="sm" disabled={!selectedZone}><Plus className="h-3.5 w-3.5" />{t.objects}</Button></PopoverTrigger><PopoverContent align="start" className="w-48 p-1">{ROOM_OBJECTS.map((o) => <Button key={o.type} variant="ghost" size="sm" className="w-full justify-start" onClick={() => e.add("decor", o.type, t[o.type], o.w, o.h, selectedZone, x, y)}>{t[o.type]}</Button>)}</PopoverContent></Popover>
        {onAddZone && <Button variant="ghost" size="sm" onClick={onAddZone}><Plus className="h-3.5 w-3.5" />{c.zone}</Button>}
      </div>
      {!selectedZone && <p className="text-xs text-muted-foreground">{t.noZone}</p>}
      <Select value="" onValueChange={(id) => e.setIds([id])}><SelectTrigger aria-label={c.search}><SelectValue placeholder={c.search} /></SelectTrigger><SelectContent>{e.items.map(i => <SelectItem key={i.id} value={i.id}>{i.kind === "table" ? `${c.editTable} ${i.label}` : i.label}</SelectItem>)}</SelectContent></Select>
      <div className="room-editor-history"><Button variant="ghost" size="icon" aria-label={t.undo} disabled={!e.past.length} onClick={e.undo}><Undo2 /></Button><Button variant="ghost" size="icon" aria-label={t.redo} disabled={!e.future.length} onClick={e.redo}><Redo2 /></Button><Button variant="ghost" size="icon" aria-label={t.grid} aria-pressed={e.snap} onClick={() => e.setSnap(!e.snap)}><Grid3x3 /></Button><span className="text-xs text-muted-foreground">{e.dirty ? t.unsaved : c.saved}</span></div>
      {!item ? <div className="room-editor-empty"><MousePointer2 className="h-5 w-5" /><p>{t.select}</p></div> : <>
        <div className="flex items-center gap-2 border-t pt-3"><Armchair className="h-4 w-4" /><strong className="text-xs">{e.selected.length === 1 ? item.label : `${e.selected.length} ${t.selected}`}</strong><Button variant="ghost" size="icon" className="ml-auto" aria-label={c.cancel} onClick={() => e.setIds([])}><X /></Button></div>
        {e.selected.length === 1 && <><Label className="space-y-1 text-xs">{item.kind === "table" ? c.label : t.text}<Input aria-label={item.kind === "table" ? c.label : t.text} value={item.label} onChange={(ev) => e.update({ label: ev.target.value })} /></Label>
          {item.kind === "table" && <>
            <Label className="space-y-1 text-xs">{c.shape}<Select value={item.type} onValueChange={(type) => e.update({ type })}><SelectTrigger aria-label={c.shape}><SelectValue /></SelectTrigger><SelectContent>{TABLE_SHAPES.map((s) => <SelectItem key={s} value={s}>{c[s]}</SelectItem>)}</SelectContent></Select></Label>
            <div className="grid grid-cols-3 gap-2">{(["min", "seats", "max"] as const).map((k) => <Label key={k} className="space-y-1 text-xs">{k === "seats" ? c.ideal : c[k]}<Input aria-label={k === "seats" ? c.ideal : c[k]} type="number" min={1} max={99} value={item[k]} onChange={(ev) => e.updateOne((i) => withSeats(i, k, Number(ev.target.value)))} /></Label>)}</div>
          </>}
        </>}
        <Label className="space-y-1 text-xs">{c.zone}<Select value={item.zoneId ?? "none"} onValueChange={(z) => e.update({ zoneId: z === "none" ? null : z })}><SelectTrigger aria-label={c.zone}><SelectValue /></SelectTrigger><SelectContent>{e.selected.every((i) => i.kind === "table") && <SelectItem value="none">{c.noZone}</SelectItem>}{zones.map((z) => <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>)}</SelectContent></Select></Label>
        <div className="grid grid-cols-2 gap-2">{(["x", "y", "w", "h"] as const).map((k) => <Label key={k} className="space-y-1 text-xs">{k === "w" ? t.width : k === "h" ? t.height : k.toUpperCase()}<Input aria-label={k === "w" ? t.width : k === "h" ? t.height : k.toUpperCase()} type="number" value={Math.round(item[k])} onChange={(ev) => e.update({ [k]: Math.max(k === "w" ? 20 : k === "h" ? 8 : -100000, Number(ev.target.value)) })} /></Label>)}</div>
        <Label className="space-y-1 text-xs">{t.rotation}<Input aria-label={t.rotation} type="number" min={0} max={360} value={Math.round(item.rotation)} onChange={(ev) => e.update({ rotation: Number(ev.target.value) % 360 })} /></Label>
        <Colour label={t.colour} value={item.color ?? "#8fa68e"} onChange={(color) => e.update({ color })} clear={() => e.update({ color: null })} />
        {e.selected.every((i) => i.kind === "table") && <div className="space-y-3">{(["online", "active"] as const).map((key) => <Label key={key} className="flex items-center justify-between text-xs">{c[key]}<Switch checked={item[key]} onCheckedChange={(v) => e.update({ [key]: v })} /></Label>)}</div>}
        <div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => e.update({ rotation: (item.rotation + 15) % 360 })}><RotateCw className="h-3 w-3" />{t.rotation}</Button><Button variant="ghost" size="sm" onClick={e.duplicate}><Copy className="h-3 w-3" />{t.duplicate}</Button><Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label={c.delete} className="text-destructive"><Trash2 /></Button></PopoverTrigger><PopoverContent className="w-64 space-y-2"><strong className="text-xs">{t.remove}</strong><p className="text-xs text-muted-foreground">{t.removeHint}</p><Button variant="ghost" size="sm" className="text-destructive" onClick={e.remove}>{c.delete}</Button></PopoverContent></Popover></div>
      </>}
    </fieldset>
    <footer><Button variant="ghost" size="sm" onClick={onDone}>{t.done}</Button><Button variant="ghost" size="sm" disabled={!e.dirty || e.save.isPending} onClick={() => e.save.mutate()}><Save className="h-3.5 w-3.5" />{e.save.isPending ? c.saving : c.save}</Button></footer>
  </aside>;
}

export function RoomEditorExit({ editor: e }: { editor: RoomEditorState }) {
  const t = useRoomEditorCopy();
  return <AlertDialog open={!!e.pendingExit} onOpenChange={(open) => !open && !e.save.isPending && e.cancelExit()}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t.exit}</AlertDialogTitle><AlertDialogDescription>{t.exitHint}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={e.save.isPending} onClick={e.cancelExit}>{t.stay}</AlertDialogCancel><Button variant="ghost" disabled={e.save.isPending} onClick={e.discardExit}>{t.discard}</Button><AlertDialogAction disabled={e.save.isPending} onClick={(ev) => { ev.preventDefault(); void e.saveExit(); }}>{t.saveExit}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}
