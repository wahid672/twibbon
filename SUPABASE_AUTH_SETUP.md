# Supabase Authentication Setup Guide

## Konfigurasi Email Authentication

Untuk mengaktifkan fitur login dengan kode verifikasi, Anda perlu mengkonfigurasi Supabase Auth dengan benar:

### 1. Email Settings di Supabase Dashboard

1. Buka Supabase Dashboard → Authentication → Settings
2. Scroll ke bagian "Email Auth"
3. Pastikan "Enable email confirmations" diaktifkan
4. Atur "Email confirmation redirect URL" ke: `http://localhost:5173/auth/callback`

### 2. Email Templates

1. Buka Authentication → Email Templates
2. Pilih "Magic Link" template
3. Customize template sesuai kebutuhan
4. Pastikan menggunakan `{{ .ConfirmationURL }}` untuk magic link

### 3. SMTP Configuration (Opsional)

Untuk production, setup SMTP custom:

1. Buka Authentication → Settings → SMTP Settings
2. Isi konfigurasi SMTP provider Anda (Gmail, SendGrid, dll)
3. Test konfigurasi dengan mengirim test email

### 4. Environment Variables

Pastikan file `.env.local` memiliki:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. RLS Policies

Pastikan RLS policies sudah diterapkan dengan migration file `006_comprehensive_rls_fix.sql`

### 6. Testing Login dengan Kode

1. Buka aplikasi di `http://localhost:5173`
2. Klik "Login dengan Kode Verifikasi"
3. Masukkan email yang valid
4. Untuk development, kode akan ditampilkan di console browser
5. Masukkan kode 6 digit untuk verifikasi

### 7. Production Setup

Untuk production:

1. Setup email service provider (SendGrid, Mailgun, dll)
2. Hapus `console.log` dan `alert` dari kode
3. Implementasikan pengiriman email yang sesungguhnya
4. Update redirect URLs di Supabase dashboard

## Troubleshooting

### Error: "Invalid login credentials"
- Pastikan email sudah terdaftar di auth.users
- Cek apakah RLS policies mengizinkan akses

### Error: "Row Level Security policy violation"
- Jalankan migration `006_comprehensive_rls_fix.sql`
- Pastikan user memiliki permissions yang tepat

### Kode tidak diterima
- Cek console browser untuk melihat kode yang di-generate
- Pastikan kode belum expired (10 menit)
- Pastikan kode belum digunakan sebelumnya

## Custom Functions

Aplikasi menggunakan 2 custom functions:

1. `generate_auth_code(user_email TEXT)` - Generate kode 6 digit
2. `verify_auth_code(user_email TEXT, input_code TEXT)` - Verifikasi kode

Functions ini sudah dibuat melalui migration `004_admin_and_auth_codes.sql`