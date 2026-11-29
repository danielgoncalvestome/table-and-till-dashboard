import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { normalizeHoursEntries, type HoursEntry } from '@/lib/venue-hours';

const SCHEMA = {
 type: 'object', additionalProperties: false, required: ['entries'],
 properties: { entries: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['days', 'open', 'close'], properties: {
  days: { type: 'array', items: { type: 'integer' } }, open: { type: 'string' }, close: { type: 'string' },
 } } } },
};
const PROMPT = `És um assistente que converte texto livre de horários de abertura de espaços em estrutura.
Dias: 1=segunda, 2=terça, 3=quarta, 4=quinta, 5=sexta, 6=sábado, 7=domingo.
Horas no formato HH:MM em 24 horas (ex.: 09:00, 18:30).
Regras:
- Uma entrada por grupo de dias com o mesmo horário (ex.: "Seg-Sex 9-18, Sáb 10-14" → duas entradas).
- Se um dia estiver fechado ou não tiver horário, não o incluas em nenhuma entrada.
- Se o texto não indicar nenhum horário, devolve "entries" vazio.
- Nunca inventes horários que não estejam no texto.`;

export const interpretVenueHours = createServerFn({ method: 'POST' })
 .middleware([requireSupabaseAuth])
 .inputValidator((d: { venueId: string; text: string }) => {
  if (!d || typeof d.venueId !== 'string' || typeof d.text !== 'string' || d.text.length > 4000) throw new Error('Horário inválido');
  return d;
 })
 .handler(async ({ data, context }) => {
  const text = data.text.trim();
  if (!text) return { entries: [] as HoursEntry[] };
  const { data: venue } = await context.supabase.from('restaurants').select('id').eq('id', data.venueId).maybeSingle();
  if (!venue) throw new Error('Sem acesso a este espaço');
  const { generateResponse, GatewayError } = await import('@lovable.dev/ai-gateway');
  let entries: HoursEntry[] = [];
  try {
   const res = await generateResponse({
    model: 'openai/gpt-6.1-sol',
    input: [{ role: 'user', content: `${PROMPT}\n\nTexto:\n${text}` }],
    text: { format: { type: 'json_schema', name: 'hours', schema: SCHEMA, strict: true } },
   });
   let out = '';
   for (const item of res.output ?? [])
    if (item.type === 'message') for (const c of item.content ?? []) if (c.type === 'output_text') out += c.text ?? '';
   entries = normalizeHoursEntries(JSON.parse(out));
  } catch (e) {
   console.error('hours interpret AI error', e);
   if (e instanceof GatewayError && e.code === 'payment_required') throw new Error('Sem créditos de IA disponíveis');
   if (e instanceof GatewayError && e.httpStatus === 429) throw new Error('Muitos pedidos, tenta daqui a pouco');
   throw new Error('A IA não conseguiu interpretar o horário.');
  }
  const { error } = await context.supabase.from('restaurants').update({ hours: entries }).eq('id', data.venueId);
  if (error) throw error;
  return { entries };
 });
