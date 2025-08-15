# Testing Guide - Fitur Keamanan dan Autentikasi

## Persiapan Testing

1. Pastikan aplikasi berjalan di `http://localhost:5173/`
2. Buka Developer Tools (F12) untuk melihat console logs
3. Pastikan Supabase project sudah terhubung

## 1. Testing Login dengan Email/Password

### Test Case 1: Login Normal
1. Buka `http://localhost:5173/login`
2. Masukkan email dan password yang valid
3. Klik "Masuk"
4. **Expected**: Berhasil login dan redirect ke homepage

### Test Case 2: Login dengan Kredensial Salah
1. Masukkan email/password yang salah
2. **Expected**: Muncul error message

## 2. Testing Login dengan Kode Verifikasi

### Test Case 3: Generate Kode Verifikasi
1. Buka `http://localhost:5173/login`
2. Klik "Login dengan Kode Verifikasi"
3. Masukkan email yang valid
4. Klik "Kirim Kode Verifikasi"
5. **Expected**: 
   - Muncul alert dengan kode 6 digit
   - Console menampilkan kode yang di-generate
   - Form berubah ke input kode verifikasi

### Test Case 4: Verifikasi Kode yang Benar
1. Lanjutkan dari Test Case 3
2. Masukkan kode 6 digit yang benar
3. Klik "Verifikasi Kode"
4. **Expected**: 
   - Login berhasil
   - Redirect ke homepage
   - User data tersimpan di store

### Test Case 5: Verifikasi Kode yang Salah
1. Masukkan kode yang salah (contoh: 123456)
2. **Expected**: Muncul error "Kode verifikasi tidak valid"

### Test Case 6: Resend Kode
1. Klik "Kirim ulang kode"
2. **Expected**: 
   - Kode baru di-generate
   - Cooldown 60 detik aktif
   - Alert menampilkan kode baru

## 3. Testing Registrasi

### Test Case 7: Registrasi User Baru
1. Buka `http://localhost:5173/register`
2. Isi semua field dengan data valid
3. Klik "Daftar"
4. **Expected**: 
   - Registrasi berhasil
   - Redirect ke login atau homepage

## 4. Testing Row Level Security (RLS)

### Test Case 8: Akses Data Tanpa Login
1. Pastikan tidak login (logout jika perlu)
2. Buka `http://localhost:5173/templates`
3. **Expected**: 
   - Template publik dapat dilihat
   - Tidak ada error permission

### Test Case 9: Akses Data dengan Login
1. Login dengan user biasa
2. Buka `http://localhost:5173/my-works`
3. **Expected**: 
   - Hanya melihat karya sendiri
   - Tidak dapat melihat karya user lain

### Test Case 10: Akses Admin Features
1. Login sebagai admin (jika ada)
2. Buka `http://localhost:5173/upload-template`
3. **Expected**: 
   - Admin dapat mengakses halaman upload
   - User biasa tidak dapat mengakses

## 5. Testing Upload Template (Admin)

### Test Case 11: Upload Template sebagai Admin
1. Login sebagai admin
2. Buka halaman upload template
3. Upload file gambar dan isi form
4. **Expected**: 
   - Template berhasil diupload
   - Muncul di galeri template

## 6. Testing Session Management

### Test Case 12: Logout
1. Klik tombol logout
2. **Expected**: 
   - Session terhapus
   - Redirect ke homepage
   - User data terhapus dari store

### Test Case 13: Session Persistence
1. Login dan refresh halaman
2. **Expected**: 
   - User tetap login
   - Data user tersimpan

## 7. Testing Error Handling

### Test Case 14: Network Error
1. Disconnect internet
2. Coba login
3. **Expected**: 
   - Error message yang informatif
   - Tidak ada crash aplikasi

### Test Case 15: Database Error
1. Gunakan email yang tidak valid di database
2. **Expected**: 
   - Error handling yang proper
   - User mendapat feedback yang jelas

## Checklist Testing

- [ ] Login dengan email/password berhasil
- [ ] Login dengan kode verifikasi berhasil
- [ ] Error handling untuk kredensial salah
- [ ] Registrasi user baru berhasil
- [ ] RLS policies berfungsi dengan benar
- [ ] Admin dapat upload template
- [ ] User biasa tidak dapat akses admin features
- [ ] Session management berfungsi
- [ ] Logout berhasil
- [ ] Error handling untuk network issues

## Debugging Tips

1. **Cek Console Browser**: Semua error dan logs ditampilkan di console
2. **Cek Network Tab**: Untuk melihat request/response API
3. **Cek Supabase Dashboard**: Untuk melihat data di database
4. **Cek RLS Policies**: Pastikan policies sudah diterapkan dengan benar

## Known Issues & Solutions

### Issue: "Permission denied for table"
**Solution**: Jalankan migration `006_comprehensive_rls_fix.sql`

### Issue: "Invalid login credentials"
**Solution**: 
- Pastikan user sudah terdaftar di auth.users
- Cek apakah email/password benar

### Issue: Kode verifikasi tidak diterima
**Solution**: 
- Cek console browser untuk melihat kode
- Pastikan function `generate_auth_code` berjalan

### Issue: RLS policy violation
**Solution**: 
- Cek apakah user memiliki permission yang tepat
- Pastikan policies sudah di-grant ke role yang benar

## Production Checklist

Sebelum deploy ke production:

- [ ] Hapus `console.log` dan `alert` dari kode
- [ ] Setup email service yang sesungguhnya
- [ ] Update redirect URLs di Supabase
- [ ] Test semua fitur di environment production
- [ ] Setup monitoring dan error tracking