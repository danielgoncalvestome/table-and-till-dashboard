import type { ComponentType } from 'react'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
import { contactAlert, subscriptionAlert } from './owner-alerts'
import { reservationConfirmed, takeawayReady, takeawayReceived } from './customer-email'
import { venueNotice, venueOrder, venueReservation, venueSupport, venueTest } from './venue-notification'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'owner-contact-alert': contactAlert,
  'owner-subscription-alert': subscriptionAlert,
  'reservation-confirmed': reservationConfirmed,
  'takeaway-received': takeawayReceived,
  'takeaway-ready': takeawayReady,
  'venue-reservation': venueReservation,
  'venue-order': venueOrder,
  'venue-support': venueSupport,
  'venue-notice': venueNotice,
  'venue-test': venueTest,
  // Add templates here as they are created, e.g.:
  // 'welcome': welcomeTemplate,
}
