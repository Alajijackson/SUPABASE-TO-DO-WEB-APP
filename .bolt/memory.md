# Project memory

## Product intent & audience

- To-Do List web app (Vite + React) for individual users managing personal lists and tasks.
- Auth: Supabase email/password — sign up, login, logout, with clear error messages (wrong password, existing account, empty fields).
- Unauthenticated users are redirected to login.
- Features: create/rename/delete lists (delete requires confirmation); per-list items can be added, edited, deleted, and toggled done/not done.
- Done items visually distinct (strikethrough, muted, sorted to bottom); each list shows a count of open items ("N open items" / "All done").
- Fully responsive mobile→desktop; self-explanatory UI with no instructions needed.

## Brand personality & voice

- Clean, simple, approachable; copy is plain and reassuring.
- Confirmations are explicit about consequences (e.g., "Delete … and all its items? This cannot be undone").

## Visual design & UX direction

- Minimal, uncluttered layout built with Tailwind utility classes; lucide-react icons for actions (pencil = rename/edit, trash = delete, circle = toggle done).
- Auth screen uses sign-up/login tabs.
- Add-item input at top of list detail; header carries logout.
- Distinct visual state for completed items: grey + strikethrough, pushed to list bottom.
- Delete actions (lists and items) always use a confirmation dialog.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind + lucide-react; `@/` path alias for imports (per `.bolt/prompt` — not restated here).
- Database: two Supabase tables — `lists` and `items` — all rows linked to `user_id`.
- Row Level Security enabled with user-scoped policies so each user only sees their own lists/items; policies verified against the live database.
- Item deletion also asks for confirmation (extended beyond the stated list-delete requirement).
- Build and typecheck pass; Supabase client library was already available, no extra packages installed.

## Open questions & assumptions

- Password minimum length assumed to be 6 characters (Supabase default).
- Item deletion confirmation was inferred; confirm the user wants it consistently for items too.
- No list ordering, due dates, sharing, or offline support requested yet.
- No custom branding/theme colors specified; current styling is neutral/minimal.