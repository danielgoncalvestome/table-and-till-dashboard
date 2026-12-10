import * as React from 'react'
import { Body, Button, Column, Container, Head, Heading, Hr, Html, Img, Link, Preview, Row, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { EMAIL_DEFAULTS, type EmailKind } from '../email-design'
import { SITE_URL, sampleEmailView, type EmailIcon, type EmailView } from '../customer-email-view'
import bag from '@/assets/email/bag.png.asset.json'
import calendar from '@/assets/email/calendar.png.asset.json'
import calendarAdd from '@/assets/email/calendar-add.png.asset.json'
import calendarAddWhite from '@/assets/email/calendar-add-white.png.asset.json'
import check from '@/assets/email/check.png.asset.json'
import clock from '@/assets/email/clock.png.asset.json'
import directions from '@/assets/email/directions.png.asset.json'
import directionsWhite from '@/assets/email/directions-white.png.asset.json'
import edit from '@/assets/email/edit.png.asset.json'
import hash from '@/assets/email/hash.png.asset.json'
import menu from '@/assets/email/menu.png.asset.json'
import phone from '@/assets/email/phone.png.asset.json'
import pin from '@/assets/email/pin.png.asset.json'
import receipt from '@/assets/email/receipt.png.asset.json'
import user from '@/assets/email/user.png.asset.json'
import users from '@/assets/email/users.png.asset.json'

// Customer-facing emails, branded as the venue: no platform name anywhere.
// One layout for every kind; `view` (customer-email-view) decides what it shows.

const ICONS: Record<EmailIcon, { url: string }> = { bag, calendar, 'calendar-add': calendarAdd, check, clock, directions, edit, hash, menu, phone, pin, receipt, user, users }
const icon = (name: EmailIcon) => `${SITE_URL}${ICONS[name].url}`
/** The main button sits on the venue's colour, so its icon follows the label colour. */
const primaryIcon = (name: 'calendar-add' | 'directions', light: boolean) =>
  `${SITE_URL}${(light ? (name === 'directions' ? directionsWhite : calendarAddWhite) : ICONS[name]).url}`

const Email = ({ view }: { view?: EmailView }) => {
  if (!view) return null
  const s = view.style
  const pairs: EmailView['actions'][] = []
  for (let i = 0; i < view.actions.length; i += 2) pairs.push(view.actions.slice(i, i + 2))
  const ink = { color: s.text }
  return (
    <Html lang={view.lang} dir="ltr">
      <Head />
      <Preview>{view.preview}</Preview>
      <Body style={{ ...main, fontFamily: s.font }}>
        <Container style={container}>
          {view.event ? (
            <div itemScope itemType="http://schema.org/EventReservation">
              <meta itemProp="reservationNumber" content={view.event.reference} />
              <link itemProp="reservationStatus" href="http://schema.org/Confirmed" />
              <div itemProp="underName" itemScope itemType="http://schema.org/Person">
                <meta itemProp="name" content={view.event.guest} />
              </div>
              <div itemProp="reservationFor" itemScope itemType="http://schema.org/Event">
                <meta itemProp="name" content={view.event.title} />
                <meta itemProp="startDate" content={view.event.start} />
                <meta itemProp="endDate" content={view.event.end} />
                <div itemProp="location" itemScope itemType="http://schema.org/Place">
                  <meta itemProp="name" content={view.venue} />
                  <meta itemProp="address" content={view.event.address} />
                </div>
              </div>
            </div>
          ) : null}

          {view.coverUrl ? <Img src={view.coverUrl} alt="" width="440" height="150" style={cover} /> : null}

          <Section style={{ textAlign: 'center' as const }}>
            {view.logoUrl ? (
              <Img src={view.logoUrl} alt={view.venue} height="64" style={{ ...logo, ...(view.coverUrl ? { marginTop: '18px' } : {}) }} />
            ) : (
              <Text style={{ ...monogram, backgroundColor: s.accent, color: s.accentText, ...(view.coverUrl ? { marginTop: '18px' } : {}) }}>{view.venue.trim().charAt(0).toUpperCase()}</Text>
            )}
            <Text style={{ ...venueLabel, ...ink }}>{view.venue}</Text>
            <Text style={badge}>
              <Img src={icon('check')} alt="" width="13" height="13" style={badgeIcon} />
              {view.badge}
            </Text>
            <Heading style={{ ...h1, ...ink }}>{view.title}</Heading>
            <Text style={lead}>{view.intro}</Text>
          </Section>

          <Section style={{ ...card, backgroundColor: s.card }}>
            {view.rows.map((r, i) => (
              <Row key={r.label} style={i === 0 ? undefined : rowBorder}>
                <Column style={iconCell}>
                  <Img src={icon(r.icon)} alt="" width="16" height="16" style={{ display: 'block' }} />
                </Column>
                <Column style={labelCell}>{r.label}</Column>
                <Column style={{ ...valueCell, ...ink }}>{r.value}</Column>
              </Row>
            ))}
          </Section>

          {view.items?.length ? (
            <Section style={{ ...card, backgroundColor: s.card, marginTop: '10px' }}>
              {view.items.map((it, i) => (
                <Row key={i} style={i === 0 ? undefined : rowBorder}>
                  {it.image ? (
                    <Column style={thumbCell}>
                      <Img src={it.image} alt="" width="44" height="44" style={thumb} />
                    </Column>
                  ) : null}
                  <Column style={{ ...itemCell, ...ink }}>
                    {it.qty}× {it.name}
                    {it.note ? <span style={itemNote}><br />{it.note}</span> : null}
                  </Column>
                  <Column style={{ ...priceCell, ...ink }}>{it.price}</Column>
                </Row>
              ))}
              {view.total ? (
                <Row style={rowBorder}>
                  <Column style={{ ...itemCell, ...ink, fontWeight: 700 }}>{view.total.label}</Column>
                  <Column style={{ ...priceCell, ...ink, fontWeight: 700 }}>{view.total.value}</Column>
                </Row>
              ) : null}
            </Section>
          ) : null}

          {view.message
            ? view.message.split(/\n+/).filter(Boolean).map((line, i) => (
                <Text key={i} style={{ ...note, marginTop: i === 0 ? '16px' : '6px' }}>{line}</Text>
              ))
            : null}

          {view.primary ? (
            <Section style={{ textAlign: 'center' as const, margin: '22px 0 0' }}>
              <Button href={view.primary.href} style={{ ...primary, backgroundColor: s.accent, color: s.accentText }}>
                <Img src={primaryIcon(view.primary.icon, s.accentText === '#ffffff')} alt="" width="16" height="16" style={buttonIcon} />
                {view.primary.label}
              </Button>
              {view.primary.alts.length || view.primary.note ? (
                <Text style={alt}>
                  {view.primary.alts.map((a) => (
                    <React.Fragment key={a.label}>
                      <Link href={a.href} style={{ ...altLink, ...ink }}>{a.label}</Link>
                      {'  ·  '}
                    </React.Fragment>
                  ))}
                  {view.primary.note}
                </Text>
              ) : null}
            </Section>
          ) : null}

          {pairs.map((pair, i) => (
            <Row key={i} style={{ marginTop: i === 0 ? '14px' : '8px' }}>
              {pair.map((a, j) => (
                <Column key={a.label} style={{ width: '50%', padding: j === 0 ? '0 4px 0 0' : '0 0 0 4px' }}>
                  <Button href={a.href} style={{ ...secondary, backgroundColor: s.card, ...ink }}>
                    <Img src={icon(a.icon)} alt="" width="15" height="15" style={buttonIcon} />
                    {a.label}
                  </Button>
                </Column>
              ))}
              {pair.length === 1 ? <Column style={{ width: '50%' }} /> : null}
            </Row>
          ))}

          <Hr style={hr} />
          <Text style={footer}>
            {view.help}
            {view.phone ? (
              <>
                {' '}
                {view.lang === 'pt' ? 'ou ligue' : 'or call'}{' '}
                <Link href={`tel:${view.phone.replace(/[^+\d]/g, '')}`} style={{ ...footerLink, ...ink }}>{view.phone}</Link>
              </>
            ) : null}
            .
          </Text>
          <Text style={footerSmall}>{view.footer}</Text>
        </Container>
      </Body>
    </Html>
  )
}

const SAMPLE_VENUE = { name: 'Casa do Largo', slug: 'casa-do-largo', address: 'Largo do Carmo 12, 1200-092 Lisboa', phone: '+351 210 000 000', email: 'ola@casadolargo.pt', timezone: 'Europe/Lisbon' }
const entry = (kind: EmailKind, displayName: string) =>
  ({
    component: Email,
    subject: (d: Record<string, any>) => (d['view'] as EmailView | undefined)?.subject ?? displayName,
    displayName,
    previewData: { view: sampleEmailView(kind, EMAIL_DEFAULTS, SAMPLE_VENUE, 'pt', [], new Date('2026-12-09T12:00:00Z')) },
  }) satisfies TemplateEntry

export const reservationConfirmed = entry('reservation', 'Reserva confirmada (cliente)')
export const takeawayReceived = entry('takeaway_received', 'Pedido take-away recebido (cliente)')
export const takeawayReady = entry('takeaway_ready', 'Pedido take-away pronto (cliente)')
export const CustomerEmail = Email

const main = { backgroundColor: '#ffffff', margin: '0', padding: '0' }
const container = { maxWidth: '480px', margin: '0 auto', padding: '32px 20px 28px' }
const cover = { display: 'block', width: '100%', height: '150px', objectFit: 'cover' as const, borderRadius: '18px', margin: '0 0 0' }
const logo = { display: 'block', height: '64px', width: 'auto', maxWidth: '240px', margin: '0 auto', borderRadius: '8px', objectFit: 'contain' as const }
const monogram = { width: '56px', height: '56px', lineHeight: '56px', margin: '0 auto', borderRadius: '14px', fontSize: '24px', fontWeight: 600, textAlign: 'center' as const }
const venueLabel = { fontSize: '13px', fontWeight: 600, margin: '10px 0 22px' }
const badge = { display: 'inline-block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' as const, color: '#3a3a3c', backgroundColor: '#f0f0f2', borderRadius: '8px', padding: '5px 10px', margin: '0' }
const badgeIcon = { display: 'inline-block', verticalAlign: 'middle', margin: '-2px 6px 0 0' }
const h1 = { fontSize: '28px', lineHeight: '1.15', fontWeight: 700, letterSpacing: '-0.02em', margin: '14px 0 6px' }
const lead = { fontSize: '15px', lineHeight: '1.5', color: '#6e6e73', margin: '0 0 24px' }
const card = { border: '1px solid #ececef', borderRadius: '18px', padding: '4px 18px' }
const rowBorder = { borderTop: '1px solid #e3e3e7' }
const iconCell = { width: '26px', padding: '13px 0', verticalAlign: 'middle' as const }
const labelCell = { width: '30%', fontSize: '13px', color: '#86868b', padding: '13px 0', verticalAlign: 'middle' as const }
const valueCell = { fontSize: '15px', fontWeight: 600, padding: '13px 0', textAlign: 'right' as const }
const thumbCell = { width: '56px', padding: '10px 0', verticalAlign: 'middle' as const }
const thumb = { display: 'block', borderRadius: '10px', objectFit: 'cover' as const }
const itemCell = { fontSize: '14px', lineHeight: '1.4', fontWeight: 500, padding: '12px 0', verticalAlign: 'middle' as const }
const itemNote = { fontSize: '12px', fontWeight: 400, color: '#86868b' }
const priceCell = { width: '84px', fontSize: '14px', fontWeight: 500, padding: '12px 0', textAlign: 'right' as const, verticalAlign: 'middle' as const, whiteSpace: 'nowrap' as const }
const note = { fontSize: '14px', lineHeight: '1.5', color: '#3a3a3c', textAlign: 'center' as const, margin: '16px 8px 0' }
const buttonIcon = { display: 'inline-block', verticalAlign: 'middle', margin: '-3px 8px 0 0' }
const primary = { display: 'block', fontSize: '15px', fontWeight: 600, borderRadius: '12px', padding: '14px 20px', textAlign: 'center' as const, textDecoration: 'none' }
const alt = { fontSize: '12px', lineHeight: '1.6', color: '#86868b', margin: '10px 0 0' }
const altLink = { textDecoration: 'underline' }
const secondary = { display: 'block', border: '1px solid #ececef', fontSize: '14px', fontWeight: 500, borderRadius: '12px', padding: '12px 10px', textAlign: 'center' as const, textDecoration: 'none' }
const hr = { borderColor: '#ececef', margin: '26px 0 16px' }
const footer = { fontSize: '13px', lineHeight: '1.55', color: '#6e6e73', textAlign: 'center' as const, margin: '0' }
const footerLink = { textDecoration: 'underline' }
const footerSmall = { fontSize: '12px', color: '#a1a1a6', textAlign: 'center' as const, margin: '10px 0 0' }
