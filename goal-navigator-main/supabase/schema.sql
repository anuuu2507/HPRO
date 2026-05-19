-- Create custom types
CREATE TYPE user_role AS ENUM ('Employee', 'Manager', 'HR/Admin');
CREATE TYPE goal_status AS ENUM ('Draft', 'Submitted', 'Rework', 'Approved', 'Locked');
CREATE TYPE uom_type AS ENUM ('MIN', 'MAX', 'TIMELINE', 'ZERO');
CREATE TYPE checkin_status AS ENUM ('Not Started', 'On Track', 'Completed');
CREATE TYPE quarter_type AS ENUM ('Q1', 'Q2', 'Q3', 'Q4');

-- Users table (extends auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role user_role DEFAULT 'Employee',
  department TEXT,
  profile_image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Goals table
CREATE TABLE public.goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  thrust_area TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  uom uom_type DEFAULT 'MIN',
  target_value NUMERIC NOT NULL,
  weightage NUMERIC NOT NULL,
  cycle_year TEXT NOT NULL,
  status goal_status DEFAULT 'Draft',
  manager_feedback TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Goal Updates table
CREATE TABLE public.goal_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID REFERENCES public.goals(id) ON DELETE CASCADE,
  quarter quarter_type NOT NULL,
  planned_target NUMERIC NOT NULL,
  actual_achievement NUMERIC,
  status checkin_status DEFAULT 'Not Started',
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(goal_id, quarter)
);

-- Notifications table
CREATE TABLE public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  read_status BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Set up Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policies

-- Users can view their own profile, managers can view their team, HR can view all.
-- For simplicity, allow all authenticated users to view profiles (needed for manager lookups, etc.)
CREATE POLICY "Profiles are viewable by everyone" ON public.users FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can insert their own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Goals: Employees see their own, Managers see all (or you could restrict to department), HR sees all.
CREATE POLICY "Goals are viewable by owner and managers" ON public.goals FOR SELECT USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('Manager', 'HR/Admin'))
);
CREATE POLICY "Users can insert own goals" ON public.goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own goals" ON public.goals FOR UPDATE USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('Manager', 'HR/Admin'))
);
CREATE POLICY "Users can delete own goals" ON public.goals FOR DELETE USING (auth.uid() = user_id);

-- Goal Updates: Follow goal visibility
CREATE POLICY "Goal updates are viewable by owner and managers" ON public.goal_updates FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('Manager', 'HR/Admin'))
);
CREATE POLICY "Users can insert goal updates" ON public.goal_updates FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('Manager', 'HR/Admin'))
);
CREATE POLICY "Users can update goal updates" ON public.goal_updates FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('Manager', 'HR/Admin'))
);

-- Notifications: Users only see their own
CREATE POLICY "Users view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'name', new.email),
    new.email,
    COALESCE((new.raw_user_meta_data->>'role')::user_role, 'Employee')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
