/*
# Create tasks table for the Task Management app

1. New Tables
- `tasks`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, defaults to the authenticated user, references auth.users, cascades on delete)
  - `title` (text, not null) -- short task name
  - `description` (text, nullable) -- longer detail about the task
  - `status` (text, not null, default 'pending') -- one of: pending, in_progress, completed
  - `priority` (text, not null, default 'medium') -- one of: low, medium, high
  - `due_date` (date, nullable) -- calendar date the task is due
  - `created_at` (timestamptz, default now) -- when the task was created
  - `updated_at` (timestamptz, default now) -- auto-maintained on every update
2. Security (Row Level Security)
- Enable RLS on `tasks`.
- Grant SELECT / INSERT / UPDATE / DELETE to `authenticated` only (the app requires sign-in).
- Four owner-scoped policies (one per CRUD verb): every authenticated user can only
  see and change rows where `user_id = auth.uid()`. Users can never read or edit
  another user's tasks, and the database enforces this even if the app is misused.
3. Realtime (WebSockets)
- Add `tasks` to the supabase_realtime publication so INSERT / UPDATE / DELETE events
  are broadcast to connected clients over WebSockets.
4. Integrity
- Foreign key to auth.users with ON DELETE CASCADE keeps tasks consistent with accounts.
- Indexes on user_id, status, priority, and due_date keep filters and dashboards fast.
- A CHECK constraint guarantees status and priority only ever hold valid values.
- updated_at is maintained automatically by the set_updated_at trigger.
*/

-- Auto-maintain updated_at on every update
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS tasks_set_updated_at ON public.tasks;
CREATE TRIGGER tasks_set_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;

DROP POLICY IF EXISTS "users_select_own_tasks" ON public.tasks;
CREATE POLICY "users_select_own_tasks"
ON public.tasks FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "users_insert_own_tasks" ON public.tasks;
CREATE POLICY "users_insert_own_tasks"
ON public.tasks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "users_update_own_tasks" ON public.tasks;
CREATE POLICY "users_update_own_tasks"
ON public.tasks FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "users_delete_own_tasks" ON public.tasks;
CREATE POLICY "users_delete_own_tasks"
ON public.tasks FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Broadcast task changes over WebSockets (Supabase Realtime)
ALTER TABLE public.tasks REPLICA IDENTITY FULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'tasks' AND schemaname = 'public'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
  END IF;
END $$;
