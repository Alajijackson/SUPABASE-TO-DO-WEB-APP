/*
# Create lists and items tables (multi-user, owner-scoped)

1. Plain-English explanation
   This migration creates the two tables the To-Do app needs:
   - `lists`: a user's to-do lists (e.g. "Groceries", "Work").
   - `items`: the individual tasks inside each list.
   Each row belongs to the signed-in user, and each user can only see
   and change their own lists and items.

2. New Tables
   - `lists`
     - `id` (uuid, primary key, auto-generated)
     - `user_id` (uuid, not null, defaults to the authenticated user, links to auth users, cascades on delete)
     - `name` (text, not null) — the list's display name
     - `created_at` (timestamp with time zone, defaults to now)
   - `items`
     - `id` (uuid, primary key, auto-generated)
     - `list_id` (uuid, not null, links to `lists`, cascades on delete)
     - `user_id` (uuid, not null, defaults to the authenticated user, links to auth users, cascades on delete)
     - `title` (text, not null) — the task text
     - `is_done` (boolean, not null, default false)
     - `created_at` (timestamp with time zone, defaults to now)

3. Modified Tables
   - None.

4. Security
   - Row Level Security enabled on both tables.
   - Grants: SELECT, INSERT, UPDATE, DELETE to `authenticated` only
     (the app requires sign-in; `anon` gets nothing).
   - Policies (4 per table, one per verb, owner-scoped via auth.uid()):
     - SELECT/USING: user_id = auth.uid()
     - INSERT/WITH CHECK: user_id = auth.uid()
     - UPDATE: USING and WITH CHECK user_id = auth.uid()
     - DELETE: USING user_id = auth.uid()

5. Important notes
   - `user_id` defaults to `auth.uid()` so the frontend can insert
     without explicitly passing the owner.
   - Items cascade-delete when their list is deleted.
   - Items also carry their own `user_id` so policies are direct and
     cannot be bypassed through list manipulation.
   - Indexes on `lists(user_id)` and `items(list_id)` + `items(user_id)`
     for fast per-user queries.
*/

CREATE TABLE IF NOT EXISTS lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  is_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lists_user_id ON lists (user_id);
CREATE INDEX IF NOT EXISTS idx_items_list_id ON items (list_id);
CREATE INDEX IF NOT EXISTS idx_items_user_id ON items (user_id);

ALTER TABLE lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON lists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON items TO authenticated;

DROP POLICY IF EXISTS "select_own_lists" ON lists;
CREATE POLICY "select_own_lists" ON lists FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_lists" ON lists;
CREATE POLICY "insert_own_lists" ON lists FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_lists" ON lists;
CREATE POLICY "update_own_lists" ON lists FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_lists" ON lists;
CREATE POLICY "delete_own_lists" ON lists FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_items" ON items;
CREATE POLICY "select_own_items" ON items FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_items" ON items;
CREATE POLICY "insert_own_items" ON items FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_items" ON items;
CREATE POLICY "update_own_items" ON items FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_items" ON items;
CREATE POLICY "delete_own_items" ON items FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
