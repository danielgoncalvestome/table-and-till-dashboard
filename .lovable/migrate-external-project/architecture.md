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

- Data access is client-side Supabase with RLS (is_member/is_owner helpers); public menu reads rely on anon SELECT policies gated by `published`. Why: one permission model for dashboard and public menus.
- Username identities use a unique normalized profiles field and synthetic auth emails; username login resolves the current email only server-side and returns a session only after password verification. Why: preserve username login after email association without exposing account emails.
- Account credentials are managed in a reusable dashboard settings form, separately from restaurant contact details; synthetic emails never reach the payment provider. Why: account identity and billing must not use placeholder contact addresses.
- Menu images go to the private `menu-images` bucket (public buckets are blocked) and are stored as 10-year signed URLs. Why: public menus need anonymous image access.
- UI strings live in src/lib/i18n.tsx (pt default, en); restaurant content translations live in `*_i18n` jsonb columns. Why: keep interface and menu translations separate.
- Payments use Paddle via the gateway utility in paddle.server.ts, overlay checkout with customData.userId, and a signature-verified public webhook; account_subscriptions stores environment-scoped billing and plans live in billing-rules PLANS. Why: Merchant of Record handles tax, and test payments must never grant live access.
- Public menu access is checked by restaurant_billing_access through RLS, while members retain draft and expired-menu read access. Why: enforce expiry without deleting restaurant content.
- No physical goods anywhere: plans differ by features and compatible-device allowance; never say devices are supplied, offered, shipped or sold. Why: Paddle rejects products that include physical goods.
- Admin-only privileged actions (trial end, owner account info) go through has_role-checked SECURITY DEFINER RPCs; alert rules live in src/lib/admin-alerts-rules.ts. Why: trial fields are trigger-protected and auth.users is not client-readable.
- Reservations: availability/booking runs only in SECURITY DEFINER RPCs (staff_book, public_book, move_reservation) that lock the restaurant row; the client never decides table conflicts. Why: prevent double bookings.
- Room editing uses the explicit room_edit permission for non-owners, enforced by database triggers and the room UI; owners and platform admins retain access. Why: operational reservations access must not allow structural room changes.
- Admin AI menu import runs in admin-only server functions (has_role check) that write via service role into the chosen restaurant. Why: admins are not restaurant members.
- Scope workspace styling to `html.panel`, including authentication and portals; public menu/booking use `public-menu`/`public-booking` shells and restaurant-derived semantic variables, and marketing uses `site-shell`. Why: consistent Apple-inspired controls without replacing restaurant-authored colours or typography.
- Use blur only on the fixed workspace toolbar and open dialog surfaces; scrolling cards and lists are opaque or alpha-colour surfaces, with transform/opacity-only motion. Why: limit scroll repaint cost and respect reduced-motion preferences.

- Workspace widgets and Dock operations are separate modules; quick actions open existing staff forms without navigating. Why: avoid duplicate navigation and keep operational state visible.
- Use react-grid-layout for desktop widget collision/compaction and validate every saved placement against a fixed screen grid; mobile uses a horizontal widget rail. Why: predictable resizing without page overflow or custom drag physics.
- Version restaurant-local workspace preferences when replacing an obsolete visual layout. Why: legacy saved widgets must not override the reference design.
- Admin venue register stores notes/review flags in an admin-only table; postal code/city belong to venue records. Why: operational observations must never leak into public menus.
- Admin register location edits use the has_role-checked admin_update_venue_location RPC; notes save on closing their popover. Why: admin edits need verified authority and must survive dismissal.
- Lifetime revenue is fetched from completed live provider subscription transactions, then allocated across account venues with deterministic cent remainders; unavailable or legacy-provider history is not estimated. Why: financial totals must reconcile with real payments.
- Venue creation uses one shared staged wizard for onboarding and the dedicated new-venue route, reusing the existing dish form. Why: new accounts and additional venues must follow identical validation and setup.

- Short public venue URLs and legacy /r URLs render the same public menu component with an explicit slug prop. Why: automatic name-based links must work without breaking existing table links.
- Menu editor/public share renderers, text_styles and MenuCanvas width fitting; react-rnd handles gestures. BookingAppearance shares one layout; booking-design filters allowed JSON fields. Why: previews match and legacy styles cannot override booking limits.
- Widget catalogue previews reuse live widgets; click/drop share minimum sizes and grid fitting, and `framed` controls the background. Why: previews and saved placements stay consistent.
- Reservation calendar previews are advisory; moves use the locked reschedule_reservation RPC to recheck conflicts and table capacity. Why: concurrent edits must not create double bookings.
- Weekly and holiday schedules use venue-hours helpers and stored JSON; free-text interpretation runs in an authenticated server function with RLS. Why: one schedule format and the existing access boundary.
- Imported code keeps local deps, generated clients, secrets, migrations and reserved slugs. Why: don't overwrite this project's connections.

- Use booking_rules and locked booking/review RPCs; explicit time-only mode bypasses tables in shared forms and RPCs. Why: no invented defaults, table limits in simple mode, or confirmation conflicts.
- Modifiers/combos: dishes.modifiers/combo jsonb via lib/modifiers sanitizers; templates in modifier_templates. Why: reuse dishes model.
