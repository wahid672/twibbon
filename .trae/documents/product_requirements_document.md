# Dokumen Persyaratan Produk - Aplikasi Twibon

## 1. Product Overview

Aplikasi Twibon adalah platform web yang memungkinkan pengguna membuat frame foto khusus dengan mudah dan cepat menggunakan template yang tersedia.

* Memecahkan masalah kesulitan pengguna dalam membuat frame foto untuk acara atau kampanye tertentu dengan menyediakan template siap pakai dan editor yang intuitif.

* Target pasar adalah individu, organisasi, dan bisnis yang membutuhkan solusi cepat untuk membuat konten visual branded.

## 2. Core Features

### 2.1 User Roles

| Role            | Registration Method    | Core Permissions                                                               |
| --------------- | ---------------------- | ------------------------------------------------------------------------------ |
| Guest User      | Tidak perlu registrasi | Dapat melihat template dan membuat Twibon sederhana                            |
| Registered User | Email dan password     | Dapat menyimpan karya, mengakses template premium, dan berbagi ke media sosial |

### 2.2 Feature Module

Aplikasi Twibon terdiri dari halaman-halaman utama berikut:

1. **Halaman Beranda**: hero section dengan preview template populer, navigasi utama, dan galeri template unggulan.
2. **Halaman Galeri Template**: koleksi lengkap template yang dapat difilter berdasarkan kategori, fitur pencarian template.
3. **Halaman Editor**: workspace untuk upload foto, pemilihan template, penyesuaian posisi dan ukuran foto, preview hasil.
4. **Halaman Autentikasi**: form login dan registrasi pengguna.
5. **Halaman Profil**: manajemen akun pengguna, riwayat karya yang disimpan, pengaturan akun.

### 2.3 Page Details

| Page Name               | Module Name        | Feature description                                                                            |
| ----------------------- | ------------------ | ---------------------------------------------------------------------------------------------- |
| Halaman Beranda         | Hero Section       | Menampilkan banner utama dengan call-to-action, showcase template populer dengan animasi hover |
| Halaman Beranda         | Navigation Bar     | Menu navigasi responsif dengan logo, link ke galeri, login/register, dan search bar            |
| Halaman Beranda         | Featured Templates | Grid layout menampilkan 6-8 template unggulan dengan kategori dan rating                       |
| Halaman Galeri Template | Template Grid      | Menampilkan semua template dalam grid responsif dengan lazy loading                            |
| Halaman Galeri Template | Filter & Search    | Filter berdasarkan kategori (event, bisnis, personal), search by keyword, sort by popularity   |
| Halaman Galeri Template | Template Preview   | Modal preview template dengan detail dan tombol "Gunakan Template"                             |
| Halaman Editor          | Photo Upload       | Drag & drop atau browse file untuk upload foto, support JPG/PNG max 5MB                        |
| Halaman Editor          | Template Selection | Sidebar dengan template yang dipilih dan opsi ganti template                                   |
| Halaman Editor          | Photo Adjustment   | Tools untuk resize, reposition, rotate foto dalam template frame                               |
| Halaman Editor          | Preview & Export   | Real-time preview hasil akhir, download dalam format PNG/JPG, share ke media sosial            |
| Halaman Autentikasi     | Login Form         | Email/password login dengan remember me option dan forgot password                             |
| Halaman Autentikasi     | Register Form      | Registrasi dengan email, password, confirm password, dan terms agreement                       |
| Halaman Profil          | Account Settings   | Edit profil, change password, notification preferences                                         |
| Halaman Profil          | Saved Works        | Gallery karya yang disimpan dengan opsi edit, delete, dan re-download                          |

## 3. Core Process

**Guest User Flow:**
Pengguna dapat langsung mengakses galeri template, memilih template, upload foto, mengedit, dan mengunduh hasil tanpa registrasi.

**Registered User Flow:**
Pengguna login, mengakses template premium, dapat menyimpan karya, mengedit karya tersimpan, dan berbagi langsung ke media sosial.

```mermaid
graph TD
    A[Halaman Beranda] --> B[Galeri Template]
    A --> C[Login/Register]
    B --> D[Pilih Template]
    D --> E[Halaman Editor]
    E --> F[Upload Foto]
    F --> G[Adjust Foto]
    G --> H[Preview]
    H --> I[Download/Share]
    C --> J[Halaman Profil]
    J --> K[Saved Works]
    K --> E
```

## 4. User Interface Design

### 4.1 Design Style

* **Primary Colors**: #6366F1 (Indigo), #F59E0B (Amber)

* **Secondary Colors**: #EF4444 (Red untuk delete), #10B981 (Green untuk success)

* **Button Style**: Rounded corners (8px radius), subtle shadow, hover animations

* **Font**: Inter untuk heading (24px-32px), Open Sans untuk body text (14px-16px)

* **Layout Style**: Card-based design dengan clean spacing, top navigation dengan sticky header

* **Icons**: Feather icons untuk konsistensi, emoji untuk kategori template

### 4.2 Page Design Overview

| Page Name           | Module Name      | UI Elements                                                                                              |
| ------------------- | ---------------- | -------------------------------------------------------------------------------------------------------- |
| Halaman Beranda     | Hero Section     | Gradient background (#6366F1 to #8B5CF6), centered content dengan CTA button, floating template previews |
| Halaman Beranda     | Navigation       | White background dengan shadow, logo di kiri, menu center, user actions di kanan                         |
| Galeri Template     | Template Grid    | 4-column grid pada desktop, 2-column pada tablet, 1-column pada mobile dengan aspect ratio 1:1           |
| Galeri Template     | Filter Sidebar   | Collapsible sidebar dengan checkbox filters, search input dengan icon, category tags                     |
| Halaman Editor      | Main Workspace   | Split layout: template preview (70%) dan controls sidebar (30%), dark theme untuk focus                  |
| Halaman Editor      | Photo Controls   | Slider controls untuk size/position, icon buttons untuk rotate/flip, color-coded feedback                |
| Halaman Autentikasi | Form Design      | Centered card layout dengan soft shadows, input fields dengan floating labels                            |
| Halaman Profil      | Dashboard Layout | Tab navigation untuk sections, card-based content dengan consistent spacing                              |

### 4.3 Responsiveness

Aplikasi menggunakan pendekatan mobile-first dengan breakpoints:

* Mobile: 320px-768px (single column, touch-optimized)

* Tablet: 768px-1024px (2-column grid, hybrid interaction)

* Desktop: 1024px+ (multi-column, mouse

