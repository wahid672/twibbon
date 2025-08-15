-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
('templates', 'templates', true),
('user-photos', 'user-photos', false),
('user-works', 'user-works', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for templates bucket (public access)
CREATE POLICY "Template images are publicly accessible" ON storage.objects
    FOR SELECT USING (bucket_id = 'templates');

CREATE POLICY "Only authenticated users can upload templates" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'templates' AND auth.role() = 'authenticated');

-- Storage policies for user-photos bucket
CREATE POLICY "Users can upload their photos" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'user-photos' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can view their photos" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'user-photos' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can update their photos" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'user-photos' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete their photos" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'user-photos' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- Storage policies for user-works bucket
CREATE POLICY "Users can upload their works" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'user-works' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can view their works" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'user-works' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can update their works" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'user-works' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete their works" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'user-works' AND 
        auth.uid()::text = (storage.foldername(name))[1]
    );