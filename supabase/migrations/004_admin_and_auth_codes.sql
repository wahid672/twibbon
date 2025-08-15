-- Migration untuk fitur upload template dan login dengan kode

-- Tabel untuk admin users
CREATE TABLE public.admin_users (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    role VARCHAR(50) DEFAULT 'admin',
    permissions JSONB DEFAULT '{"upload_template": true, "manage_users": true}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Policies untuk admin_users
CREATE POLICY "Admin users can view own data" ON public.admin_users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admin users can update own data" ON public.admin_users
    FOR UPDATE USING (auth.uid() = id);

-- Grants
GRANT SELECT ON public.admin_users TO authenticated;
GRANT ALL PRIVILEGES ON public.admin_users TO authenticated;

-- Tabel untuk auth codes (login dengan kode)
CREATE TABLE public.auth_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    code VARCHAR(10) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes untuk auth_codes
CREATE INDEX idx_auth_codes_email ON public.auth_codes(email);
CREATE INDEX idx_auth_codes_code ON public.auth_codes(code);
CREATE INDEX idx_auth_codes_expires_at ON public.auth_codes(expires_at);

-- Enable RLS
ALTER TABLE public.auth_codes ENABLE ROW LEVEL SECURITY;

-- Policies untuk auth_codes
CREATE POLICY "Users can view own auth codes" ON public.auth_codes
    FOR SELECT USING (email = auth.jwt() ->> 'email');

CREATE POLICY "Anyone can insert auth codes" ON public.auth_codes
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own auth codes" ON public.auth_codes
    FOR UPDATE USING (email = auth.jwt() ->> 'email');

-- Grants
GRANT SELECT, INSERT, UPDATE ON public.auth_codes TO anon;
GRANT ALL PRIVILEGES ON public.auth_codes TO authenticated;

-- Update templates table untuk mendukung upload oleh admin
ALTER TABLE public.templates ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES auth.users(id);
ALTER TABLE public.templates ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';

-- Index untuk uploaded_by
CREATE INDEX IF NOT EXISTS idx_templates_uploaded_by ON public.templates(uploaded_by);

-- Function untuk generate auth code
CREATE OR REPLACE FUNCTION generate_auth_code(user_email TEXT)
RETURNS TEXT AS $$
DECLARE
    auth_code TEXT;
BEGIN
    -- Generate 6 digit random code
    auth_code := LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
    
    -- Delete existing unused codes for this email
    DELETE FROM public.auth_codes 
    WHERE email = user_email AND used = FALSE;
    
    -- Insert new code
    INSERT INTO public.auth_codes (email, code, expires_at)
    VALUES (user_email, auth_code, NOW() + INTERVAL '10 minutes');
    
    RETURN auth_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function untuk verify auth code
CREATE OR REPLACE FUNCTION verify_auth_code(user_email TEXT, input_code TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    code_valid BOOLEAN := FALSE;
BEGIN
    -- Check if code exists and is valid
    SELECT EXISTS(
        SELECT 1 FROM public.auth_codes
        WHERE email = user_email 
        AND code = input_code 
        AND used = FALSE 
        AND expires_at > NOW()
    ) INTO code_valid;
    
    -- If valid, mark as used
    IF code_valid THEN
        UPDATE public.auth_codes
        SET used = TRUE
        WHERE email = user_email AND code = input_code;
    END IF;
    
    RETURN code_valid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION generate_auth_code(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION generate_auth_code(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION verify_auth_code(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION verify_auth_code(TEXT, TEXT) TO authenticated;

-- Insert default admin user (you can change this email)
-- INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
-- VALUES (
--     gen_random_uuid(),
--     'admin@twibon.com',
--     crypt('admin123', gen_salt('bf')),
--     NOW(),
--     NOW(),
--     NOW()
-- );

-- Note: Uncomment and modify the above INSERT statement with your admin email
-- Then add the admin to admin_users table:
-- INSERT INTO public.admin_users (id, role, permissions)
-- SELECT id, 'super_admin', '{"upload_template": true, "manage_users": true, "delete_template": true}'
-- FROM auth.users WHERE email = 'admin@twibon.com';