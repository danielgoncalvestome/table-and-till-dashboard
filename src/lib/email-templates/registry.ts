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
import { template as reservationConfirmed } from './reservation-confirmed'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'owner-contact-alert': contactAlert,
  'owner-subscription-alert': subscriptionAlert,
  'reservation-confirmed': reservationConfirmed,
  // Add templates here as they are created, e.g.:
  // 'welcome': welcomeTemplate,
}
