# Dokumen Arsitektur Teknis - Aplikasi Twibon

## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Supabase SDK]
    C --> D[Supabase Service]
    B --> E[Canvas API]
    B --> F[File Upload API]

    subgraph "Frontend Layer"
        B
        E
        F
    end

    subgraph "Service Layer (Provided by Supabase)"
        D
        G[Authentication]
        H[Database]
        I[Storage]
    end

    D --> G
    D --> H
    D --> I
```

## 2. Technology Description

* Frontend: React\@18 + TypeScript + Tailwind CSS\@3 + Vite

* Backend: Supabase (Authentication, Database, Storage)

* Image Processing: HTML5 Canvas API + Fabric.js

* State Management: Zustand

* UI Components: Headless UI + Radix UI

## 3. Route Definitions

| Route               | Purpose                                                   |
| ------------------- | --------------------------------------------------------- |
| /                   | Halaman beranda dengan hero section dan template unggulan |
| /templates          | Galeri lengkap template dengan filter dan pencarian       |
| /editor/:templateId | Halaman editor untuk membuat Twibon                       |
| /login              | Halaman login pengguna                                    |
| /register           | Halaman registrasi pengguna baru                          |
| /profile            | Halaman profil dan pengaturan akun                        |
| /my-works           | Galeri karya yang disimpan pengguna                       |

## 4. API Definitions

### 4.1 Core API

**Template Management**

```
GET /api/templates
```

Response:

| Param Name  | Param Type | Description                                   |
| ----------- | ---------- | --------------------------------------------- |
| id          | string     | Unique template identifier                    |
| name        | string     | Template display name                         |
| category    | string     | Template category (event, business, personal) |
| image\_url  | string     | Template preview image URL                    |
| is\_premium | boolean    | Whether template requires premium access      |
| created\_at | string     | Template creation timestamp                   |

**User Authentication (Handled by Supabase)**

```
POST /auth/v1/signup
POST /auth/v1/token
```

**User Works Management**

```
GET /api/user-works
POST /api/user-works
DELETE /api/user-works/:id
```

Request (POST):

| Param Name         | Param Type | isRequired | Description                     |
| ------------------ | ---------- | ---------- | ------------------------------- |
| template\_id       | string     | true       | ID of template used             |
| user\_photo\_url   | string     | true       | URL of uploaded user photo      |
| result\_image\_url | string     | true       | URL of final Twibon result      |
| title              | string     | false      | User-defined title for the work |

Response:

```json
{
  "id": "uuid",
  "template_id": "template-001",
  "user_photo_url": "https://storage.url/user-photo.jpg",
  "result_image_url": "https://storage.url/result.png",
  "title": "My Twibon",
  "created_at": "2024-01-15T10:30:00Z"
}
```

## 5. Data Model

### 5.1 Data Model Definition

```mermaid
erDiagram
    USERS ||--o{ USER_WORKS : creates
    TEMPLATES ||--o{ USER_WORKS : uses
    CATEGORIES ||--o{ TEMPLATES : contains

    USERS {
        uuid id PK
        string email
        string full_name
        string avatar_url
        timestamp created_at
        timestamp updated_at
    }
    
    TEMPLATES {
        uuid id PK
        string name
        string description
        string image_url
        string category_id FK
        boolean is_premium
        json frame_data
        timestamp created_at
    }
    
    CATEGORIES {
        uuid id PK
        string name
        string slug
        string description
        string icon
    }
    
    USER_WORKS {
        uuid id PK
        uuid user_id FK
        uuid template_id FK
        string title
        string user_photo_url
        string result_image_url
        json editor_data
        timestamp created_at
    }
```

### 5.2 Data Definition Language

**Users Table (handled by Supabase Auth)**

```sql
-- Supabase automatically creates auth.users table
-- We extend it with a public profiles table
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Grants
GRANT SELECT ON public.profiles TO anon;
GRANT ALL PRIVILEGES ON public.profiles TO authenticated;
```

**Categories Table**

```sql
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_categories_slug ON public.categories(slug);

-- Grants
GRANT SELECT ON public.categories TO anon;
GRANT ALL PRIVILEGES ON public.categories TO authenticated;

-- Initial data
INSERT INTO public.categories (name, slug, description, icon) VALUES
('Event', 'event', 'Template untuk acara dan perayaan', '🎉'),
('Business', 'business', 'Template untuk keperluan bisnis dan profesional', '💼'),
('Personal', 'personal', 'Template untuk penggunaan pribadi', '👤'),
('Holiday', 'holiday', 'Template untuk hari raya dan liburan', '🎊');
```

**Templates Table**

```sql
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

-- Indexes
CREATE INDEX idx_templates_category ON public.templates(category_id);
CREATE INDEX idx_templates_premium ON public.templates(is_premium);
CREATE INDEX idx_templates_download_count ON public.templates(download_count DESC);

-- Grants
GRANT SELECT ON public.templates TO anon;
GRANT ALL PRIVILEGES ON public.templates TO authenticated;
```

**User Works Table**

```sql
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

-- Indexes
CREATE INDEX idx_user_works_user_id ON public.user_works(user_id);
CREATE INDEX idx_user_works_created_at ON public.user_works(created_at DESC);

-- Enable RLS
ALTER TABLE public.user_works ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own works" ON public.user_works
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own works" ON public.user_works
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own works" ON public.user_works
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own works" ON public.user_works
    FOR DELETE USING (auth.uid() = user_id);

-- Grants
GRANT ALL PRIVILEGES ON public.user_works TO authenticated;
```

**Storage Buckets**

```sql
-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
('templates', 'templates', true),
('user-photos', 'user-photos', false),
('user-works', 'user-works', false);

-- Storage policies
CREATE POLICY "Template images are publicly accessible" ON storage.objects
    FOR SELECT USING (bucket_id = 'templates');

CREATE POLICY "Users can upload their photos" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their photos" ON storage.objects
    FOR SELECT USING (bucket_id = 'user-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload their works" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'user-works' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their works" ON storage.objects
    FOR SELECT USING (bucket_id = 'user-works' AND auth.uid()::text = (storage.foldername(name))[1]);
```

