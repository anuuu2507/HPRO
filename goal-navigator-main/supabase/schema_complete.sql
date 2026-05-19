-- GoalSet Enterprise Complete Schema
-- Run this ENTIRE file in the Supabase SQL Editor if you are starting fresh or fixing missing tables.
-- It contains both the original schema and the v2 enterprise extensions.

-- 1. Create custom types
DO $$ BEGIN CREATE TYPE user_role AS ENUM ('Employee', 'Manager', 'HR/Admin'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE goal_status AS ENUM ('Draft', 'Submitted', 'Rework', 'Approved', 'Locked'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE uom_type AS ENUM ('MIN', 'MAX', 'TIMELINE', 'ZERO'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE checkin_status AS ENUM ('Not Started', 'On Track', 'Completed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE quarter_type AS ENUM ('Q1', 'Q2', 'Q3', 'Q4'); EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. Departments Table
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  department_name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insert some default departments
INSERT INTO public.departments (department_name) VALUES 
('Engineering'), ('Sales'), ('Marketing'), ('Human Resources'), ('Operations')
ON CONFLICT (department_name) DO NOTHING;

-- 3. Users Table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role user_role DEFAULT 'Employee',
  department TEXT,
  designation TEXT,
  manager_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  phone TEXT,
  profile_image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Goals Table
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  thrust_area TEXT NOT NULL,
  category TEXT,
  title TEXT NOT NULL,
  description TEXT,
  uom uom_type DEFAULT 'MIN',
  target_value NUMERIC NOT NULL,
  weightage NUMERIC NOT NULL,
  priority TEXT DEFAULT 'Medium',
  start_date DATE,
  end_date DATE,
  progress_percentage NUMERIC DEFAULT 0,
  cycle_year TEXT NOT NULL,
  approval_status goal_status DEFAULT 'Draft',
  manager_feedback TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Goal Updates Table
CREATE TABLE IF NOT EXISTS public.goal_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID REFERENCES public.goals(id) ON DELETE CASCADE,
  quarter quarter_type NOT NULL,
  planned_target NUMERIC NOT NULL,
  actual_achievement NUMERIC,
  status checkin_status DEFAULT 'Not Started',
  update_message TEXT,
  progress_added NUMERIC DEFAULT 0,
  attachment_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(goal_id, quarter)
);

-- 6. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  read_status BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Set up Row Level Security (RLS)
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 8. Create Policies

-- Departments
DROP POLICY IF EXISTS "Departments are viewable by everyone" ON public.departments;
DROP POLICY IF EXISTS "Only HR/Admin can manage departments" ON public.departments;
CREATE POLICY "Departments are viewable by everyone" ON public.departments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Only HR/Admin can manage departments" ON public.departments FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);

-- Users
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Profiles are viewable by everyone" ON public.users FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can insert their own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Goals (Strict Hierarchy)
DROP POLICY IF EXISTS "Goals are viewable by owner and managers" ON public.goals;
DROP POLICY IF EXISTS "Users can insert own goals" ON public.goals;
DROP POLICY IF EXISTS "Users can update own goals" ON public.goals;
DROP POLICY IF EXISTS "Users can delete own goals" ON public.goals;
DROP POLICY IF EXISTS "Goals are viewable by owner, assigned manager, and admin" ON public.goals;
DROP POLICY IF EXISTS "Goals can be updated by owner, assigned manager, and admin" ON public.goals;

CREATE POLICY "Goals are viewable by owner, assigned manager, and admin" ON public.goals FOR SELECT USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM public.users WHERE id = public.goals.user_id AND manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);
CREATE POLICY "Users can insert own goals" ON public.goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Goals can be updated by owner, assigned manager, and admin" ON public.goals FOR UPDATE USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM public.users WHERE id = public.goals.user_id AND manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);
CREATE POLICY "Users can delete own goals" ON public.goals FOR DELETE USING (auth.uid() = user_id);

-- Goal Updates (Strict Hierarchy)
DROP POLICY IF EXISTS "Goal updates are viewable by owner and managers" ON public.goal_updates;
DROP POLICY IF EXISTS "Users can insert goal updates" ON public.goal_updates;
DROP POLICY IF EXISTS "Users can update goal updates" ON public.goal_updates;
DROP POLICY IF EXISTS "Goal updates viewable by owner, assigned manager, admin" ON public.goal_updates;
DROP POLICY IF EXISTS "Goal updates updatable by owner, assigned manager, admin" ON public.goal_updates;

CREATE POLICY "Goal updates viewable by owner, assigned manager, admin" ON public.goal_updates FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.goals g JOIN public.users u ON g.user_id = u.id WHERE g.id = goal_id AND u.manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);
CREATE POLICY "Users can insert goal updates" ON public.goal_updates FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);
CREATE POLICY "Goal updates updatable by owner, assigned manager, admin" ON public.goal_updates FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.goals g JOIN public.users u ON g.user_id = u.id WHERE g.id = goal_id AND u.manager_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'HR/Admin')
);

-- Notifications
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);


-- 9. Function to handle new user signup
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

-- Trigger to automatically create profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- 10. Supabase Realtime Setup
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.goal_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;


-- 11. Supabase Storage Setup (Buckets)
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('attachments', 'attachments', false) ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "Avatar images are publicly accessible." ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload an avatar." ON storage.objects;
CREATE POLICY "Avatar images are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Anyone can upload an avatar." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Attachments are viewable by authenticated users." ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload attachments." ON storage.objects;
CREATE POLICY "Attachments are viewable by authenticated users." ON storage.objects FOR SELECT USING (bucket_id = 'attachments' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can upload attachments." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'attachments' AND auth.role() = 'authenticated');
