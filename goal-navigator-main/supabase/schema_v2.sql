-- GoalSet Enterprise Schema Migration (v2)
-- Run this in the Supabase SQL Editor

-- 1. Departments Table
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  department_name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Departments are viewable by everyone" ON public.departments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Only HR/Admin can manage departments" ON public.departments FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);

-- Insert some default departments
INSERT INTO public.departments (department_name) VALUES 
('Engineering'), ('Sales'), ('Marketing'), ('Human Resources'), ('Operations')
ON CONFLICT (department_name) DO NOTHING;


-- 2. Users Table Updates
-- Rename name to full_name if it exists, otherwise just add the new columns
DO $$
BEGIN
  IF EXISTS(SELECT *
    FROM information_schema.columns
    WHERE table_name='users' and column_name='name')
  THEN
      ALTER TABLE public.users RENAME COLUMN name TO full_name;
  END IF;
END $$;

ALTER TABLE public.users 
  ADD COLUMN IF NOT EXISTS designation TEXT,
  ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS phone TEXT;

-- We need to update the trigger to use full_name instead of name
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, full_name, email, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.email),
    new.email,
    COALESCE((new.raw_user_meta_data->>'role')::user_role, 'Employee')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3. Goals Table Updates
ALTER TABLE public.goals
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS progress_percentage NUMERIC DEFAULT 0;

-- Rename status to approval_status safely
DO $$
BEGIN
  IF EXISTS(SELECT *
    FROM information_schema.columns
    WHERE table_name='goals' and column_name='status')
  THEN
      ALTER TABLE public.goals RENAME COLUMN status TO approval_status;
  END IF;
END $$;


-- 4. Goal Updates Table Updates
ALTER TABLE public.goal_updates
  ADD COLUMN IF NOT EXISTS update_message TEXT,
  ADD COLUMN IF NOT EXISTS progress_added NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- Migrate existing comment data to update_message
UPDATE public.goal_updates SET update_message = comment WHERE update_message IS NULL;


-- 5. Strict RLS Policies for Hierarchy

-- First, drop the old goals policies
DROP POLICY IF EXISTS "Goals are viewable by owner and managers" ON public.goals;
DROP POLICY IF EXISTS "Users can update own goals" ON public.goals;

-- Recreate them with strict hierarchy
-- An employee can see their own goals. A Manager can see goals of users who have manager_id = auth.uid(). HR/Admin can see all.
CREATE POLICY "Goals are viewable by owner, assigned manager, and admin" ON public.goals FOR SELECT USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM public.users WHERE id = public.goals.user_id AND manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);

CREATE POLICY "Goals can be updated by owner, assigned manager, and admin" ON public.goals FOR UPDATE USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM public.users WHERE id = public.goals.user_id AND manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);

-- Similar for Goal Updates
DROP POLICY IF EXISTS "Goal updates are viewable by owner and managers" ON public.goal_updates;
DROP POLICY IF EXISTS "Users can update goal updates" ON public.goal_updates;

CREATE POLICY "Goal updates viewable by owner, assigned manager, admin" ON public.goal_updates FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.goals g JOIN public.users u ON g.user_id = u.id WHERE g.id = goal_id AND u.manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);

CREATE POLICY "Goal updates updatable by owner, assigned manager, admin" ON public.goal_updates FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.goals g JOIN public.users u ON g.user_id = u.id WHERE g.id = goal_id AND u.manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);


-- 6. Supabase Realtime Setup
-- Add tables to the supabase_realtime publication
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.goal_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;


-- 7. Supabase Storage Setup
-- Note: In Supabase dashboard, you usually create buckets via the UI or using the storage API.
-- Here is the SQL equivalent for creating buckets if the `storage.buckets` table exists:

INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('attachments', 'attachments', false) ON CONFLICT DO NOTHING;

-- RLS for avatars
CREATE POLICY "Avatar images are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Anyone can upload an avatar." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars');

-- RLS for attachments (authenticated users only)
CREATE POLICY "Attachments are viewable by authenticated users." ON storage.objects FOR SELECT USING (bucket_id = 'attachments' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can upload attachments." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'attachments' AND auth.role() = 'authenticated');
