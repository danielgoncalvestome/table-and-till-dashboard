# Venue emails

- Venue emails use the Crumb-branded `venue-*` templates and state-driven functions in venue-emails.functions/.server; read the stored event, address and `venue_notification_preferences.options` via venue-email-options. Clients notify through venue-email-notify only after online booking, customer ordering or support reply. Why: recipients and content cannot be chosen by a public caller.
- Admin service notices use admin-checked `sendVenueNotice`, one send per venue, recorded in `venue_email_notices`, respecting venue choices. Why: authority, opt-outs and a durable history apply to every send.

- Owner contact/subscription templates fix their recipient with `to`; keep the contact handler and payment webhook aligned with it. Why: the template recipient overrides the caller and must not route owner alerts to an obsolete inbox.
