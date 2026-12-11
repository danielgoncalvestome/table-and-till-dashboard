import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

// Emails from the platform to a venue: activity the venue asked to hear about, support replies and service notices.
export interface VenueNotificationProps {
  lang?: 'pt' | 'en'
  subject?: string
  heading?: string
  intro?: string
  rows?: { label: string; value: string }[]
  body?: string
  cta?: { label: string; url: string }
  note?: string
}

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', color: '#202622' }
const container = { padding: '28px 24px', maxWidth: '560px' }
const brand = { color: '#18352B', fontSize: '22px', fontWeight: 700, margin: '0 0 18px' }
const h = { color: '#18352B', fontSize: '20px', lineHeight: '26px', margin: '0 0 10px' }
const lead = { fontSize: '14px', lineHeight: '21px', margin: '0 0 16px' }
const box = { backgroundColor: '#F6F3EC', borderRadius: '10px', padding: '12px 16px', margin: '0 0 16px' }
const row = { margin: '4px 0', fontSize: '14px', lineHeight: '20px' }
const text = { fontSize: '14px', lineHeight: '21px', margin: '0 0 16px', whiteSpace: 'pre-wrap' as const }
const button = { backgroundColor: '#18352B', color: '#ffffff', borderRadius: '10px', padding: '11px 18px', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }
const small = { color: '#6b716c', fontSize: '12px', lineHeight: '18px', margin: '20px 0 0' }

const VenueNotification = ({ lang = 'pt', heading = '', intro, rows, body, cta, note }: VenueNotificationProps) => (
  <Html lang={lang} dir="ltr"><Head /><Preview>{intro || heading}</Preview>
    <Body style={main}><Container style={container}>
      <Text style={brand}>Crumb.</Text>
      <Heading style={h}>{heading}</Heading>
      {intro ? <Text style={lead}>{intro}</Text> : null}
      {rows?.length ? <Section style={box}>{rows.map((r, i) => <Text key={i} style={row}><b>{r.label}:</b> {r.value}</Text>)}</Section> : null}
      {body ? <Text style={text}>{body}</Text> : null}
      {cta ? <Button href={cta.url} style={button}>{cta.label}</Button> : null}
      {note ? <Text style={small}>{note}</Text> : null}
    </Container></Body></Html>
)

const entry = (displayName: string, previewData: VenueNotificationProps) => ({
  component: VenueNotification, displayName,
  subject: (d: Record<string, any>) => String(d['subject'] ?? d['heading'] ?? 'Crumb'),
  previewData,
} satisfies TemplateEntry)

const open = { label: 'Abrir o painel', url: 'https://crumb.pt/dashboard' }
export const venueReservation = entry('Espaço: nova reserva', { subject: 'Pedido de reserva — Ana Silva', heading: 'Novo pedido de reserva', intro: 'Esta reserva aguarda a sua confirmação.', rows: [{ label: 'Nome', value: 'Ana Silva' }, { label: 'Quando', value: 'sábado, 14 de março, 20:30' }, { label: 'Pessoas', value: '4' }], cta: open })
export const venueOrder = entry('Espaço: novo pedido', { subject: 'Novo pedido take-away — Rui', heading: 'Novo pedido take-away', rows: [{ label: 'Nome', value: 'Rui' }, { label: 'Total', value: '18,50 €' }], body: '2× Bifana\n1× Sopa do dia', cta: open })
export const venueSupport = entry('Espaço: resposta do apoio', { subject: 'Nova resposta da equipa de apoio', heading: 'A equipa de apoio respondeu', intro: 'Tem uma nova mensagem na conversa de apoio.', cta: open })
export const venueNotice = entry('Espaço: aviso da administração', { subject: 'Manutenção programada', heading: 'Manutenção programada', body: 'Na próxima terça-feira, entre as 03:00 e as 04:00, o painel pode ficar indisponível durante alguns minutos.', cta: open })
export const venueTest = entry('Espaço: email de teste', { subject: 'Email de teste', heading: 'Está tudo pronto', intro: 'As notificações do espaço chegam a este endereço.', cta: open })
