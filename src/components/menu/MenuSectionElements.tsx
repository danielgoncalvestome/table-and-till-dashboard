import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Type, ImageIcon, SquareMousePointer, Megaphone, Clock, Contact, SeparatorHorizontal, CalendarDays, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { useEditorGroupCopy, useMenuAreaCopy, useMenuBlockCopy, useProductDetailCopy, useVisualDesignCopy } from "@/lib/i18n";
import { areaItems, reorderAreaItems, type ListArea } from "@/lib/menu-sections";
import type { MenuDesign } from "@/lib/menu-design";
import type { TextStyle } from "@/lib/text-styles";
import { InspectorGroup } from "./EditorControls";

/** Left-hand structure list shares selection with the right-hand inspector. */
export function MenuSectionElements({ area, f, onChange, item, setItem, onAdd, elements }: { area: ListArea; elements?: readonly NonNullable<TextStyle["element"]>[]; f: MenuDesign; onChange: (f: MenuDesign) => void; item: string | null; setItem: (item: string | null) => void; onAdd: (element: NonNullable<TextStyle["element"]>) => void }) {
  const c = useMenuAreaCopy(), b = useMenuBlockCopy(), v = useVisualDesignCopy(), g = useEditorGroupCopy(), d = useProductDetailCopy();
  const styles = f.text_styles;
  const drag = useRef<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const items = areaItems(styles, area);
  const title = (key: string) => key in c ? c[key as keyof typeof c] : key in d ? d[key as keyof typeof d] : styles[key]?.text || (styles[key]?.element ? b[styles[key]!.element!] : v.text);
  const chooseItem = (key: string) => setItem(item === key ? null : key);
  const move = (source: string, target: string) => onChange({ ...f, text_styles: reorderAreaItems(styles, area, source, target) });
  /** Only elements the venue added can be deleted; the built-in ones are switched off in their settings. */
  const remove = (key: string) => { const next = { ...styles }; delete next[key]; if (item === key) setItem(null); onChange({ ...f, text_styles: next }); };
  return <div className="editor-elements-body">
      <InspectorGroup title={g.elements}>
      <div className="editor-area-list">{items.map((key, index) => <div key={key} className="editor-area-row" data-active={item === key} draggable onDragStart={() => { drag.current = key; }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (drag.current) move(drag.current, key); drag.current = null; }}>
        <Button variant="ghost" aria-pressed={item === key} onClick={() => chooseItem(key)}><GripVertical /><span>{title(key)}</span></Button>
        <Button variant="ghost" size="icon" disabled={index === 0} aria-label={`${c.up}: ${title(key)}`} onClick={() => { const target = items[index - 1]; if (target) move(key, target); }}><ArrowUp /></Button>
        <Button variant="ghost" size="icon" disabled={index === items.length - 1} aria-label={`${c.down}: ${title(key)}`} onClick={() => { const target = items[index + 1]; if (target) move(key, target); }}><ArrowDown /></Button>
        {key.startsWith("custom:") && <Button variant="ghost" size="icon" className="editor-area-remove" aria-label={`${c.remove}: ${title(key)}`} title={c.remove} onClick={() => remove(key)}><Trash2 /></Button>}
      </div>)}</div>
      <div className="editor-area-add"><Popover open={addOpen} onOpenChange={setAddOpen}>
        <PopoverTrigger asChild><Button variant="ghost"><Plus />{c.add}</Button></PopoverTrigger>
        <PopoverContent side="bottom" align="start" sideOffset={6} avoidCollisions={false} aria-label={c.add} className="editor-add-elements-window w-[230px] rounded-xl p-1">
          <div className="editor-add-elements-list">{([["text", Type], ["image", ImageIcon], ["button", SquareMousePointer], ["notice", Megaphone], ["hours", Clock], ["contacts", Contact], ["divider", SeparatorHorizontal], ["booking", CalendarDays]] as const).filter(([element]) => !elements || elements.includes(element)).map(([element, Icon]) => <Button key={element} variant="ghost" onClick={() => { setAddOpen(false); onAdd(element); }}><Icon /><span>{b[element]}</span><Plus size={12} /></Button>)}</div>
        </PopoverContent>
      </Popover></div>
      </InspectorGroup>
  </div>;
}
