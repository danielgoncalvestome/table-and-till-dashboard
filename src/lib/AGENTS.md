# Venue emails

- Venue emails use the Crumb-branded `venue-*` templates and state-driven functions in venue-emails.functions/.server; read the stored event, address and `venue_notification_preferences.options` via venue-email-options. Clients notify through venue-email-notify only after online booking, customer ordering or support reply. Why: recipients and content cannot be chosen by a public caller.
- Admin service notices use admin-checked `sendVenueNotice`, one send per venue, recorded in `venue_email_notices`, respecting venue choices. Why: authority, opt-outs and a durable history apply to every send.

- Owner contact/subscription templates fix their recipient with `to`; keep the contact handler and payment webhook aligned with it. Why: the template recipient overrides the caller and must not route owner alerts to an obsolete inbox.

# Daily dishes

- A daily dish is a `dishes` row with `category_id` NULL; the days it is on live in `daily_dish_days`, and "today" comes from `venueToday` (daily-dishes helpers) in the venue's timezone. The public menu and staff order dialog show today's dishes through the `__daily` stand-in category; `public_place_takeaway` accepts them only when active today. Why: one product editor and one dish table, with history kept per day and daily dishes absent from every category listing by default.
- The daily section's venue-chosen name is `text_styles["category:__daily"].text`, read with `dailyTitle` and written with `withDailyTitle`. Why: the public menu already resolves category titles from that entry, so no schema change and one name everywhere.

# Menu languages

- Public menus are offered in `MENU_LANGS` (pt + en, es, fr, de, it); `MenuLang` is for menu content, `Lang` (pt/en) stays the interface language and `uiLang` maps one to the other where a text only exists in pt/en. Why: content is translated for six languages without widening every interface dictionary.
- `translatePending` (menu-translate.functions) translates new or reworded venue texts as the signed-in team member, in bounded batches the client repeats through `translateMenu`; call `translateMenu` after any save of venue text. Why: RLS decides who may translate, and one request never runs long.
- Custom calendar events live in `calendar_events` (team-only RLS like reservations); form rules are in calendar-events helpers. Why: events never reach public pages and the rules stay testable.

# Quiet saving

- Save receipts are silent; retiredNotification removes obsolete save receipts and allergen-confirmation reminders from restored notification history too, preserving errors and operational events. Why: saving and allergen selection require no extra acknowledgement.
- Notification history uses retainedHistory for seven-day expiry and manual clearing, always preserving pinned entries; NotificationProvider persists the cleared flag so fallback alerts cannot repopulate a cleared history. Why: one retention rule for display and restoration.
- Only identified venue events pass persistentNotification into history and the notification center, including restored entries; action feedback stays on the transient toaster. Why: publication, copy confirmations and action errors must not clutter either list.

# Manual units

- Hand-recorded units live in `manual_unit_entries` and reach statistics as `OrderRow`s flagged `manual` (manual-units helpers): they add item units in Analytics and Menu Intelligence but never order counts, hours or revenue. Why: one path for item demand without faking orders.
