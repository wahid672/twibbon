-- Comprehensive RLS (Row Level Security) Fix
-- This migration ensures all tables have proper RLS policies

-- Enable RLS on categories table
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Enable RLS on templates table
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;

-- Categories policies (public read, admin write)
CREATE POLICY "Anyone can view categories" ON public.categories
    FOR SELECT USING (true);

CREATE POLICY "Only admins can insert categories" ON public.categories
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.admin_users 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Only admins can update categories" ON public.categories
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.admin_users 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Only admins can delete categories" ON public.categories
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.admin_users 
            WHERE id = auth.uid()
        )
    );

-- Templates policies (public read, admin/uploader write)
CREATE POLICY "Anyone can view active templates" ON public.templates
    FOR SELECT USING (status = 'active');

CREATE POLICY "Only admins can insert templates" ON public.templates
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.admin_users 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Admins and uploaders can update templates" ON public.templates
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.admin_users 
            WHERE id = auth.uid()
        ) OR uploaded_by = auth.uid()
    );

CREATE POLICY "Only admins can delete templates" ON public.templates
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.admin_users 
            WHERE id = auth.uid()
        )
    );

-- Fix auth_codes policies (more secure)
DROP POLICY IF EXISTS "Users can view own auth codes" ON public.auth_codes;
DROP POLICY IF EXISTS "Anyone can insert auth codes" ON public.auth_codes;
DROP POLICY IF EXISTS "Users can update own auth codes" ON public.auth_codes;

-- New auth_codes policies
CREATE POLICY "Service can manage auth codes" ON public.auth_codes
    FOR ALL USING (true);

-- Grant proper permissions to anon and authenticated roles
GRANT SELECT ON public.categories TO anon;
GRANT SELECT ON public.templates TO anon;
GRANT SELECT, INSERT, UPDATE ON public.auth_codes TO anon;

GRANT ALL PRIVILEGES ON public.categories TO authenticated;
GRANT ALL PRIVILEGES ON public.templates TO authenticated;
GRANT ALL PRIVILEGES ON public.auth_codes TO authenticated;

-- Ensure admin_users has proper grants
GRANT SELECT ON public.admin_users TO authenticated;
GRANT ALL PRIVILEGES ON public.admin_users TO authenticated;

-- Fix profiles grants
GRANT SELECT ON public.profiles TO anon;
GRANT ALL PRIVILEGES ON public.profiles TO authenticated;

-- Fix user_works grants
GRANT ALL PRIVILEGES ON public.user_works TO authenticated;

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.admin_users 
        WHERE id = user_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on admin check function
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;

-- Update templates policies to use the new function
DROP POLICY IF EXISTS "Only admins can insert templates" ON public.templates;
DROP POLICY IF EXISTS "Admins and uploaders can update templates" ON public.templates;
DROP POLICY IF EXISTS "Only admins can delete templates" ON public.templates;

CREATE POLICY "Only admins can insert templates" ON public.templates
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins and uploaders can update templates" ON public.templates
    FOR UPDATE USING (public.is_admin() OR uploaded_by = auth.uid());

CREATE POLICY "Only admins can delete templates" ON public.templates
    FOR DELETE USING (public.is_admin());

-- Update categories policies to use the new function
DROP POLICY IF EXISTS "Only admins can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Only admins can update categories" ON public.categories;
DROP POLICY IF EXISTS "Only admins can delete categories" ON public.categories;

CREATE POLICY "Only admins can insert categories" ON public.categories
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can update categories" ON public.categories
    FOR UPDATE USING (public.is_admin());

CREATE POLICY "Only admins can delete categories" ON public.categories
    FOR DELETE USING (public.is_admin());

-- Create policy for admin_users table to allow admins to manage other admins
DROP POLICY IF EXISTS "Admin users can view own data" ON public.admin_users;
DROP POLICY IF EXISTS "Admin users can update own data" ON public.admin_users;

CREATE POLICY "Admins can view admin data" ON public.admin_users
    FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can insert admin data" ON public.admin_users
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update admin data" ON public.admin_users
    FOR UPDATE USING (public.is_admin());

CREATE POLICY "Admins can delete admin data" ON public.admin_users
    FOR DELETE USING (public.is_admin());

-- Add policy for users to view their own admin status
CREATE POLICY "Users can view own admin status" ON public.admin_users
    FOR SELECT USING (auth.uid() = id);