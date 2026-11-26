# KOMPAK – Kenali Potensi dan Arah Karier

Website statis (HTML + CSS + JavaScript) dengan Supabase untuk login dan database. Siap publikasi (hosting) tanpa build tool.

## Struktur file
| File | Fungsi |
|---|---|
| `index.html` | Halaman utama |
| `style.css` | Tampilan (biru-putih, responsif, footer, pesan feedback) |
| `content.js` | Semua materi PPT, kuesioner, refleksi. Edit teks di sini |
| `app.js` | Login, dashboard Siswa, dashboard Guru BK, dashboard Administrator, feedback |
| `config.js` | URL dan anon key Supabase |
| `schema.sql` | Tabel, RLS, akun awal Administrator, dan fungsi kelola akun Guru BK |

## Langkah Setup Supabase
1. Buat proyek baru di https://supabase.com.
2. Buka **SQL Editor** → **New query** → tempel seluruh isi `schema.sql` → klik **Run**.
   - Ini otomatis membuat tabel, fungsi RLS, dan akun default Administrator **Fahri Arifin** (`fahri.arifin@kompak.online` / sandi: `Fahri-123`).
3. Buka **Project Settings → API**. Salin **Project URL** dan **anon public key** ke `config.js`.
4. Buka **Authentication → Providers → Email**. Matikan *Confirm email* (agar akun langsung aktif tanpa verifikasi email).
5. Setelah website di-hosting, buka **Authentication → URL Configuration** dan masukkan alamat website pada **Site URL** (misal: `https://kompak.online`).

## Peran Pengguna
1. **Administrator (Fahri Arifin)**:
   - Login melalui tautan **Login Administrator** di bagian footer paling bawah website.
   - Akun bawaan: `fahri.arifin@kompak.online` / kata sandi: `Fahri-123`.
   - Fungsi: Mengelola sistem, memantau seluruh kelas dan siswa, serta membuat akun untuk Guru BK baru.
2. **Guru BK**:
   - Guru BK tidak mendaftar mandiri; akun dibuat oleh Administrator (Fahri Arifin).
   - Login lewat tombol **Masuk sebagai Guru BK**.
   - Fungsi: Membuat kelas bimbingan, memantau hasil kuesioner, progres unit, dan refleksi siswa, mengunduh rekap CSV, serta mengirim catatan/feedback bimbingan ke siswa.
3. **Siswa**:
   - Mendaftar mandiri dengan NIS (angka) dan kata sandi.
   - Bergabung ke kelas Guru BK dengan kode kelas.
   - Mempelajari unit 1-5, mengisi aktivitas, kuesioner, dan refleksi, serta membaca catatan bimbingan dari Guru BK di tab Profil.

## Fitur Feedback Guru BK ke Siswa
- **Guru BK**: Buka detail siswa pada kelas → isi catatan bimbingan pada kotak feedback → klik *Kirim Pesan ke Siswa*.
- **Siswa**: Catatan dan arahan dari Guru BK otomatis tampil di halaman *Profil* siswa di bawah kartu informasi kelas.

## Publikasi Online (Hosting Netlify)
1. Buka https://app.netlify.com/drop.
2. Seret (drag & drop) seluruh folder ini ke halaman Netlify.
3. Website langsung aktif dan memiliki tautan HTTPS publik.
