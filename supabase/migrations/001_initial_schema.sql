-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table (extends auth.users)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Create categories table
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for categories
CREATE INDEX idx_categories_slug ON public.categories(slug);

-- Create templates table
CREATE TABLE public.templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    category_id UUID REFERENCES public.categories(id),
    is_premium BOOLEAN DEFAULT FALSE,
    frame_data JSONB NOT NULL,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for templates
CREATE INDEX idx_templates_category ON public.templates(category_id);
CREATE INDEX idx_templates_premium ON public.templates(is_premium);
CREATE INDEX idx_templates_download_count ON public.templates(download_count DESC);

-- Create user_works table
CREATE TABLE public.user_works (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES public.templates(id),
    title VARCHAR(200),
    user_photo_url TEXT NOT NULL,
    result_image_url TEXT NOT NULL,
    editor_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for user_works
CREATE INDEX idx_user_works_user_id ON public.user_works(user_id);
CREATE INDEX idx_user_works_created_at ON public.user_works(created_at DESC);

-- Enable RLS on user_works
ALTER TABLE public.user_works ENABLE ROW LEVEL SECURITY;

-- Policies for user_works
CREATE POLICY "Users can view own works" ON public.user_works
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own works" ON public.user_works
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own works" ON public.user_works
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own works" ON public.user_works
    FOR DELETE USING (auth.uid() = user_id);

-- Grant permissions
GRANT SELECT ON public.profiles TO anon;
GRANT ALL PRIVILEGES ON public.profiles TO authenticated;

GRANT SELECT ON public.categories TO anon;
GRANT ALL PRIVILEGES ON public.categories TO authenticated;

GRANT SELECT ON public.templates TO anon;
GRANT ALL PRIVILEGES ON public.templates TO authenticated;

GRANT ALL PRIVILEGES ON public.user_works TO authenticated;

-- Insert initial categories
INSERT INTO public.categories (name, slug, description, icon) VALUES
('Event', 'event', 'Template untuk acara dan perayaan', '🎉'),
('Business', 'business', 'Template untuk keperluan bisnis dan profesional', '💼'),
('Personal', 'personal', 'Template untuk penggunaan pribadi', '👤'),
('Holiday', 'holiday', 'Template untuk hari raya dan liburan', '🎊');

-- Function to handle user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'avatar_url');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();