<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Preserve the imported Crumb architecture and security conventions documented in `.lovable/migrate-external-project/architecture.md`. Why: they define the app’s original permission, billing, booking, and rendering behavior.
- Reservation realtime uses private, data-free `booking:<slug>` broadcast doorbells and the shared `booking-realtime` invalidation hook; reads stay on existing RLS/RPC paths. Why: synchronize every view without exposing customer data or bypassing booking confirmation.
- Signed-in panel buttons are transparent at rest with a subtle neutral surface on hover/active/focus; permanent card surfaces belong on a wrapper, not the button. Why: preserve lightweight controls while providing interaction feedback.
- Support chat lives in `support_messages` (venue ↔ platform team): members write as the venue, only admins as support, read marks go through the `mark_support_read` RPC, and both sides refresh from data-free `support:<restaurant id>` / `support:admin` doorbells joined once per page. Why: same RLS and realtime model as bookings, with no customer text in broadcasts.
- Page-open animations: the root fades `document.body` on a screen change (opacity only, so fixed bars and overlays stay put), the panel animates its own content (`.page-fade` keyed by path, `.overview-main` on mount), and links preload on intent. Key these on the committed leaf match (`state.matches`), never `useLocation`, which changes before the new page renders. Why: every page opens animated without stalls or a frozen snapshot; do not use view transitions for this.
- The analytics PDF is drawn by `src/lib/analytics-report.ts` from a plain `Report` description (one per analytics tab); the route only assembles data. Why: the layout can be rendered and inspected outside the signed-in panel.
- RoomWidget and FloorPlan derive outstanding-order indicators through the shared orders query in res/data and the pure orders predicate. Why: every table canvas shares the dashboard cache and delivery invalidations without duplicate order state.
- Mount the single notification toaster in a hydrated body portal above Room Mode. Why: fullscreen and animated page stacking contexts must not hide incoming notifications.
- Notification settings share the event registry in notification-options and the RLS-backed query in notification-preferences; optional event/presentation flags live in venue_notification_preferences.options, with existing insight columns preserved. Why: settings cover every emitted event and feedback type without changing booking, read-mark or permission rules; disabling popups keeps notification history.
- The booking form is one accordion in BookingFirstStep, shared by the design preview and the public page: one step open at a time, a choice opens the next, the summary portals into the BookingAppearance header, and the public page submits straight from it through public_book. Why: preview and live stay aligned with a single booking submission path.
- The menu's floating booking button is the `booking_fab` entry in text_styles (menu-design helpers); on the public menu it opens the shared BookingFlow as a body-portal sheet (`overlay`), the same component the /reservar page renders. Why: one booking form and submission path, no schema change, and the menu keeps its scroll position.
- Floating menu buttons (`booking_fab`, `cart_fab`) keep icon, text, content mode, colours, font and preset position on their own text_styles entry (menu-design `fabSettings`/`fabSlots`/`fabStyle`); FabDock renders fixed top/bottom bars where buttons sharing a position sit side by side, and MenuFabInspector edits each one with no drag/resize. The cart entry only styles the existing ordering trigger. Why: one layout rule for editor and public menu, no overlap, no schema change.
- Dashboard menu widgets (dish grid, menu statistics) read the shared overview data plus `useDishRatings`, keep their maths in pure helpers (`menu-stats`, `dishOrderCounts`), and are registered as SectionIds in overview-layout, hidden by default. Why: saved layouts pick new widgets up through normalizeLayout, and figures stay testable outside the panel.

- Wrap dashboard and catalogue widgets in WidgetFit; render long lists through WidgetList with bounded arrow pages. Why: one live sizing boundary prevents clipped or scrolling widget content at every viewport without changing saved layouts or data.

- The guided menu editor selects Capa/Header/Products/Footer with a measured, pointer-transparent full-preview-width frame, never blur; stores geometry through menu-sections helpers, with only header/footer reordering. Why: minimal selection feedback without changing public layout or blocking clicks.

- Group menu inspectors by setting type and reuse TextControls for essential typography; case changes are CSS-only in text_styles. Why: consistent controls without rewriting venue content.

- Colour controls are a compact trigger (`text` variant: an “A” over a bar in the current colour) opening a popover with suggestions and always-visible native/HEX picking (no disclosure); suggestions come from one ColourSuggestions provider (colour-suggestions helper: design colours, then most used in the design and pick history, then defaults). Why: every control offers the same palette without filling the inspector.

- Menu page sections and cover fallback share background_color; ignore legacy section fills while retaining card/button fills and cover images. Why: the central colour controls both the menu and its web surround.

- MenuSectionElements uses the inspector surface token; desktop menu design permanently reserves balanced lateral columns and does not refit zoom on panel toggles; MenuVisualEditor shares selection with the right inspector. Why: the preview stays fixed when side windows appear or disappear.
- Menu palette presets share the floating elements window and reserved column, opened by the Models tool; preview cards use each existing template's background, font and text colour while individual colour controls stay right. Why: visually compare presets without changing their application rules.
- The left Elements add button opens an anchored popover below itself and calls the existing addBlock writer; do not switch the inspector to the catalog. Why: adding stays contextual without moving the preview or replacing right-hand adjustments.

- Customer emails (`reservation-confirmed`, `takeaway-received`, `takeaway-ready`) share one template drawn from a pure `EmailView` (customer-email-view) and the venue's `restaurants.email_design` (email-design sanitizer); they are branded as the venue (`fromName`, `replyTo`, no platform name) and use `calendar-links` for calendar/map data. Why: one tested layout for editor preview, test sends and real sends.
- Customer email sends are state-driven server functions (customer-emails.functions/.server) that read the stored row and address; every client path that may confirm a reservation or mark a take-away order ready calls customer-email-notify. Why: no caller chooses recipient or template, and idempotency keys per row keep repeated calls to one email.
- The Emails surface of Design previews the exact HTML through `previewCustomerEmail` in an iframe and keeps its draft in the shared design history; Settings toggles write the same `email_design`. Why: the preview cannot drift from what is sent.
- The product page's floating add button is the `add_fab` text_styles entry, rendered by FabDock inside DishDetail and edited by MenuFabInspector (`addFab` for on/price). Add and cart controls on the public menu follow `showsOrdering` (table link always, general link only with take-away on) via `useOrderingVisible` and `data-ordering` on `.public-menu`. Why: one floating-button model and one visibility rule for every add control.
- The product page's starting look is `DETAIL_DEFAULTS` in menu-sections, merged per setting under the venue's text_styles by `withDetailDefaults` in DishDetail and the Design detail surface. Why: every venue starts from the same setup without rewriting stored rows, and a venue's own choice always wins.

- Notification-center actions live after all notification groups; mute uses `venue_notification_preferences.options.mute_until` and shared notification-mute helpers in venue time, suppressing popups and order sound but not history or emails. Why: one persisted venue setting with existing settings permissions, without changing delivery/read rules.
- NotificationProvider alone publishes new-order popups; the Orders listener only refreshes and optionally beeps, respecting the shared mute deadline. Why: avoid duplicate notifications while preserving realtime updates.
