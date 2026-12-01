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

## Project rules
- Roles live in `user_roles`; the first signup becomes admin + super_admin. Other accounts get a role only from the `staff_access` email list (super-admin managed), applied by DB triggers once the email is confirmed; no role = no access. Data access is enforced by RLS helper functions, so pages query the browser client directly.
- Attendance-rate math lives in `src/lib/attendance.ts` (tested) so reports and dashboards stay consistent.
- Behaviour limits, deduction limits, week range and ranking live in `src/lib/behaviour.ts` (tested); leaderboards come from security-definer RPCs (`class_leaderboard`, `school_leaderboard`) that return marks minus `behaviour_deductions`, so totals stay consistent everywhere without broad table read access.
- Weekly and monthly award routes share `StudentAwardsPage`; calendar-month bounds and school-day maximums live in the tested behaviour helpers and reuse the same date-bounded leaderboard RPCs to preserve access rules and deduction totals.
- Public homepage data (school_settings, published site_slides, signed site-media URLs) is served only by the `getPublicSite` server function using the server client with explicit public columns; anon has no direct read on school_settings or site-media, so public pages never query them from the browser.
