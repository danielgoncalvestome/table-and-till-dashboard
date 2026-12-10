import * as React from 'react'
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'
import { googleCalendarUrl, mapsUrl, outlookCalendarUrl } from '../calendar-links'

// Customer-facing confirmation, branded as the venue: no platform name anywhere.

interface Props {
  lang?: 'pt' | 'en'
  venueName?: string
  logoUrl?: string
  guestName?: string
  /** ISO instants */
  startsAt?: string
  endsAt?: string
  timezone?: string
  party?: number
  address?: string
  phone?: string
  venueEmail?: string
  reference?: string
  /** Venue's own words, shown under the details. */
  message?: string
  menuUrl?: string
  manageUrl?: string
}

const COPY = {
  pt: {
    preview: (v: string, when: string) => `Reserva confirmada em ${v} · ${when}`,
    badge: 'Reserva confirmada',
    title: (n?: string) => (n ? `Até breve, ${n}.` : 'Até breve.'),
    lead: (v: string) => `A sua mesa em ${v} está garantida.`,
    date: 'Data',
    time: 'Hora',
    party: 'Pessoas',
    where: 'Morada',
    ref: 'Referência',
    people: (n: number) => (n === 1 ? '1 pessoa' : `${n} pessoas`),
    calendar: 'Adicionar ao calendário',
    google: 'Google Agenda',
    outlook: 'Outlook',
    apple: 'Apple: abra o anexo deste email',
    directions: 'Como chegar',
    call: 'Ligar',
    menu: 'Ver o menu',
    manage: 'Alterar ou cancelar',
    help: 'Vai atrasar-se ou precisa de alterar algo? Responda a este email',
    orCall: 'ou ligue',
    event: (v: string) => `Reserva · ${v}`,
    mailSubject: (ref?: string) => `Alterar ou cancelar reserva${ref ? ` ${ref}` : ''}`,
  },
  en: {
    preview: (v: string, when: string) => `Booking confirmed at ${v} · ${when}`,
    badge: 'Booking confirmed',
    title: (n?: string) => (n ? `See you soon, ${n}.` : 'See you soon.'),
    lead: (v: string) => `Your table at ${v} is confirmed.`,
    date: 'Date',
    time: 'Time',
    party: 'Guests',
    where: 'Address',
    ref: 'Reference',
    people: (n: number) => (n === 1 ? '1 guest' : `${n} guests`),
    calendar: 'Add to calendar',
    google: 'Google Calendar',
    outlook: 'Outlook',
    apple: 'Apple: open the file attached to this email',
    directions: 'Directions',
    call: 'Call',
    menu: 'View the menu',
    manage: 'Change or cancel',
    help: 'Running late or need to change something? Reply to this email',
    orCall: 'or call',
    event: (v: string) => `Booking · ${v}`,
    mailSubject: (ref?: string) => `Change or cancel booking${ref ? ` ${ref}` : ''}`,
  },
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function formatWhen(iso: string | undefined, tz: string, lang: 'pt' | 'en') {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return { date: '', time: '', d: null }
  const locale = lang === 'pt' ? 'pt-PT' : 'en-GB'
  const date = cap(
    new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(d),
  )
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(d)
  return { date, time, d }
}

const Email = ({
  lang = 'pt',
  venueName = '',
  logoUrl,
  guestName,
  startsAt,
  endsAt,
  timezone = 'Europe/Lisbon',
  party,
  address,
  phone,
  venueEmail,
  reference,
  message,
  menuUrl,
  manageUrl,
}: Props) => {
  const c = COPY[lang] ?? COPY.pt
  const venue = venueName || (lang === 'pt' ? 'o nosso espaço' : 'our venue')
  const { date, time, d: start } = formatWhen(startsAt, timezone, lang)
  const endParsed = endsAt ? new Date(endsAt) : null
  const end =
    endParsed && !Number.isNaN(endParsed.getTime())
      ? endParsed
      : start
        ? new Date(start.getTime() + 90 * 60 * 1000)
        : null

  const event =
    start && end
      ? {
          uid: reference ?? 'reservation',
          title: c.event(venue),
          start,
          end,
          ...(address ? { location: `${venue}, ${address}` } : {}),
          ...(party ? { description: c.people(party) } : {}),
        }
      : null
  const manage =
    manageUrl ?? (venueEmail ? `mailto:${venueEmail}?subject=${encodeURIComponent(c.mailSubject(reference))}` : undefined)

  const actions: { label: string; href: string }[] = []
  if (address) actions.push({ label: c.directions, href: mapsUrl(`${venue}, ${address}`) })
  if (phone) actions.push({ label: c.call, href: `tel:${phone.replace(/\s+/g, '')}` })
  if (menuUrl) actions.push({ label: c.menu, href: menuUrl })
  if (manage) actions.push({ label: c.manage, href: manage })
  const pairs: { label: string; href: string }[][] = []
  for (let i = 0; i < actions.length; i += 2) pairs.push(actions.slice(i, i + 2))

  const rows: [string, string][] = []
  if (date) rows.push([c.date, date])
  if (time) rows.push([c.time, time])
  if (party) rows.push([c.party, c.people(party)])
  if (address) rows.push([c.where, address])
  if (reference) rows.push([c.ref, reference])

  return (
    <Html lang={lang} dir="ltr">
      <Head />
      <Preview>{c.preview(venue, [date, time].filter(Boolean).join(', '))}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Machine-readable reservation: lets mail apps show the event natively. */}
          {start ? (
            <div itemScope itemType="http://schema.org/EventReservation">
              <meta itemProp="reservationNumber" content={reference ?? 'reservation'} />
              <link itemProp="reservationStatus" href="http://schema.org/Confirmed" />
              <div itemProp="underName" itemScope itemType="http://schema.org/Person">
                <meta itemProp="name" content={guestName ?? ''} />
              </div>
              <div itemProp="reservationFor" itemScope itemType="http://schema.org/Event">
                <meta itemProp="name" content={c.event(venue)} />
                <meta itemProp="startDate" content={start.toISOString()} />
                {end ? <meta itemProp="endDate" content={end.toISOString()} /> : null}
                <div itemProp="location" itemScope itemType="http://schema.org/Place">
                  <meta itemProp="name" content={venue} />
                  <meta itemProp="address" content={address ?? ''} />
                </div>
              </div>
            </div>
          ) : null}

          <Section style={{ textAlign: 'center' as const }}>
            {logoUrl ? (
              <Img src={logoUrl} alt={venue} width="56" height="56" style={logo} />
            ) : (
              <Text style={monogram}>{venue.trim().charAt(0).toUpperCase()}</Text>
            )}
            <Text style={venueLabel}>{venue}</Text>
            <Text style={badge}>{c.badge}</Text>
            <Heading style={h1}>{c.title(guestName)}</Heading>
            <Text style={lead}>{c.lead(venue)}</Text>
          </Section>

          <Section style={card}>
            {rows.map(([label, value], i) => (
              <Row key={label} style={i === 0 ? row : rowBorder}>
                <Column style={labelCell}>{label}</Column>
                <Column style={valueCell}>{value}</Column>
              </Row>
            ))}
          </Section>

          {message ? <Text style={note}>{message}</Text> : null}

          {event ? (
            <Section style={{ textAlign: 'center' as const, margin: '22px 0 0' }}>
              <Button href={googleCalendarUrl(event)} style={primary}>
                {c.calendar}
              </Button>
              <Text style={alt}>
                <Link href={googleCalendarUrl(event)} style={altLink}>
                  {c.google}
                </Link>
                {'  ·  '}
                <Link href={outlookCalendarUrl(event)} style={altLink}>
                  {c.outlook}
                </Link>
                {'  ·  '}
                {c.apple}
              </Text>
            </Section>
          ) : null}

          {pairs.map((pair, i) => (
            <Row key={i} style={{ marginTop: i === 0 ? '14px' : '8px' }}>
              {pair.map((a, j) => (
                <Column key={a.label} style={{ width: '50%', padding: j === 0 ? '0 4px 0 0' : '0 0 0 4px' }}>
                  <Button href={a.href} style={secondary}>
                    {a.label}
                  </Button>
                </Column>
              ))}
              {pair.length === 1 ? <Column style={{ width: '50%' }} /> : null}
            </Row>
          ))}

          <Hr style={hr} />
          <Text style={footer}>
            {c.help}
            {phone ? (
              <>
                {' '}
                {c.orCall}{' '}
                <Link href={`tel:${phone.replace(/\s+/g, '')}`} style={footerLink}>
                  {phone}
                </Link>
              </>
            ) : null}
            .
          </Text>
          <Text style={footerSmall}>{[venue, address].filter(Boolean).join(' · ')}</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => {
    const lang: 'pt' | 'en' = d['lang'] === 'en' ? 'en' : 'pt'
    const { date, time } = formatWhen(d['startsAt'], d['timezone'] ?? 'Europe/Lisbon', lang)
    const when = [date, time].filter(Boolean).join(', ')
    const head = lang === 'pt' ? 'Reserva confirmada' : 'Booking confirmed'
    return [head, d['venueName'], when].filter(Boolean).join(' · ')
  },
  displayName: 'Reserva confirmada (cliente)',
  previewData: {
    venueName: 'Casa do Largo',
    guestName: 'Daniel',
    startsAt: '2026-12-12T20:30:00Z',
    endsAt: '2026-12-12T22:00:00Z',
    party: 4,
    address: 'Largo do Carmo 12, 1200-092 Lisboa',
    phone: '+351 210 000 000',
    venueEmail: 'ola@casadolargo.pt',
    reference: 'R-4821',
    message: 'Guardamos a mesa durante 15 minutos após a hora marcada.',
    menuUrl: 'https://crumb.pt/r/casa-do-largo',
  },
} satisfies TemplateEntry

const font =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const main = { backgroundColor: '#ffffff', fontFamily: font, margin: '0', padding: '0' }
const container = { maxWidth: '480px', margin: '0 auto', padding: '36px 20px 28px' }
const logo = { borderRadius: '14px', margin: '0 auto', objectFit: 'cover' as const }
const monogram = {
  width: '56px',
  height: '56px',
  lineHeight: '56px',
  margin: '0 auto',
  borderRadius: '14px',
  backgroundColor: '#111111',
  color: '#ffffff',
  fontSize: '24px',
  fontWeight: 600,
  textAlign: 'center' as const,
}
const venueLabel = { fontSize: '13px', fontWeight: 600, color: '#111111', margin: '10px 0 22px' }
const badge = {
  display: 'inline-block',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.06em',
  textTransform: 'uppercase' as const,
  color: '#1d7a46',
  backgroundColor: '#e8f5ed',
  borderRadius: '8px',
  padding: '5px 10px',
  margin: '0',
}
const h1 = { fontSize: '28px', lineHeight: '1.15', fontWeight: 700, letterSpacing: '-0.02em', color: '#111111', margin: '14px 0 6px' }
const lead = { fontSize: '15px', lineHeight: '1.5', color: '#6e6e73', margin: '0 0 24px' }
const card = { backgroundColor: '#f5f5f7', border: '1px solid #ececef', borderRadius: '18px', padding: '4px 18px' }
const row = { padding: '0' }
const rowBorder = { borderTop: '1px solid #e3e3e7' }
const labelCell = { width: '34%', fontSize: '13px', color: '#86868b', padding: '13px 0', verticalAlign: 'top' as const }
const valueCell = { fontSize: '15px', fontWeight: 600, color: '#111111', padding: '13px 0', textAlign: 'right' as const }
const note = { fontSize: '14px', lineHeight: '1.5', color: '#3a3a3c', textAlign: 'center' as const, margin: '16px 8px 0' }
const primary = {
  display: 'block',
  backgroundColor: '#111111',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 600,
  borderRadius: '12px',
  padding: '14px 20px',
  textAlign: 'center' as const,
  textDecoration: 'none',
}
const alt = { fontSize: '12px', lineHeight: '1.6', color: '#86868b', margin: '10px 0 0' }
const altLink = { color: '#111111', textDecoration: 'underline' }
const secondary = {
  display: 'block',
  backgroundColor: '#f5f5f7',
  border: '1px solid #ececef',
  color: '#111111',
  fontSize: '14px',
  fontWeight: 500,
  borderRadius: '12px',
  padding: '12px 10px',
  textAlign: 'center' as const,
  textDecoration: 'none',
}
const hr = { borderColor: '#ececef', margin: '26px 0 16px' }
const footer = { fontSize: '13px', lineHeight: '1.55', color: '#6e6e73', textAlign: 'center' as const, margin: '0' }
const footerLink = { color: '#111111', textDecoration: 'underline' }
const footerSmall = { fontSize: '12px', color: '#a1a1a6', textAlign: 'center' as const, margin: '10px 0 0' }
